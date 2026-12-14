import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import {
  GoogleGenAI,
  Modality,
  ThinkingLevel,
  Type,
  type FunctionDeclaration,
  type LiveServerMessage,
} from '@google/genai';
import { WebSocketServer, type WebSocket } from 'ws';

const PORT = Number(process.env.PORT || 3000);
const isProd = process.env.NODE_ENV === 'production';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// speechMetadata and speechConfig require v1beta
const ttsAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

interface AssistantContext {
  tasks?: Array<{ title: string; status: string; priority: string }>;
  reminders?: Array<{ title: string; remindAt: string; isCompleted: boolean }>;
  events?: Array<{ title: string; startTime: string; location?: string }>;
  memories?: Array<{ title: string; content: string; category: string }>;
  contacts?: Array<{ name: string; phoneOrDetails: string }>;
}

interface HistoryMessage {
  role: string;
  content: string;
}

function getApiErrorStatus(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('403') || raw.includes('PERMISSION_DENIED')) {
    return { status: 403, message: 'Gemini API permission denied. Please check GEMINI_API_KEY in Settings > Secrets.' };
  }
  if (raw.includes('400') || raw.includes('API_KEY_INVALID')) {
    return { status: 400, message: 'Invalid Gemini API request or API key. Check Settings > Secrets.' };
  }
  if (raw.includes('429') || raw.includes('RESOURCE_EXHAUSTED')) {
    return { status: 429, message: 'Gemini API quota exceeded. Please try again shortly.' };
  }
  return { status: 500, message: raw };
}

interface ReplyAttachmentPayload {
  name?: string;
  mimeType?: string;
  dataBase64?: string;
  textContent?: string;
}

interface GroundingSourceItem {
  title: string;
  uri: string;
}

interface WebSearchSnippet {
  title: string;
  uri: string;
  snippet: string;
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

async function fetchLiveWebResults(rawQuery: string): Promise<WebSearchSnippet[]> {
  const query = rawQuery.trim().slice(0, 240);
  if (!query) return [];

  const results: WebSearchSnippet[] = [];
  try {
    const res = await fetch(`https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`, {
      signal: AbortSignal.timeout(4500),
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        'Accept-Language': 'bn-BD,bn;q=0.9,en-US;q=0.8,en;q=0.7',
      },
    });
    if (res.ok) {
      const html = await res.text();
      const blocks = html.split(/class="result__body"/g).slice(1, 7);
      for (const block of blocks) {
        const titleMatch = block.match(/class="result__a"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i);
        if (!titleMatch) continue;
        let uri = decodeHtmlEntities(titleMatch[1]);
        if (uri.startsWith('//')) uri = `https:${uri}`;
        const uddgMatch = uri.match(/[?&]uddg=([^&]+)/);
        if (uddgMatch?.[1]) {
          try {
            uri = decodeURIComponent(uddgMatch[1]);
          } catch {
            // keep original uri
          }
        }
        const title = decodeHtmlEntities(titleMatch[2].replace(/<[^>]+>/g, ''));
        const snippetMatch = block.match(/class="result__snippet"[^>]*>([\s\S]*?)<\/(?:a|div)>/i);
        const snippet = snippetMatch
          ? decodeHtmlEntities(snippetMatch[1].replace(/<[^>]+>/g, ''))
          : '';
        if (uri.startsWith('http') && title) {
          results.push({ title, uri, snippet });
        }
      }
    }
  } catch {
    // ignore transient search fetch errors
  }

  if (results.length === 0) {
    try {
      const langWiki = /[\u0980-\u09FF]/.test(query) ? 'bn' : 'en';
      const wikiRes = await fetch(
        `https://${langWiki}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&format=json&srlimit=4`,
        { signal: AbortSignal.timeout(3500) },
      );
      if (wikiRes.ok) {
        const data = (await wikiRes.json()) as {
          query?: { search?: Array<{ title?: string; snippet?: string }> };
        };
        for (const item of data.query?.search || []) {
          if (!item.title) continue;
          results.push({
            title: item.title,
            uri: `https://${langWiki}.wikipedia.org/wiki/${encodeURIComponent(item.title.replace(/\s+/g, '_'))}`,
            snippet: decodeHtmlEntities(String(item.snippet || '').replace(/<[^>]+>/g, '')),
          });
        }
      }
    } catch {
      // ignore wiki fallback errors
    }
  }

  return results.slice(0, 5);
}

function isSafePublicUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host.endsWith('.local') ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
      host.startsWith('169.254.')
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

