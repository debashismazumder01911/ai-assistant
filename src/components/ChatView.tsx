import { useState, type FormEvent } from 'react';
import { Check, Copy, Plus, Send, MessageSquare, Mic, MicOff, Volume2 } from 'lucide-react';
import { AppLaunchCard } from './AppLaunchCard';
import { FacebookActionCard } from './FacebookActionCard';
import { GeminiComposerControls } from './GeminiComposerControls';
import { RichMessageContent } from './RichMessageContent';
import { WhatsAppCallCard } from './WhatsAppCallCard';
import { YouTubeActionCard } from './YouTubeActionCard';
import type { LiveVoiceStatus } from '../hooks/useLiveVoiceSession';
import { getTranslations } from '../i18n/translations';
import { speakAssistantReply, unlockAudioPlayback } from '../services/aiAssistantService';
import type {
  AssistantThinkingMode,
  Conversation,
  ConversationMessage,
  GroundingSource,
  LanguageCode,
  PendingAppLaunchAction,
  PendingFacebookAction,
  PendingWhatsAppAction,
  PendingYouTubeAction,
  PromptAttachment,
} from '../types';

interface LiveVoiceProps {
  status: LiveVoiceStatus;
  isActive: boolean;
  micLevel: number;
  liveUserText: string;
  liveAssistantText: string;
  liveError: string | null;
  onToggleLive: () => void;
}

interface ChatViewProps {
  language: LanguageCode;
  assistantName: string;
  conversations: Conversation[];
  activeConversationId: string | null;
  messages: ConversationMessage[];
  messageSources?: Record<string, GroundingSource[]>;
  attachments: PromptAttachment[];
  thinkingMode: AssistantThinkingMode;
  useSearch: boolean;
  onAddAttachments: (next: PromptAttachment[]) => void;
  onRemoveAttachment: (id: string) => void;
  onChangeThinkingMode: (mode: AssistantThinkingMode) => void;
  onToggleSearch: () => void;
  pendingWhatsAppCall: PendingWhatsAppAction | null;
  pendingYouTubeAction: PendingYouTubeAction | null;
  pendingFacebookAction?: PendingFacebookAction | null;
  pendingAppLaunch?: PendingAppLaunchAction | null;
  liveVoice: LiveVoiceProps;
  onDismissWhatsAppCall: () => void;
  onDismissYouTubeAction: () => void;
  onDismissFacebookAction?: () => void;
  onDismissAppLaunch?: () => void;
  onSaveContactAndCall: (name: string, phone: string) => Promise<void>;
  onBeforeExternalLaunch?: () => void;
  onSelectConversation: (id: string) => void;
  onCreateConversation: () => Promise<void>;
  onSendMessage: (content: string, inputMode?: 'text' | 'voice') => Promise<string | null>;
}

