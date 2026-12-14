import type { MemoryItem } from '../types';

const BENGALI_DIGITS: Record<string, string> = {
  '০': '0',
  '১': '1',
  '২': '2',
  '৩': '3',
  '৪': '4',
  '৫': '5',
  '৬': '6',
  '৭': '7',
  '৮': '8',
  '৯': '9',
};

export function toAsciiDigits(input: string): string {
  return input.replace(/[০-৯]/g, (ch) => BENGALI_DIGITS[ch] ?? ch);
}

export interface NormalizedPhone {
  digits: string;
  displayPhone: string;
  isValid: boolean;
}

export function normalizeWhatsAppPhone(raw: string): NormalizedPhone {
  const ascii = toAsciiDigits(raw || '');
  // Extract first phone-like sequence (supports +, spaces, hyphens, parentheses)
  const match = ascii.match(/(\+?\d[\d\s\-()]{6,20}\d)/);
  const candidate = match ? match[1] : ascii;
  const cleaned = candidate.replace(/[^\d+]/g, '');

  let digits = cleaned.startsWith('+') ? cleaned.slice(1) : cleaned;
  digits = digits.replace(/\D/g, '');

  // Handle international prefix 00
  if (digits.startsWith('00') && digits.length > 10) {
    digits = digits.slice(2);
  }

  // Handle Bangladesh local mobile numbers like 01712345678 -> 8801712345678
  if (digits.startsWith('01') && digits.length === 11) {
    digits = `88${digits}`;
  } else if (digits.startsWith('0') && digits.length === 11) {
    digits = `88${digits}`;
  }

  const isValid = digits.length >= 8 && digits.length <= 15;
  return {
    digits,
    displayPhone: isValid ? `+${digits}` : raw.trim(),
    isValid,
  };
}

export interface WhatsAppLinks {
  waAppUrl: string;
  waCallUrl: string;
  waWebUrl: string;
}

export function buildWhatsAppUrls(digits: string): WhatsAppLinks {
  const cleanDigits = digits.replace(/\D/g, '');
  return {
    waAppUrl: `whatsapp://send?phone=${cleanDigits}`,
    waCallUrl: `whatsapp://call?number=${cleanDigits}`,
    waWebUrl: `https://wa.me/${cleanDigits}`,
  };
}

export interface ResolvedWhatsAppContact {
  contactName: string;
  phoneDigits: string | null;
  displayPhone: string | null;
  matchedMemory?: MemoryItem;
}

export function resolveWhatsAppContact(
  targetNameOrPhone: string,
  phoneHint: string | undefined,
  memories: MemoryItem[],
): ResolvedWhatsAppContact {
  const cleanTarget = (targetNameOrPhone || '').trim();

  if (phoneHint && phoneHint.trim()) {
    const hinted = normalizeWhatsAppPhone(phoneHint);
    if (hinted.isValid) {
      return {
        contactName: cleanTarget || hinted.displayPhone,
        phoneDigits: hinted.digits,
        displayPhone: hinted.displayPhone,
      };
    }
  }

  const direct = normalizeWhatsAppPhone(cleanTarget);
  if (direct.isValid) {
    return {
      contactName: cleanTarget || direct.displayPhone,
      phoneDigits: direct.digits,
      displayPhone: direct.displayPhone,
    };
  }

  const needle = cleanTarget.toLowerCase();
  if (needle) {
    const orderedMemories = [
      ...memories.filter((m) => m.category === 'contact'),
      ...memories.filter((m) => m.category !== 'contact'),
    ];

    for (const mem of orderedMemories) {
      const titleLower = mem.title.toLowerCase();
      const contentLower = mem.content.toLowerCase();
      if (
        titleLower === needle ||
        titleLower.includes(needle) ||
        needle.includes(titleLower) ||
        contentLower.includes(needle)
      ) {
        const extracted = normalizeWhatsAppPhone(mem.content);
        if (extracted.isValid) {
          return {
            contactName: mem.title,
            phoneDigits: extracted.digits,
            displayPhone: extracted.displayPhone,
            matchedMemory: mem,
          };
        }
      }
    }
  }

  return {
    contactName: cleanTarget,
    phoneDigits: null,
    displayPhone: null,
  };
}
