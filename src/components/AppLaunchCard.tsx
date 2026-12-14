import { ExternalLink, Smartphone, X } from 'lucide-react';
import type { LanguageCode, PendingAppLaunchAction } from '../types';

interface AppLaunchCardProps {
  language: LanguageCode;
  action: PendingAppLaunchAction;
  onDismiss: () => void;
  onBeforeExternalLaunch?: () => void;
}

export function AppLaunchCard({
  language,
  action,
  onDismiss,
  onBeforeExternalLaunch,
}: AppLaunchCardProps) {
  const isBn = language === 'bn';

  return (
    <div className="rounded-2xl border border-emerald-300 dark:border-emerald-900/60 bg-emerald-50/75 dark:bg-emerald-950/30 p-4 space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
            <Smartphone className="w-5 h-5" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-bold text-slate-900 dark:text-slate-50 truncate">
              {action.displayLabel}
            </p>
            <p className="text-xs text-emerald-700 dark:text-emerald-300 truncate">
              {action.query
                ? isBn
                  ? `চালু হচ্ছে: ${action.query}`
                  : `Opening: ${action.query}`
                : isBn
                  ? 'মোবাইল অ্যাপ বা ওয়েব ভার্সন খোলার জন্য প্রস্তুত'
                  : 'Ready to launch mobile app or web'}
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
          href={action.appUrl}
          onClick={() => onBeforeExternalLaunch?.()}
          className="min-h-[42px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
        >
          <Smartphone className="w-4 h-4" />
          <span>{isBn ? `${action.displayLabel} অ্যাপ খুলুন` : `Open ${action.displayLabel} App`}</span>
        </a>
        <a
          href={action.webUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => onBeforeExternalLaunch?.()}
          className="min-h-[42px] px-4 py-2 rounded-xl border border-emerald-600/40 bg-white dark:bg-[#11182B] text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-[#17203A] text-sm font-semibold inline-flex items-center gap-2 transition-colors"
        >
          <ExternalLink className="w-4 h-4" />
          <span>{isBn ? 'ওয়েবে খুলুন' : 'Open in Browser'}</span>
        </a>
      </div>
    </div>
  );
}