export function ChatView({
  language,
  assistantName,
  conversations,
  activeConversationId,
  messages,
  messageSources = {},
  attachments,
  thinkingMode,
  useSearch,
  onAddAttachments,
  onRemoveAttachment,
  onChangeThinkingMode,
  onToggleSearch,
  pendingWhatsAppCall,
  pendingYouTubeAction,
  pendingFacebookAction,
  pendingAppLaunch,
  liveVoice,
  onDismissWhatsAppCall,
  onDismissYouTubeAction,
  onDismissFacebookAction,
  onDismissAppLaunch,
  onSaveContactAndCall,
  onBeforeExternalLaunch,
  onSelectConversation,
  onCreateConversation,
  onSendMessage,
}: ChatViewProps) {
  const t = getTranslations(language);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if ((!trimmed && attachments.length === 0) || sending) return;
    unlockAudioPlayback();
    setSending(true);
    setErrorMsg(null);
    try {
      setDraft('');
      await onSendMessage(trimmed, 'text');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setSending(false);
    }
  };

  const busy = sending;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[600px]">
      <aside className="lg:col-span-4 rounded-3xl border border-slate-200 dark:border-[#1E2947] bg-white dark:bg-[#11182B] p-4 flex flex-col">
        <div className="flex items-center justify-between mb-4 px-1">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">{t.nav.chat}</h2>
          <button
            type="button"
            onClick={() => void onCreateConversation()}
            className="min-h-[36px] px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t.actions.newChat}</span>
          </button>
        </div>

        <div className="space-y-1.5 overflow-y-auto flex-1">
          {conversations.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 p-3">{t.empty.messages}</p>
          ) : (
            conversations.map((conv) => {
              const active = conv.id === activeConversationId;
              return (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => onSelectConversation(conv.id)}
                  className={`w-full text-left p-3 rounded-2xl transition-colors ${
                    active
                      ? 'bg-blue-50 dark:bg-[#17203A] border border-blue-200 dark:border-blue-800'
                      : 'hover:bg-slate-50 dark:hover:bg-[#17203A]/60 border border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {conv.title}
                    </p>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-1">
                    {conv.lastMessagePreview || '—'}
                  </p>
                </button>
              );
            })
          )}
        </div>
      </aside>

      <section className="lg:col-span-8 rounded-3xl border border-slate-200 dark:border-[#1E2947] bg-white dark:bg-[#11182B] p-5 flex flex-col justify-between">
        <div className="pb-3 border-b border-slate-100 dark:border-[#1E2947] flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50">
              {conversations.find((c) => c.id === activeConversationId)?.title || assistantName}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{t.phase1Notice}</p>
          </div>
        </div>

        <div className="flex-1 py-4 space-y-3 overflow-y-auto max-h-[440px]">
          {messages.length === 0 ? (
            <div className="h-full flex items-center justify-center py-12">
              <p className="text-sm text-slate-500 dark:text-slate-400 text-center max-w-sm">
                {t.empty.messages}
              </p>
            </div>
          ) : (
            messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm ${
                      isUser
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 dark:bg-[#17203A] text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {!isUser && (
                      <p className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 mb-1">
                        {assistantName}
                      </p>
                    )}
                    <RichMessageContent
                      content={msg.content}
                      sources={!isUser ? messageSources[msg.content.slice(0, 120)] : undefined}
                      language={language}
                      isUser={isUser}
                    />
                    <div className="mt-1.5 flex items-center justify-between gap-3">
                      <span
                        className={`text-[11px] ${
                          isUser ? 'text-blue-100' : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {msg.inputMode} · {msg.language.toUpperCase()}
                      </span>
                      {!isUser && (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => void speakAssistantReply(msg.content)}
                            aria-label="Speak reply"
                            className="text-blue-600 dark:text-blue-400 hover:opacity-80 p-1"
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              void navigator.clipboard?.writeText(msg.content).then(() => {
                                setCopiedId(msg.id);
                                window.setTimeout(() => setCopiedId(null), 1800);
                              });
                            }}
                            aria-label="Copy reply"
                            className="text-slate-500 dark:text-slate-300 hover:opacity-80 p-1"
                          >
                            {copiedId === msg.id ? (
                              <Check className="w-3.5 h-3.5 text-emerald-500" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {liveVoice.isActive && (
          <div className="pb-2 space-y-1.5">
            <div className="flex items-center gap-3 text-xs text-violet-600 dark:text-violet-400">
              <span>
                {liveVoice.status === 'connecting'
                  ? language === 'bn'
                    ? 'সংযোগ হচ্ছে...'
                    : 'Connecting...'
                  : liveVoice.status === 'speaking'
                    ? language === 'bn'
                      ? `${assistantName} কথা বলছে...`
                      : `${assistantName} is speaking...`
                    : t.voiceListening}
              </span>
              <div className="w-24 h-1.5 rounded-full bg-slate-200 dark:bg-[#17203A] overflow-hidden">
                <div
                  className="h-full bg-violet-600 transition-transform duration-75 origin-left"
                  style={{ transform: `scaleX(${Math.max(0.08, liveVoice.micLevel / 100)})` }}
                />
              </div>
            </div>
            {(liveVoice.liveUserText || liveVoice.liveAssistantText) && (
              <div className="text-xs rounded-xl bg-slate-50 dark:bg-[#17203A] p-2.5 space-y-1">
                {liveVoice.liveUserText && <p className="text-slate-700 dark:text-slate-300">{liveVoice.liveUserText}</p>}
                {liveVoice.liveAssistantText && <p className="font-medium text-violet-700 dark:text-violet-300">{liveVoice.liveAssistantText}</p>}
              </div>
            )}
          </div>
        )}

        {pendingWhatsAppCall && (
          <div className="pb-3">
            <WhatsAppCallCard
              language={language}
              action={pendingWhatsAppCall}
              onDismiss={onDismissWhatsAppCall}
              onSaveContactAndCall={onSaveContactAndCall}
              onBeforeExternalLaunch={onBeforeExternalLaunch}
            />
          </div>
        )}

        {pendingYouTubeAction && (
          <div className="pb-3">
            <YouTubeActionCard
              language={language}
              action={pendingYouTubeAction}
              onDismiss={onDismissYouTubeAction}
              onBeforeExternalLaunch={onBeforeExternalLaunch}
            />
          </div>
        )}

        {pendingFacebookAction && (
          <div className="pb-3">
            <FacebookActionCard
              language={language}
              action={pendingFacebookAction}
              onDismiss={() => onDismissFacebookAction?.()}
              onBeforeExternalLaunch={onBeforeExternalLaunch}
            />
          </div>
        )}

        {pendingAppLaunch && (
          <div className="pb-3">
            <AppLaunchCard
              language={language}
              action={pendingAppLaunch}
              onDismiss={() => onDismissAppLaunch?.()}
              onBeforeExternalLaunch={onBeforeExternalLaunch}
            />
          </div>
        )}

        {(errorMsg || liveVoice.liveError) && (
          <p className="pb-2 text-xs text-rose-600 dark:text-rose-400">{errorMsg || liveVoice.liveError}</p>
        )}

        <form onSubmit={(e) => void handleSubmit(e)} className="pt-3 border-t border-slate-100 dark:border-[#1E2947] space-y-2.5">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={liveVoice.onToggleLive}
              aria-label={t.voicePrompt}
              className={`min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center border transition-colors ${
                liveVoice.isActive
                  ? 'bg-violet-600 border-violet-500 text-white'
                  : 'border-slate-200 dark:border-[#1E2947] bg-slate-50 dark:bg-[#17203A] text-slate-700 dark:text-slate-200'
              }`}
            >
              {liveVoice.isActive ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>
            <input
              type="text"
              value={draft}
              maxLength={8000}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={t.commandPlaceholder}
              className="flex-1 min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-[#1E2947] bg-slate-50 dark:bg-[#17203A] text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              type="submit"
              disabled={busy || (!draft.trim() && attachments.length === 0)}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold flex items-center gap-2 transition-colors disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              <span>{busy ? '...' : t.send}</span>
            </button>
          </div>
          <GeminiComposerControls
            language={language}
            attachments={attachments}
            thinkingMode={thinkingMode}
            useSearch={useSearch}
            onAddAttachments={onAddAttachments}
            onRemoveAttachment={onRemoveAttachment}
            onChangeThinkingMode={onChangeThinkingMode}
            onToggleSearch={onToggleSearch}
          />
        </form>
      </section>
    </div>
  );
}
