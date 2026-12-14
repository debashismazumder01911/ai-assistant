import { ExternalLink, Globe, Smartphone, X } from 'lucide-react';
import type { LanguageCode, PendingFacebookAction } from '../types';

interface FacebookActionCardProps {
  language: LanguageCode;
  action: PendingFacebookAction;
  onDismiss: () => void;
  onBeforeExternalLaunch?: () => void;
}

export function FacebookActionCard({
  language,
  action,
  onDismiss,
  onBeforeExternalLaunch,
}: FacebookActionCardProps) {
  const isBn = language === 'bn';

  return (
    <div className="rounded-2xl border border-blue-300 dark:border-blue-900/60 bg-blue-50/75 dark:bg-blue-950/30 p-4 space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
            <Globe className="w-5 h-5" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-bold text-slate-900 dark:text-slate-50 truncate">
              Facebook
            </p>
            <p className="text-xs text-blue-700 dark:text-blue-300 truncate">
              {action.query
                ? isBn
                  ? `সার্চ: ${action.query}`
                  : `Search: ${action.query}`
                : isBn
                  ? 'Facebook খোলার জন্য প্রস্তুত'
                  : 'Ready to open Facebook'}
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
          href={action.webUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => onBeforeExternalLaunch?.()}
          className="min-h-[42px] px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
        >
          <ExternalLink className="w-4 h-4" />
          <span>{isBn ? 'Facebook চালু করুন' : 'Open Facebook'}</span>
        </a>
        <a
          href={action.appUrl}
          onClick={() => onBeforeExternalLaunch?.()}
          className="min-h-[42px] px-4 py-2 rounded-xl border border-blue-600/40 bg-white dark:bg-[#11182B] text-blue-700 dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-[#17203A] text-sm font-semibold inline-flex items-center gap-2 transition-colors"
        >
          <Smartphone className="w-4 h-4" />
          <span>{isBn ? 'Facebook অ্যাপ' : 'Facebook App'}</span>
        </a>
      </div>

      <p className="text-[11px] text-slate-600 dark:text-slate-400">
        {isBn
          ? 'অটোমেটিক ওপেন না হলে "Facebook চালু করুন" অথবা "Facebook অ্যাপ" বাটনে ট্যাপ করুন।'
          : 'If automatic launch is blocked, tap "Open Facebook" or "Facebook App" above.'}
      </p>
    </div>
  );
}