async function fetchUrlPageContents(messageText: string): Promise<WebSearchSnippet[]> {
  const matches = messageText.match(/https?:\/\/[^\s<>"')\]]+/gi) || [];
  const uniqueUrls = Array.from(new Set(matches.map((u) => u.replace(/[.,;!?]+$/, '')))).slice(0, 3);
  const fetched: WebSearchSnippet[] = [];

  for (const url of uniqueUrls) {
    if (!isSafePublicUrl(url)) continue;
    try {
      const res = await fetch(url, {
        signal: AbortSignal.timeout(5000),
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
          Accept: 'text/html,application/xhtml+xml,text/plain,application/json;q=0.9',
        },
      });
      if (!res.ok) continue;
      const contentType = (res.headers.get('content-type') || '').toLowerCase();
      if (!contentType.includes('text/') && !contentType.includes('html') && !contentType.includes('json') && !contentType.includes('xml')) {
        continue;
      }
      const rawBody = (await res.text()).slice(0, 120000);
      const titleMatch = rawBody.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
      const title = titleMatch ? decodeHtmlEntities(titleMatch[1].replace(/<[^>]+>/g, '')) : url;
      const cleanedText = decodeHtmlEntities(
        rawBody
          .replace(/<script[\s\S]*?<\/script>/gi, ' ')
          .replace(/<style[\s\S]*?<\/style>/gi, ' ')
          .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
          .replace(/<[^>]+>/g, ' '),
      ).slice(0, 5000);
      if (cleanedText) {
        fetched.push({
          title: title || url,
          uri: url,
          snippet: cleanedText,
        });
      }
    } catch {
      // ignore unreachable URL
    }
  }
  return fetched;
}

const assistantTools: FunctionDeclaration[] = [
  {
    name: 'whatsapp_call',
    description: 'Prepare or open a WhatsApp audio or video call to a contact or phone number.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        contactName: { type: Type.STRING, description: 'Contact name or spoken phone number' },
        phoneNumber: { type: Type.STRING, description: 'Phone number if known from Contacts or spoken by user; otherwise empty string' },
        callMode: { type: Type.STRING, description: '"audio" or "video"' },
      },
      required: ['contactName'],
    },
  },
  {
    name: 'save_contact',
    description: 'Save a person name and phone number to WhatsApp contacts.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        name: { type: Type.STRING, description: 'Contact name' },
        phoneNumber: { type: Type.STRING, description: 'Phone number' },
      },
      required: ['name', 'phoneNumber'],
    },
  },
  {
    name: 'open_youtube',
    description: 'Open YouTube or search/play a specific video, song, or topic on YouTube.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        query: {
          type: Type.STRING,
          description: 'Video, song, or topic to search on YouTube, or empty string to open YouTube home.',
        },
      },
      required: ['query'],
    },
  },
  {
    name: 'open_facebook',
    description: 'Open Facebook app or website, optionally searching for a person, page, or topic.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        query: {
          type: Type.STRING,
          description: 'Person, page, or topic to search on Facebook, or empty string to open Facebook home.',
        },
      },
      required: ['query'],
    },
  },
  {
    name: 'open_app',
    description:
      'Open any installed mobile app (e.g. Instagram, Messenger, Telegram, imo, TikTok, Spotify, Gmail, Google Maps, Play Store, Chrome, Phone Dialer, Messages, bKash, Nagad, Calculator, Clock, Settings).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        appName: {
          type: Type.STRING,
          description: 'Name of the mobile app to open (e.g. "Instagram", "Telegram", "Gmail", "Spotify", "bKash")',
        },
        query: {
          type: Type.STRING,
          description: 'Optional search term, phone number, or deep-link query; empty string if none.',
        },
      },
      required: ['appName'],
    },
  },
  {
    name: 'navigate_tab',
    description: 'Navigate inside the app to the Home screen or another tab (home, chat, tasks, calendar, memory, settings).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        tab: {
          type: Type.STRING,
          description: 'Target screen: "home", "chat", "tasks", "calendar", "memory", or "settings".',
        },
      },
      required: ['tab'],
    },
  },
  {
    name: 'create_task',
    description: 'Create a new personal task for the user.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        description: { type: Type.STRING },
        dueDate: { type: Type.STRING },
      },
      required: ['title'],
    },
  },
  {
    name: 'create_reminder',
    description: 'Create a scheduled reminder for the user.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        remindAt: { type: Type.STRING },
      },
      required: ['title'],
    },
  },
  {
    name: 'create_event',
    description: 'Schedule a calendar event.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        startTime: { type: Type.STRING },
        description: { type: Type.STRING },
      },
      required: ['title'],
    },
  },
  {
    name: 'create_memory',
    description: 'Save an important personal fact or preference into long-term memory.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        content: { type: Type.STRING },
      },
      required: ['title', 'content'],
    },
  },
  {
    name: 'camera_control',
    description:
      'Open or switch the front/back camera, capture a photo when commanded, or close the camera.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        command: {
          type: Type.STRING,
          description: 'One of: "open", "switch", "capture", "close"',
        },
        facingMode: {
          type: Type.STRING,
          description:
            '"user" for front/selfie camera, "environment" for back/rear camera, or empty string if unspecified',
        },
      },
      required: ['command'],
    },
  },
];

const liveTools: FunctionDeclaration[] = [
  ...assistantTools,
  {
    name: 'search_web',
    description:
      'Search real-time web information (today news, weather, live scores, prices, current events, facts) using Google Search.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        query: { type: Type.STRING, description: 'Clear web search query' },
      },
      required: ['query'],
    },
  },
];

function formatToolFallbackReply(
  calls: Array<{ name?: string; args?: Record<string, unknown> }>,
  language: string,
  assistantName: string,
): string {
  const isBn = language === 'bn';
  const primary = calls[calls.length - 1];
  const name = primary?.name || '';
  const args = primary?.args || {};
  if (name === 'open_youtube') {
    const q = String(args.query || '').trim();
    return isBn
      ? q
        ? `ঠিক আছে, আমি ইউটিউবে "${q}" চালু করছি।`
        : 'ঠিক আছে, আমি ইউটিউব চালু করছি।'
      : q
        ? `Playing "${q}" on YouTube.`
        : 'Opening YouTube.';
  }
  if (name === 'open_facebook') {
    return isBn ? 'ঠিক আছে, আমি ফেসবুক চালু করছি।' : 'Opening Facebook.';
  }
  if (name === 'open_app') {
    const appName = String(args.appName || '').trim() || 'App';
    return isBn ? `ঠিক আছে, আমি ${appName} চালু করছি।` : `Opening ${appName}.`;
  }
  if (name === 'whatsapp_call') {
    const target = String(args.contactName || '').trim();
    const hasPhone = Boolean(String(args.phoneNumber || '').trim());
    if (!hasPhone) {
      return isBn
        ? `${target || 'উনার'} নম্বরটি এখনো সেভ করা নেই। অনুগ্রহ করে মোবাইল নম্বরটি লিখুন বা বলুন, আমি কল করে দিচ্ছি।`
        : `${target || 'This contact'} is not saved yet. Please provide the phone number to call on WhatsApp.`;
    }
    return isBn
      ? `ঠিক আছে, আমি এখনই ${target || 'উনাকে'} হোয়াটসঅ্যাপে কল করার ব্যবস্থা করছি।`
      : `Preparing WhatsApp call to ${target || 'your contact'}.`;
  }
  if (name === 'navigate_tab') {
    return isBn ? 'ঠিক আছে, স্ক্রিনটি খুলে দিয়েছি।' : 'Navigated to the requested screen.';
  }
  if (name === 'camera_action') {
    const cmd = String(args.command || 'open');
    if (cmd === 'capture') return isBn ? 'ঠিক আছে, ছবি তুলে নিচ্ছি।' : 'Capturing photo now.';
    if (cmd === 'close') return isBn ? 'ক্যামেরা বন্ধ করে দিয়েছি।' : 'Camera closed.';
    return isBn ? 'ক্যামেরা চালু করে দিয়েছি।' : 'Camera opened.';
  }
  return isBn ? `${assistantName} কাজটি সম্পন্ন করেছে।` : 'Done.';
}

