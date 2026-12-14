import { useState, type FormEvent } from 'react';
import { ExternalLink, PhoneCall, Smartphone, UserPlus, Video, X } from 'lucide-react';
import type { LanguageCode, PendingWhatsAppAction } from '../types';
import { buildWhatsAppUrls, normalizeWhatsAppPhone } from '../utils/whatsapp';

interface WhatsAppCallCardProps {
  language: LanguageCode;
  action: PendingWhatsAppAction;
  onDismiss: () => void;
  onSaveContactAndCall: (name: string, phone: string) => Promise<void>;
  onBeforeExternalLaunch?: () => void;
}

export function WhatsAppCallCard({
  language,
  action,
  onDismiss,
  onSaveContactAndCall,
  onBeforeExternalLaunch,
}: WhatsAppCallCardProps) {
  const [nameInput, setNameInput] = useState(action.contactName || '');
  const [phoneInput, setPhoneInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const isBn = language === 'bn';

  const handleSaveAndCall = async (e: FormEvent) => {
    e.preventDefault();
    const norm = normalizeWhatsAppPhone(phoneInput);
    if (!norm.isValid) {
      setLocalError(
        isBn
          ? 'সঠিক মোবাইল নম্বর দিন (যেমন: 01712345678 বা +8801712345678)।'
          : 'Enter a valid phone number (e.g., 01712345678 or +8801712345678).',
      );
      return;
    }
    setLocalError(null);
    setSaving(true);
    try {
      await onSaveContactAndCall(nameInput.trim() || norm.displayPhone, norm.displayPhone);
      setPhoneInput('');
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  };

  if (action.needsPhone || !action.phoneDigits) {
    return (
      <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 p-4 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <UserPlus className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900 dark:text-slate-50 truncate">
                {isBn
                  ? 'হোয়াটসঅ্যাপ কলের জন্য নম্বর সেভ করুন'
                  : 'Save Contact Number for WhatsApp Call'}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                {isBn
                  ? 'একবার সেভ করলে পরবর্তীতে শুধু নাম বললেই জেনি কল করতে পারবে।'
                  : 'Save once so Jeni can open WhatsApp by name next time.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Close"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSaveAndCall(e)} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <input
            type="text"
            required
            maxLength={120}
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            placeholder={isBn ? 'নাম (যেমন: রহিম)' : 'Contact name'}
            className="min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-[#1E2947] bg-white dark:bg-[#11182B] text-sm"
          />
          <input
            type="tel"
            required
            maxLength={24}
            value={phoneInput}
            onChange={(e) => setPhoneInput(e.target.value)}
            placeholder={isBn ? 'নম্বর (017XXXXXXXX)' : 'Phone (+88017...)'}
            className="min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-[#1E2947] bg-white dark:bg-[#11182B] text-sm"
          />
          <button
            type="submit"
            disabled={saving}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
          >
            <PhoneCall className="w-4 h-4" />
            <span>
              {saving
                ? isBn
                  ? 'সংরক্ষণ হচ্ছে...'
                  : 'Saving...'
                : isBn
                  ? 'সেভ ও কল প্রস্তুত করুন'
                  : 'Save & Prepare Call'}
            </span>
          </button>
        </form>
        {localError && <p className="text-xs text-rose-600 dark:text-rose-400">{localError}</p>}
      </div>
    );
  }

  const { waAppUrl, waWebUrl } = buildWhatsAppUrls(action.phoneDigits);

  return (
    <div className="rounded-2xl border border-emerald-300 dark:border-emerald-800/70 bg-emerald-50/80 dark:bg-emerald-950/35 p-4 space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
            {action.callMode === 'video' ? (
              <Video className="w-5 h-5" />
            ) : (
              <PhoneCall className="w-5 h-5" />
            )}
          </span>
          <div className="min-w-0">
            <p className="text-sm font-bold text-slate-900 dark:text-slate-50 truncate">
              {action.contactName || action.displayPhone}
            </p>
            <p className="text-xs text-emerald-700 dark:text-emerald-300 tabular-nums">
              WhatsApp {action.callMode === 'video' ? (isBn ? 'ভিডিও কল' : 'Video Call') : isBn ? 'ভয়েস কল' : 'Voice Call'} ·{' '}
              {action.displayPhone}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Close"
          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex flex-wrap gap-2.5">
        <a
          href={waAppUrl}
          onClick={() => onBeforeExternalLaunch?.()}
          className="min-h-[42px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
        >
          <Smartphone className="w-4 h-4" />
          <span>{isBn ? 'WhatsApp অ্যাপ খুলুন' : 'Open WhatsApp App'}</span>
        </a>
        <a
          href={waWebUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => onBeforeExternalLaunch?.()}
          className="min-h-[42px] px-4 py-2 rounded-xl border border-emerald-600/40 bg-white dark:bg-[#11182B] text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-[#17203A] text-sm font-semibold inline-flex items-center gap-2 transition-colors"
        >
          <ExternalLink className="w-4 h-4" />
          <span>{isBn ? 'WhatsApp Web-এ যান' : 'Open WhatsApp Web'}</span>
        </a>
      </div>

      <p className="text-[11px] text-slate-600 dark:text-slate-400">
        {isBn
          ? 'অটোমেটিক ওপেন না হলে ব্রাউজার থেকে এই সাইটের পপ-আপ (Pop-ups) পারমিশন Allow করুন অথবা উপরের বাটনে ট্যাপ করুন।'
          : 'If automatic launch is blocked by the browser, allow pop-ups for this site or tap the button above.'}
      </p>
    </div>
  );
}
