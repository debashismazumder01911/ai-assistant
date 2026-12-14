import { useRef, useState, type ChangeEvent } from 'react';
import { FileText, Globe, Paperclip, Sparkles, X, Zap } from 'lucide-react';
import type { AssistantThinkingMode, LanguageCode, PromptAttachment } from '../types';
import { fileToPromptAttachment } from '../utils/attachments';

interface GeminiComposerControlsProps {
  language: LanguageCode;
  attachments: PromptAttachment[];
  thinkingMode: AssistantThinkingMode;
  useSearch: boolean;
  onAddAttachments: (next: PromptAttachment[]) => void;
  onRemoveAttachment: (id: string) => void;
  onChangeThinkingMode: (mode: AssistantThinkingMode) => void;
  onToggleSearch: () => void;
}

export function GeminiComposerControls({
  language,
  attachments,
  thinkingMode,
  useSearch,
  onAddAttachments,
  onRemoveAttachment,
  onChangeThinkingMode,
  onToggleSearch,
}: GeminiComposerControlsProps) {
  const isBn = language === 'bn';
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [attachError, setAttachError] = useState<string | null>(null);

  const handleFilePick = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    setAttachError(null);
    try {
      const converted: PromptAttachment[] = [];
      for (const file of files.slice(0, 6)) {
        converted.push(await fileToPromptAttachment(file));
      }
      onAddAttachments(converted);
    } catch (err) {
      setAttachError(err instanceof Error ? err.message : String(err));
    }
  };

  return (
    <div className="space-y-2">
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/*,application/pdf,audio/*,.txt,.md,.csv,.json,.js,.jsx,.ts,.tsx,.py,.java,.c,.cpp,.html,.css,.sql,.dart"
        onChange={(e) => void handleFilePick(e)}
        className="hidden"
      />

      {attachments.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {attachments.map((att) => (
            <div
              key={att.id}
              className="flex items-center gap-2 pl-2 pr-1.5 py-1 rounded-xl border border-slate-200 dark:border-[#1E2947] bg-slate-50 dark:bg-[#17203A] max-w-[220px]"
            >
              {att.previewUrl ? (
                <img
                  src={att.previewUrl}
                  alt={att.name}
                  className="w-7 h-7 rounded-lg object-cover shrink-0"
                />
              ) : (
                <FileText className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
              )}
              <span className="text-xs text-slate-700 dark:text-slate-200 truncate">
                {att.name}
              </span>
              <button
                type="button"
                onClick={() => onRemoveAttachment(att.id)}
                aria-label="Remove attachment"
                className="p-0.5 rounded text-slate-400 hover:text-rose-500 shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {attachError && <p className="text-xs text-rose-600 dark:text-rose-400">{attachError}</p>}

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="min-h-[34px] px-3 py-1 rounded-xl border border-slate-200 dark:border-[#1E2947] bg-slate-50 dark:bg-[#17203A] hover:border-blue-400 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 transition-colors"
        >
          <Paperclip className="w-3.5 h-3.5" />
          <span>{isBn ? 'ছবি / PDF / ফাইল' : 'Attach File'}</span>
        </button>

        <button
          type="button"
          onClick={onToggleSearch}
          className={`min-h-[34px] px-3 py-1 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
            useSearch
              ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
              : 'border-slate-200 dark:border-[#1E2947] bg-slate-50 dark:bg-[#17203A] text-slate-700 dark:text-slate-200 hover:border-blue-400'
          }`}
        >
          <Globe className="w-3.5 h-3.5" />
          <span>{isBn ? 'ওয়েব সার্চ' : 'Web Search'}</span>
        </button>

        <button
          type="button"
          onClick={() => onChangeThinkingMode(thinkingMode === 'deep' ? 'fast' : 'deep')}
          className={`min-h-[34px] px-3 py-1 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
            thinkingMode === 'deep'
              ? 'border-violet-500 bg-violet-50 dark:bg-violet-950/40 text-violet-700 dark:text-violet-300'
              : 'border-slate-200 dark:border-[#1E2947] bg-slate-50 dark:bg-[#17203A] text-slate-700 dark:text-slate-200 hover:border-violet-400'
          }`}
        >
          {thinkingMode === 'deep' ? (
            <>
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isBn ? 'গভীর চিন্তা' : 'Deep Think'}</span>
            </>
          ) : (
            <>
              <Zap className="w-3.5 h-3.5" />
              <span>{isBn ? 'দ্রুত উত্তর' : 'Fast'}</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