function resolveLocalDeviceActionFallback(
  rawMessage: string,
  language: string,
): {
  reply: string;
  actionType: string;
  actionTitle: string;
  actionDetails: string;
  actionDateTime: string;
  secondaryActionType?: string;
  secondaryActionTitle?: string;
  secondaryActionDetails?: string;
  secondaryActionDateTime?: string;
} | null {
  const msg = rawMessage.trim();
  const isBn = language === 'bn';
  const hasQuestionWord = /(\?|কী|কিভাবে|কেন|কখন|কোথায়|কেমন|ব্যাখ্যা|what|how|why|explain)/i.test(msg);
  if (!msg || hasQuestionWord) return null;

  const wantsHome =
    /(হোম\s*স্ক্রিন|হোমে\s*(আস|যাও|ফিরে|ফেরত)|মোবাইল\s*হোম|home\s*screen|go\s*(back\s*)?home)/i.test(msg);

  let appAction: {
    type: string;
    title: string;
    details: string;
    labelBn: string;
    labelEn: string;
  } | null = null;

  if (/(ইউটিউব|youtube|গান|মিউজিক|song|music)/i.test(msg)) {
    const cleanedQuery = msg
      .replace(/(হোম\s*স্ক্রিনে\s*(এসে|গিয়ে)?|ইউটিউবে?|youtube(\s+এ|\s+তে)?|অন\s*করো?|চালু\s*করো?|ওপেন\s*করো?|খোলো?|সরাসরি|চালাও|শোনাও|বাজাও|একটা|একটি|open|play|please)/gi, ' ')
      .replace(/^\s*এ\s+/i, '')
      .replace(/\s+/g, ' ')
      .trim();
    const finalQuery = cleanedQuery || (/গান|song|music/i.test(msg) ? 'bangla song' : '');
    appAction = {
      type: 'open_youtube',
      title: finalQuery,
      details: '',
      labelBn: finalQuery ? `ইউটিউবে "${finalQuery}"` : 'ইউটিউব',
      labelEn: finalQuery ? `"${finalQuery}" on YouTube` : 'YouTube',
    };
  } else if (/(ফেসবুক|facebook)/i.test(msg)) {
    appAction = {
      type: 'open_facebook',
      title: '',
      details: '',
      labelBn: 'ফেসবুক',
      labelEn: 'Facebook',
    };
  } else {
    const appMatchers: Array<{ re: RegExp; appName: string; bn: string }> = [
      { re: /(ইনস্টাগ্রাম|instagram|insta)/i, appName: 'Instagram', bn: 'ইনস্টাগ্রাম' },
      { re: /(মেসেঞ্জার|messenger)/i, appName: 'Messenger', bn: 'মেসেঞ্জার' },
      { re: /(টেলিগ্রাম|telegram)/i, appName: 'Telegram', bn: 'টেলিগ্রাম' },
      { re: /(ইমো|imo)/i, appName: 'imo', bn: 'ইমো' },
      { re: /(টিকটক|tiktok)/i, appName: 'TikTok', bn: 'টিকটক' },
      { re: /(স্পটিফাই|spotify)/i, appName: 'Spotify', bn: 'স্পটিফাই' },
      { re: /(জিমেইল|gmail|ইমেইল)/i, appName: 'Gmail', bn: 'জিমেইল' },
      { re: /(গুগল\s*ম্যাপস|ম্যাপস|maps)/i, appName: 'Google Maps', bn: 'গুগল ম্যাপস' },
      { re: /(প্লে\s*স্টোর|play\s*store)/i, appName: 'Google Play Store', bn: 'প্লে স্টোর' },
      { re: /(ক্রোম|chrome)/i, appName: 'Chrome', bn: 'ক্রোম' },
      { re: /(বিকাশ|bkash)/i, appName: 'bKash', bn: 'বিকাশ' },
      { re: /(নগদ|nagad)/i, appName: 'Nagad', bn: 'নগদ' },
      { re: /(হোয়াটসঅ্যাপ|whatsapp)/i, appName: 'WhatsApp', bn: 'হোয়াটসঅ্যাপ' },
      { re: /(ক্যালকুলেটর|calculator)/i, appName: 'Calculator', bn: 'ক্যালকুলেটর' },
    ];
    for (const m of appMatchers) {
      if (m.re.test(msg)) {
        appAction = {
          type: 'open_app',
          title: m.appName,
          details: '',
          labelBn: m.bn,
          labelEn: m.appName,
        };
        break;
      }
    }
  }

  if (wantsHome && appAction) {
    return {
      reply: isBn
        ? `ঠিক আছে, আমি হোম স্ক্রিনে এসে ${appAction.labelBn} চালু করছি।`
        : `Returning to Home screen and opening ${appAction.labelEn}.`,
      actionType: 'navigate_tab',
      actionTitle: 'home',
      actionDetails: '',
      actionDateTime: '',
      secondaryActionType: appAction.type,
      secondaryActionTitle: appAction.title,
      secondaryActionDetails: appAction.details,
      secondaryActionDateTime: '',
    };
  }

  if (wantsHome) {
    return {
      reply: isBn ? 'ঠিক আছে, আমি হোম স্ক্রিনে ফিরে আসছি।' : 'Returning to Home screen.',
      actionType: 'navigate_tab',
      actionTitle: 'home',
      actionDetails: '',
      actionDateTime: '',
    };
  }

  if (appAction) {
    return {
      reply: isBn
        ? `ঠিক আছে, আমি ${appAction.labelBn} চালু করছি।`
        : `Opening ${appAction.labelEn}.`,
      actionType: appAction.type,
      actionTitle: appAction.title,
      actionDetails: appAction.details,
      actionDateTime: '',
    };
  }

  if (/(ক্যামেরা|camera|ছবি\s*তোল|ক্যাপচার|capture)/i.test(msg)) {
    const cmd = /(বন্ধ|close)/i.test(msg)
      ? 'close'
      : /(ছবি\s*তোল|ক্যাপচার|capture)/i.test(msg)
        ? 'capture'
        : 'open';
    const facing = /(ফ্রন্ট|সামনে|front|selfie)/i.test(msg)
      ? 'user'
      : /(ব্যাক|পেছন|back|rear)/i.test(msg)
        ? 'environment'
        : '';
    return {
      reply: isBn ? 'ঠিক আছে, ক্যামেরা নির্দেশনা সম্পন্ন করছি।' : 'Executing camera command.',
      actionType: 'camera_action',
      actionTitle: cmd,
      actionDetails: facing,
      actionDateTime: '',
    };
  }

  return null;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '25mb' }));

  app.post('/api/assistant/reply', async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(500).json({ error: 'GEMINI_API_KEY is not configured in server secrets.' });
        return;
      }

      const {
        message,
        language = 'bn',
        assistantName = 'জেনি',
        history = [],
        context = {},
        attachments = [],
        thinkingMode = 'fast',
        useSearch = false,
      } = req.body as {
        message?: string;
        language?: string;
        assistantName?: string;
        history?: HistoryMessage[];
        context?: AssistantContext;
        attachments?: ReplyAttachmentPayload[];
        thinkingMode?: 'fast' | 'deep';
        useSearch?: boolean;
      };

      const safeAttachments = Array.isArray(attachments) ? attachments.slice(0, 6) : [];
      const rawMessage = typeof message === 'string' ? message.trim() : '';

      if (!rawMessage && safeAttachments.length === 0) {
        res.status(400).json({ error: 'Message text or attachment is required.' });
        return;
      }

      const safeMessage = (
        rawMessage ||
        (language === 'bn'
          ? 'সংযুক্ত ফাইল বা ছবিটি বিশ্লেষণ করে বিস্তারিত বাংলায় বলো।'
          : 'Analyze the attached file or image in detail.')
      ).slice(0, 8000);
      const safeName = typeof assistantName === 'string' && assistantName.trim() ? assistantName.trim() : 'জেনি';
      const recentHistory = Array.isArray(history)
        ? history
            .slice(-8)
            .map((m) => `${m.role === 'assistant' ? safeName : 'User'}: ${String(m.content || '').slice(0, 500)}`)
            .join('\n')
        : '';

      const hasUrls = /https?:\/\/[^\s]+/i.test(safeMessage);
      const isDeepMode = thinkingMode === 'deep';
      const looksLikeDeviceCommand =
        !useSearch &&
        !isDeepMode &&
        safeAttachments.length === 0 &&
        !hasUrls &&
        /(হোয়াটসঅ্যাপ|whatsapp|কল\s*দাও|কল\s*কর|ইউটিউব|youtube|গান\s*চালা|গান\s*শোনা|গান\s*বাজা|ফেসবুক|facebook|ইনস্টাগ্রাম|instagram|মেসেঞ্জার|messenger|টেলিগ্রাম|telegram|ইমো|imo|টিকটক|tiktok|স্পটিফাই|spotify|জিমেইল|gmail|ম্যাপস|maps|প্লে\s*স্টোর|play\s*store|বিকাশ|bkash|নগদ|nagad|ক্রোম|chrome|অ্যাপ\s*(খোল|চালু|ওপেন)|ক্যামেরা|camera|ছবি\s*তোল|ক্যাপচার|capture|হোম\s*স্ক্রিন|হোমে\s*আস|হোমে\s*যাও|home\s*screen|সেটিংস|রিমাইন্ডার|ক্যালেন্ডার|টাস্ক|সেভ\s*কর|নম্বর)/i.test(
          safeMessage,
        );

      const useFullGeminiMode =
        Boolean(useSearch) ||
        isDeepMode ||
        safeAttachments.length > 0 ||
        hasUrls ||
        !looksLikeDeviceCommand;

      if (!useFullGeminiMode) {
        const fastDeviceResult = resolveLocalDeviceActionFallback(safeMessage, language);
        if (fastDeviceResult) {
          res.json(fastDeviceResult);
          return;
        }
      }

      const commonContextBlock = [
        `Current user context:`,
        `Saved WhatsApp Contacts: ${JSON.stringify((context.contacts || []).slice(0, 30))}`,
        `Tasks: ${JSON.stringify((context.tasks || []).slice(0, 8))}`,
        `Reminders: ${JSON.stringify((context.reminders || []).slice(0, 8))}`,
        `Calendar Events: ${JSON.stringify((context.events || []).slice(0, 8))}`,
        `Memories: ${JSON.stringify((context.memories || []).slice(0, 8))}`,
        `Interface language preference: ${language}`,
      ].join('\n');

      if (useFullGeminiMode) {
        const geminiInstruction = [
          `You are "${safeName}", a full-capability AI Personal Assistant powered by Gemini.`,
          `Language rule: Reply naturally in Bengali (বাংলা) by default whenever the user writes in Bengali or when interface language is "bn". Reply in English if the user writes in English.`,
          `Capabilities: You can write & debug code (use fenced Markdown code blocks), analyze images/PDFs/audio/documents, summarize web URLs, search real-time information with Google Search, explain complex topics, translate languages, brainstorm, draft emails/essays, solve math/science problems, AND run personal device actions using your tools.`,
          `Formatting: Use clean Markdown (headings, bullet lists, tables, bold highlights, and fenced code blocks with language tags like \`\`\`python or \`\`\`ts) whenever helpful.`,
          `Tools: Call whatsapp_call, save_contact, open_youtube, open_facebook, open_app, navigate_tab, camera_control, create_task, create_reminder, create_event, or create_memory ONLY when the user explicitly asks to perform that action.`,
          `Do NOT fabricate facts or URLs; use Google Search when current information is needed.`,
          commonContextBlock,
        ].join('\n');

        let webResults: WebSearchSnippet[] = [];
        if (useSearch) {
          webResults = await fetchLiveWebResults(safeMessage);
        }
        let urlResults: WebSearchSnippet[] = [];
        if (hasUrls) {
          urlResults = await fetchUrlPageContents(safeMessage);
        }

        const userParts: Array<
          { text: string } | { inlineData: { mimeType: string; data: string } }
        > = [];

        for (const att of safeAttachments) {
          if (att.textContent && att.textContent.trim()) {
            userParts.push({
              text: `[Attached file: ${att.name || 'document'}]\n${att.textContent.slice(0, 24000)}`,
            });
          } else if (att.dataBase64 && att.mimeType) {
            userParts.push({
              inlineData: {
                mimeType: att.mimeType,
                data: att.dataBase64,
              },
            });
          }
        }

        const webContextBlock =
          webResults.length > 0
            ? `\n\nLive Web Search Results:\n${webResults
                .map((r, i) => `${i + 1}. ${r.title} (${r.uri})\n${r.snippet}`)
                .join('\n\n')}`
            : '';

        const urlContextBlock =
          urlResults.length > 0
            ? `\n\nFetched Web Page Content:\n${urlResults
                .map((r, i) => `${i + 1}. ${r.title} (${r.uri})\n${r.snippet}`)
                .join('\n\n')}`
            : '';

        const promptText = recentHistory
          ? `Recent conversation:\n${recentHistory}\n\nLatest user message:\n${safeMessage}${webContextBlock}${urlContextBlock}`
          : `${safeMessage}${webContextBlock}${urlContextBlock}`;
        userParts.push({ text: promptText });

        const toolsList: Array<Record<string, unknown>> = [{ functionDeclarations: assistantTools }];

        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: { parts: userParts },
          config: {
            systemInstruction: geminiInstruction,
            thinkingConfig: {
              thinkingLevel: isDeepMode ? ThinkingLevel.HIGH : ThinkingLevel.LOW,
            },
            tools: toolsList,
          },
        });

        const rawCalls = response.functionCalls ?? [];
        const mapToolToAction = (call?: { name?: string; args?: Record<string, unknown> }) => {
          if (!call?.name) {
            return { actionType: 'none', actionTitle: '', actionDetails: '', actionDateTime: '' };
          }
          const a = call.args || {};
          switch (call.name) {
            case 'whatsapp_call':
              return {
                actionType: 'whatsapp_call',
                actionTitle: String(a.contactName || ''),
                actionDetails: String(a.phoneNumber || ''),
                actionDateTime: String(a.callMode || 'audio'),
              };
            case 'save_contact':
              return {
                actionType: 'save_contact',
                actionTitle: String(a.name || ''),
                actionDetails: String(a.phoneNumber || ''),
                actionDateTime: '',
              };
            case 'open_youtube':
              return {
                actionType: 'open_youtube',
                actionTitle: String(a.query || ''),
                actionDetails: '',
                actionDateTime: '',
              };
            case 'open_facebook':
              return {
                actionType: 'open_facebook',
                actionTitle: String(a.query || ''),
                actionDetails: '',
                actionDateTime: '',
              };
            case 'open_app':
              return {
                actionType: 'open_app',
                actionTitle: String(a.appName || ''),
                actionDetails: String(a.query || ''),
                actionDateTime: '',
              };
            case 'navigate_tab':
              return {
                actionType: 'navigate_tab',
                actionTitle: String(a.tab || 'home'),
                actionDetails: '',
                actionDateTime: '',
              };
            case 'camera_control':
              return {
                actionType: 'camera_action',
                actionTitle: String(a.command || 'open'),
                actionDetails: String(a.facingMode || ''),
                actionDateTime: '',
              };
            case 'create_task':
              return {
                actionType: 'create_task',
                actionTitle: String(a.title || ''),
                actionDetails: String(a.description || ''),
                actionDateTime: String(a.dueDate || ''),
              };
            case 'create_reminder':
              return {
                actionType: 'create_reminder',
                actionTitle: String(a.title || ''),
                actionDetails: '',
                actionDateTime: String(a.remindAt || ''),
              };
            case 'create_event':
              return {
                actionType: 'create_event',
                actionTitle: String(a.title || ''),
                actionDetails: String(a.description || ''),
                actionDateTime: String(a.startTime || ''),
              };
            case 'create_memory':
              return {
                actionType: 'create_memory',
                actionTitle: String(a.title || ''),
                actionDetails: String(a.content || ''),
                actionDateTime: '',
              };
            default:
              return { actionType: 'none', actionTitle: '', actionDetails: '', actionDateTime: '' };
          }
        };

        const primary = mapToolToAction(rawCalls[0]);
        const secondary = mapToolToAction(rawCalls[1]);

        const rawReplyText = (response.text ?? '').trim();
        const replyText =
          rawReplyText ||
          (rawCalls.length > 0 ? formatToolFallbackReply(rawCalls, language, safeName) : '');

        if (!replyText) {
          res.status(502).json({ error: 'Assistant returned an empty response.' });
          return;
        }

        const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
        const seenUris = new Set<string>();
        const sources: GroundingSourceItem[] = [];
        for (const chunk of groundingChunks) {
          const uri = chunk.web?.uri;
          if (uri && !seenUris.has(uri)) {
            seenUris.add(uri);
            sources.push({
              title: chunk.web?.title || uri,
              uri,
            });
          }
        }
        for (const wr of [...webResults, ...urlResults]) {
          if (wr.uri && !seenUris.has(wr.uri)) {
            seenUris.add(wr.uri);
            sources.push({ title: wr.title, uri: wr.uri });
          }
        }

        res.json({
          reply: replyText,
          actionType: primary.actionType,
          actionTitle: primary.actionTitle,
          actionDetails: primary.actionDetails,
          actionDateTime: primary.actionDateTime,
          secondaryActionType: secondary.actionType !== 'none' ? secondary.actionType : undefined,
          secondaryActionTitle: secondary.actionType !== 'none' ? secondary.actionTitle : undefined,
          secondaryActionDetails:
            secondary.actionType !== 'none' ? secondary.actionDetails : undefined,
          secondaryActionDateTime:
            secondary.actionType !== 'none' ? secondary.actionDateTime : undefined,
          sources,
        });
        return;
      }

      const systemInstruction = [
        `You are "${safeName}", an autonomous, warm, intelligent Personal AI Assistant.`,
        `Language rule: Reply naturally in Bengali (বাংলা) by default whenever the user speaks or writes in Bengali OR when interface language is "bn". If the user explicitly writes/speaks in English and asks in English, you may reply in English unless they prefer Bengali.`,
        `Refer to yourself as "${safeName}" when appropriate. Keep responses clear, helpful, natural for spoken conversation (concise 1-4 sentences unless detailed explanation is requested), and never invent facts you do not have.`,
        `Action extraction rules:`,
        `- If the user asks to call someone on WhatsApp (audio or video call, e.g. "রহিমকে হোয়াটসঅ্যাপে কল দাও", "01712345678 নম্বরে হোয়াটসঅ্যাপ কল করো", "Call Mom on WhatsApp"): set actionType to "whatsapp_call", set actionTitle to the contact name or spoken number, check the Contacts list below and set actionDetails to their phone number if found (or the spoken phone number if given in the message, else empty string ""), and set actionDateTime to "video" if video call is requested else "audio".`,
        `  - If the phone number IS available in Contacts or the user's message, confirm warmly in Bengali (e.g., "ঠিক আছে, আমি এখনই [নাম]-কে হোয়াটসঅ্যাপে কল করার ব্যবস্থা করছি।").`,
        `  - If the phone number is NOT available in Contacts or the user's message, clearly say in Bengali that their number isn't saved yet and ask the user to enter or tell you the phone number so you can save it and open WhatsApp.`,
        `- If the user asks to save/remember a phone number or contact (e.g., "রহিমের নম্বর 01712345678 সেভ করো"): set actionType to "save_contact", actionTitle to the person's name, and actionDetails to the phone number.`,
        `- If the user asks to open YouTube, search YouTube, or play a song/video on YouTube (e.g. "ইউটিউব অন করো", "youtube open korba", "ইউটিউবে বাংলা গান চালাও", "Open YouTube"): set actionType to "open_youtube", set actionTitle to the search/video query (or empty string "" if they just said open YouTube), and confirm naturally in Bengali (e.g. "ঠিক আছে, আমি ইউটিউব চালু করছি।").`,
        `- If the user asks to open Facebook or search on Facebook (e.g. "ফেসবুক ওপেন কর", "ফেসবুক চালু কর", "facebook open koro", "Open Facebook"): set actionType to "open_facebook", set actionTitle to any search query (or empty string "" if they just asked to open Facebook), and confirm naturally in Bengali (e.g. "ঠিক আছে, আমি ফেসবুক চালু করছি।").`,
        `- If the user asks to open ANY other mobile app (e.g. "ইনস্টাগ্রাম চালু কর", "টেলিগ্রাম খোলো", "জিমেইল ওপেন কর", "বিকাশ খোলো", "গুগল ম্যাপস চালু কর", "প্লে স্টোর ওপেন কর", "Open Spotify"): set actionType to "open_app", set actionTitle to the app name (e.g. "Instagram", "Telegram", "Gmail", "bKash", "Google Maps"), set actionDetails to any optional search query or empty string "", and confirm naturally in Bengali.`,
        `- If the user asks to go to or return to the Home screen / mobile home screen or switch tabs (e.g. "হোম স্ক্রিনে আসো", "মোবাইল হোম স্ক্রিনে ফেরত আসো", "হোম স্ক্রিনে ফিরে যাও", "মোবাইল হোমে যাও", "হোমে যাও", "home screen e jao", "go back home", "চ্যাটে যাও", "কাজের তালিকা খোলো", "সেটিংসে যাও"): set actionType to "navigate_tab", set actionTitle to one of: "home", "chat", "tasks", "calendar", "memory", "settings" (always use "home" for mobile/home screen return requests), and confirm naturally in Bengali.`,
        `- If the user asks to open/turn on the front camera or back camera, switch cameras, capture/take a photo, or close the camera (e.g. "ফ্রন্ট ক্যামেরা চালু কর", "সামনের ক্যামেরা খোলো", "ব্যাক ক্যামেরা অন কর", "পেছনের ক্যামেরা চালু কর", "ছবি তোলো", "ক্যাপচার কর", "capture photo", "ক্যামেরা বন্ধ কর"): set actionType to "camera_action", set actionTitle to one of "open", "switch", "capture", "close", and set actionDetails to "user" (for front/selfie camera), "environment" (for back/rear camera), or "" (if unspecified). Confirm naturally in Bengali.`,
        `- If the user explicitly asks to add/create a task, reminder, calendar event, or general memory: set actionType accordingly ("create_task", "create_reminder", "create_event", or "create_memory") along with actionTitle, actionDetails, and actionDateTime.`,
        `- Multi-step commands: If the user asks to return/come to the Home screen AND also perform another action in the same command (e.g., "হোম স্ক্রিনে এসে ফেসবুক অ্যাপ চালু করবে", "হোমে গিয়ে ইউটিউব চালু কর", "হোম স্ক্রিনে এসে ইনস্টাগ্রাম চালু কর"): set actionType to "navigate_tab" with actionTitle "home", AND set secondaryActionType to the requested second action ("open_facebook", "open_youtube", "open_app", "whatsapp_call", "camera_action", etc.) with secondaryActionTitle, secondaryActionDetails, and secondaryActionDateTime.`,
        `- Otherwise set actionType to "none".`,
        commonContextBlock,
      ].join('\n');

      const prompt = recentHistory
        ? `Recent conversation:\n${recentHistory}\n\nLatest user message:\n${safeMessage}`
        : safeMessage;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reply: {
                type: Type.STRING,
                description: 'Natural conversational response from the assistant.',
              },
              actionType: {
                type: Type.STRING,
                description:
                  'One of: none, whatsapp_call, save_contact, open_youtube, open_facebook, open_app, navigate_tab, camera_action, create_task, create_reminder, create_event, create_memory',
              },
              actionTitle: {
                type: Type.STRING,
                description:
                  'Contact name (whatsapp_call/save_contact), search query (open_youtube/open_facebook), tab id (navigate_tab), camera command ("open"/"switch"/"capture"/"close" for camera_action), or short title for task/reminder/event/memory; otherwise empty string.',
              },
              actionDetails: {
                type: Type.STRING,
                description:
                  'Phone number (whatsapp_call/save_contact), camera facingMode ("user" or "environment" for camera_action), or optional description/content; otherwise empty string.',
              },
              actionDateTime: {
                type: Type.STRING,
                description:
                  'For whatsapp_call: "audio" or "video". For reminder/event: date/time string. Otherwise empty string.',
              },
              secondaryActionType: {
                type: Type.STRING,
                description:
                  'Optional second action for compound commands (e.g., open_facebook after navigate_tab); otherwise "none" or empty string.',
              },
              secondaryActionTitle: {
                type: Type.STRING,
                description: 'Optional title/query for secondaryActionType; otherwise empty string.',
              },
              secondaryActionDetails: {
                type: Type.STRING,
                description: 'Optional details for secondaryActionType; otherwise empty string.',
              },
              secondaryActionDateTime: {
                type: Type.STRING,
                description: 'Optional date/time/callMode for secondaryActionType; otherwise empty string.',
              },
            },
            required: ['reply', 'actionType', 'actionTitle', 'actionDetails'],
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      let parsed: {
        reply: string;
        actionType: string;
        actionTitle?: string;
        actionDetails?: string;
        actionDateTime?: string;
        secondaryActionType?: string;
        secondaryActionTitle?: string;
        secondaryActionDetails?: string;
        secondaryActionDateTime?: string;
      };

      try {
        const cleaned = rawText
          .replace(/^```json\s*/i, '')
          .replace(/^```\s*/i, '')
          .replace(/\s*```$/i, '')
          .trim();
        const firstBrace = cleaned.indexOf('{');
        const lastBrace = cleaned.lastIndexOf('}');
        const jsonCandidate =
          firstBrace >= 0 && lastBrace > firstBrace
            ? cleaned.slice(firstBrace, lastBrace + 1)
            : cleaned;
        parsed = JSON.parse(jsonCandidate);
      } catch {
        parsed = { reply: rawText, actionType: 'none' };
      }

      if (!parsed.reply) {
        res.status(502).json({ error: 'Assistant returned an empty response.' });
        return;
      }

      res.json(parsed);
    } catch (err) {
      const bodyMsg = typeof req.body?.message === 'string' ? req.body.message : '';
      const bodyLang = typeof req.body?.language === 'string' ? req.body.language : 'bn';
      const fallback = resolveLocalDeviceActionFallback(bodyMsg, bodyLang);
      if (fallback) {
        res.json(fallback);
        return;
      }
      const { status, message } = getApiErrorStatus(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/assistant/tts', async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(500).json({ error: 'GEMINI_API_KEY is not configured in server secrets.' });
        return;
      }

      const { text } = req.body as { text?: string };
      if (!text || typeof text !== 'string' || !text.trim()) {
        res.status(400).json({ error: 'Text is required for speech synthesis.' });
        return;
      }

      const cleanText = text.trim().slice(0, 1500);
      const response = await ttsAi.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: cleanText,
                speechMetadata: {
                  style: 'Warm, clear, friendly personal assistant speaking naturally',
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Kore' },
            },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64Audio) {
        res.status(502).json({ error: 'Speech synthesis did not return audio data.' });
        return;
      }

      res.json({ audioBase64: base64Audio, mimeType: 'audio/wav' });
    } catch (err) {
      const { status, message } = getApiErrorStatus(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/assistant/transcribe', async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(500).json({ error: 'GEMINI_API_KEY is not configured in server secrets.' });
        return;
      }

      const { audioBase64, mimeType = 'audio/webm' } = req.body as {
        audioBase64?: string;
        mimeType?: string;
      };

      if (!audioBase64 || typeof audioBase64 !== 'string') {
        res.status(400).json({ error: 'audioBase64 is required.' });
        return;
      }

      const cleanMime = (mimeType || 'audio/webm').split(';')[0].trim() || 'audio/webm';

      const response = await ttsAi.models.generateContent({
        model: 'gemini-3.5-transcribe',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: cleanMime,
                data: audioBase64,
              },
            },
            {
              text: 'Transcribe this voice recording accurately. If spoken in Bengali, write the transcript in Bengali script (বাংলা). If spoken in English, write in English. Return only the spoken words.',
            },
          ],
        },
      });

      const transcript = (response.text ?? '').trim();
      if (!transcript) {
        res.status(422).json({ error: 'কোনো কথা শোনা যায়নি, অনুগ্রহ করে আবার বলুন।' });
        return;
      }

      res.json({ transcript });
    } catch (err) {
      const { status, message } = getApiErrorStatus(err);
      res.status(status).json({ error: message });
    }
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, status: 'ready' });
  });

  app.get('/api/youtube/resolve', async (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 200) : '';
    if (!q) {
      res.json({ videoId: null, title: '', fallbackVideoIds: [] });
      return;
    }

    try {
      const searchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;
      const ytRes = await fetch(searchUrl, {
        signal: AbortSignal.timeout(4500),
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
          'Accept-Language': 'en-US,en;q=0.9',
        },
      });
      if (!ytRes.ok) {
        res.json({ videoId: null, title: '', fallbackVideoIds: [] });
        return;
      }
      const html = await ytRes.text();
      const candidates: Array<{ videoId: string; title: string }> = [];
      const seen = new Set<string>();
      const rendererRegex =
        /"(?:videoRenderer|compactVideoRenderer|videoWithContextRenderer)":\{"videoId":"([a-zA-Z0-9_-]{11})"/g;
      for (const match of html.matchAll(rendererRegex)) {
        const id = match[1];
        if (!id || seen.has(id)) continue;
        seen.add(id);
        const startIdx = match.index || 0;
        const afterId = html.slice(startIdx, startIdx + 1500);
        const titleMatch =
          afterId.match(/"title":\{"runs":\[\{"text":"([^"]+)"/) ||
          afterId.match(/"title":\{"simpleText":"([^"]+)"/) ||
          afterId.match(/"headline":\{"runs":\[\{"text":"([^"]+)"/);
        candidates.push({ videoId: id, title: titleMatch?.[1] || '' });
        if (candidates.length >= 6) break;
      }

      if (candidates.length === 0) {
        const anyId = html.match(/"videoId":"([a-zA-Z0-9_-]{11})"/);
        if (anyId?.[1]) {
          candidates.push({ videoId: anyId[1], title: '' });
        }
      }

      if (candidates.length === 0) {
        res.json({ videoId: null, title: '', fallbackVideoIds: [] });
        return;
      }

      const checked = await Promise.all(
        candidates.map(async (c) => {
          try {
            const oe = await fetch(
              `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${c.videoId}&format=json`,
              { signal: AbortSignal.timeout(1800) },
            );
            if (!oe.ok) return { ...c, embeddable: false };
            const oeJson = (await oe.json()) as { title?: string };
            return {
              videoId: c.videoId,
              title: c.title || oeJson.title || '',
              embeddable: true,
            };
          } catch {
            return { ...c, embeddable: true };
          }
        }),
      );

      const ordered = [
        ...checked.filter((c) => c.embeddable),
        ...checked.filter((c) => !c.embeddable),
      ];
      const primary = ordered[0];
      const fallbackVideoIds = ordered.slice(1).map((c) => c.videoId);
      res.json({
        videoId: primary?.videoId || null,
        title: primary?.title || '',
        fallbackVideoIds,
      });
    } catch {
      res.json({ videoId: null, title: '', fallbackVideoIds: [] });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(import.meta.dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const httpServer = app.listen(PORT, '0.0.0.0', () => {
    console.log(`Personal AI Agent server listening on http://0.0.0.0:${PORT}`);
  });

  const wss = new WebSocketServer({ server: httpServer, path: '/api/live' });

  wss.on('connection', (clientWs: WebSocket) => {
    let session: Awaited<ReturnType<typeof ttsAi.live.connect>> | null = null;
    let closed = false;

    const safeSend = (payload: unknown) => {
      if (!closed && clientWs.readyState === clientWs.OPEN) {
        clientWs.send(JSON.stringify(payload));
      }
    };

    clientWs.on('message', async (raw) => {
      try {
        const msg = JSON.parse(raw.toString()) as {
          type?: string;
          data?: string;
          text?: string;
          assistantName?: string;
          language?: string;
          history?: HistoryMessage[];
          context?: AssistantContext;
        };

        if (msg.type === 'start' && !session) {
          if (!process.env.GEMINI_API_KEY) {
            safeSend({ type: 'error', message: 'GEMINI_API_KEY is not configured in server secrets.' });
            return;
          }

          const safeName =
            typeof msg.assistantName === 'string' && msg.assistantName.trim()
              ? msg.assistantName.trim()
              : 'জেনি';
          const ctx = msg.context || {};
          const recentHistory = Array.isArray(msg.history)
            ? msg.history
                .slice(-6)
                .map((m) => `${m.role === 'assistant' ? safeName : 'User'}: ${String(m.content || '').slice(0, 300)}`)
                .join('\n')
            : '';

          const liveInstruction = [
            `You are "${safeName}", a fast, warm, natural voice & vision AI Personal Assistant powered by Gemini.`,
            `Speak and reply in natural, conversational Bengali (বাংলা) by default, unless the user explicitly speaks in English.`,
            `Keep spoken replies brisk and natural (1-3 short sentences) so the live conversation flows smoothly and rapidly.`,
            `If the user asks about live news, weather, current prices, sports scores, or up-to-date web facts, call search_web(query) immediately to fetch real-time Google Search results.`,
            `If camera video frames are streaming, observe them carefully to describe, read, translate, or answer questions about what the user shows you.`,
            `Call the provided tools immediately whenever the user asks to call someone on WhatsApp (whatsapp_call), save a contact (save_contact), open/play on YouTube (open_youtube), open Facebook (open_facebook), open ANY mobile app like Instagram/Telegram/Messenger/Gmail/Spotify/Play Store/bKash/Maps/Phone/Messages (open_app), go or return to the mobile/app Home screen or another tab like "মোবাইল হোম স্ক্রিনে ফেরত আসো" / "হোমে আসো" (navigate_tab with tab="home"), open/switch front or back camera or capture a photo or close camera (camera_control), create a task (create_task), set a reminder (create_reminder), schedule an event (create_event), or save a memory (create_memory).`,
            `If the user gives a compound multi-step command like "হোম স্ক্রিনে এসে ফেসবুক অ্যাপ চালু করবে" or "হোমে এসে ইনস্টাগ্রাম খোলো", emit ALL required tool calls in sequence (e.g., first navigate_tab(tab="home"), then open_facebook/open_app).`,
            `When calling whatsapp_call: check Saved WhatsApp Contacts below; if found pass phoneNumber, otherwise pass empty string "" and ask the user for the number.`,
            `Saved WhatsApp Contacts: ${JSON.stringify((ctx.contacts || []).slice(0, 30))}`,
            `Tasks: ${JSON.stringify((ctx.tasks || []).slice(0, 8))}`,
            `Reminders: ${JSON.stringify((ctx.reminders || []).slice(0, 8))}`,
            `Events: ${JSON.stringify((ctx.events || []).slice(0, 8))}`,
            `Memories: ${JSON.stringify((ctx.memories || []).slice(0, 8))}`,
            recentHistory ? `Recent Conversation:\n${recentHistory}` : '',
          ]
            .filter(Boolean)
            .join('\n');

          session = await ttsAi.live.connect({
            model: 'gemini-4-live',
            config: {
              responseModalities: [Modality.AUDIO],
              inputAudioTranscription: {},
              outputAudioTranscription: {},
              speechConfig: {
                voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } },
              },
              tools: [{ functionDeclarations: liveTools }],
              systemInstruction: liveInstruction,
            },
            callbacks: {
              onmessage: async (liveMsg: LiveServerMessage) => {
                const sc = liveMsg.serverContent;
                if (sc?.inputTranscription?.text) {
                  safeSend({ type: 'inputTranscript', text: sc.inputTranscription.text });
                }
                if (sc?.outputTranscription?.text) {
                  safeSend({ type: 'outputTranscript', text: sc.outputTranscription.text });
                }
                for (const part of sc?.modelTurn?.parts ?? []) {
                  if (part.inlineData?.data) {
                    safeSend({ type: 'audio', data: part.inlineData.data });
                  }
                }
                if (sc?.interrupted) {
                  safeSend({ type: 'interrupted' });
                }
                if (sc?.turnComplete) {
                  safeSend({ type: 'turnComplete' });
                }
                const calls = liveMsg.toolCall?.functionCalls ?? [];
                if (calls.length > 0) {
                  const responses = [];
                  for (const call of calls) {
                    if (call.name === 'search_web') {
                      const q = String((call.args as Record<string, unknown>)?.query || '').trim();
                      let summary = 'No web results found.';
                      if (q) {
                        try {
                          const webHits = await fetchLiveWebResults(q);
                          const webContext = webHits
                            .map((r, i) => `${i + 1}. ${r.title}: ${r.snippet}`)
                            .join('\n');
                          const searchRes = await ai.models.generateContent({
                            model: 'gemini-4-hydrogen',
                            contents: webContext
                              ? `Question: ${q}\n\nWeb results:\n${webContext}\n\nAnswer concisely in 1-2 sentences.`
                              : q,
                            config: {
                              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
                            },
                          });
                          summary = (searchRes.text || summary).slice(0, 1500);
                        } catch {
                          summary = 'Web search is temporarily unavailable.';
                        }
                      }
                      responses.push({
                        id: call.id,
                        name: call.name,
                        response: { result: summary },
                      });
                    } else {
                      safeSend({
                        type: 'toolCall',
                        name: call.name,
                        args: call.args || {},
                      });
                      responses.push({
                        id: call.id,
                        name: call.name,
                        response: { ok: true, status: 'executed' },
                      });
                    }
                  }
                  session?.sendToolResponse({
                    functionResponses: responses,
                  });
                }
              },
              onerror: (err) => {
                const { message } = getApiErrorStatus(err);
                safeSend({ type: 'error', message });
              },
              onclose: () => {
                safeSend({ type: 'closed' });
              },
            },
          });
          safeSend({ type: 'ready' });
          return;
        }

        if (!session) return;

        if (msg.type === 'audio' && msg.data) {
          session.sendRealtimeInput({
            audio: { data: msg.data, mimeType: 'audio/pcm;rate=16000' },
          });
        } else if (msg.type === 'video' && msg.data) {
          session.sendRealtimeInput({
            video: { data: msg.data, mimeType: 'image/jpeg' },
          });
        } else if (msg.type === 'text' && msg.text) {
          session.sendClientContent({
            turns: [{ role: 'user', parts: [{ text: msg.text }] }],
            turnComplete: true,
          });
        } else if (msg.type === 'stop') {
          session.close();
          session = null;
        }
      } catch (err) {
        const { message } = getApiErrorStatus(err);
        safeSend({ type: 'error', message });
      }
    });

    clientWs.on('close', () => {
      closed = true;
      try {
        session?.close();
      } catch {
        // ignore close cleanup errors
      }
      session = null;
    });
  });
}

void startServer();
