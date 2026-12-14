import { useState, type ReactNode } from 'react';
import { Check, Copy, ExternalLink, Globe } from 'lucide-react';
import type { GroundingSource, LanguageCode } from '../types';

interface RichMessageContentProps {
  content: string;
  sources?: GroundingSource[];
  language?: LanguageCode;
  isUser?: boolean;
}

function renderInlineNodes(text: string, isUser?: boolean): ReactNode[] {
  const nodes: ReactNode[] = [];
  const tokenRegex =
    /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^)]+\)|https?:\/\/[^\s)]+)/g;

  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];

    if (token.startsWith('**') && token.endsWith('**') && token.length > 4) {
      nodes.push(
        <strong key={`b-${keyIdx++}`} className="font-semibold">
          {token.slice(2, -2)}
        </strong>,
      );
    } else if (token.startsWith('`') && token.endsWith('`') && token.length > 2) {
      nodes.push(
        <code
          key={`c-${keyIdx++}`}
          className={`px-1.5 py-0.5 rounded text-[12px] font-mono ${
            isUser
              ? 'bg-white/20 text-white'
              : 'bg-slate-200/80 dark:bg-[#0D1324] text-slate-800 dark:text-blue-300'
          }`}
        >
          {token.slice(1, -1)}
        </code>,
      );
    } else if (token.startsWith('[')) {
      const linkMatch = token.match(/^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/);
      if (linkMatch) {
        nodes.push(
          <a
            key={`a-${keyIdx++}`}
            href={linkMatch[2]}
            target="_blank"
            rel="noopener noreferrer"
            className={`underline underline-offset-2 ${
              isUser ? 'text-white' : 'text-blue-600 dark:text-blue-400'
            }`}
          >
            {linkMatch[1]}
          </a>,
        );
      } else {
        nodes.push(token);
      }
    } else if (token.startsWith('http://') || token.startsWith('https://')) {
      nodes.push(
        <a
          key={`u-${keyIdx++}`}
          href={token}
          target="_blank"
          rel="noopener noreferrer"
          className={`underline underline-offset-2 break-all ${
            isUser ? 'text-white' : 'text-blue-600 dark:text-blue-400'
          }`}
        >
          {token}
        </a>,
      );
    } else {
      nodes.push(token);
    }

    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

function CodeBlock({
  code,
  lang,
  language,
}: {
  code: string;
  lang: string;
  language: LanguageCode;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    void navigator.clipboard?.writeText(code).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    });
  };

  return (
    <div className="my-2.5 rounded-xl overflow-hidden border border-slate-300 dark:border-[#243256] bg-slate-900 text-slate-100">
      <div className="px-3 py-1.5 bg-slate-800/90 border-b border-slate-700/80 flex items-center justify-between text-[11px] text-slate-300">
        <span className="font-mono uppercase tracking-wider">{lang || 'code'}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-700/70 hover:bg-slate-600 text-slate-100 transition-colors"
        >
          {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
          <span>{copied ? (language === 'bn' ? 'কপি হয়েছে' : 'Copied') : language === 'bn' ? 'কপি' : 'Copy'}</span>
        </button>
      </div>
      <pre className="p-3 overflow-x-auto text-xs leading-relaxed font-mono">
        <code>{code}</code>
      </pre>
    </div>
  );
}

function renderTextSegment(text: string, isUser?: boolean): ReactNode {
  const lines = text.split('\n');
  const elements: ReactNode[] = [];
  let listItems: { ordered: boolean; content: string }[] = [];

  const flushList = (keyBase: number) => {
    if (listItems.length === 0) return;
    const isOrdered = listItems[0].ordered;
    const ListTag = isOrdered ? 'ol' : 'ul';
    elements.push(
      <ListTag
        key={`list-${keyBase}`}
        className={`my-1.5 pl-5 space-y-1 ${isOrdered ? 'list-decimal' : 'list-disc'}`}
      >
        {listItems.map((item, idx) => (
          <li key={idx} className="leading-relaxed">
            {renderInlineNodes(item.content, isUser)}
          </li>
        ))}
      </ListTag>,
    );
    listItems = [];
  };

  lines.forEach((line, idx) => {
    const trimmed = line.trim();

    const bulletMatch = line.match(/^\s*[-*]\s+(.+)$/);
    const orderedMatch = line.match(/^\s*\d+\.\s+(.+)$/);

    if (bulletMatch) {
      if (listItems.length > 0 && listItems[0].ordered) flushList(idx);
      listItems.push({ ordered: false, content: bulletMatch[1] });
      return;
    }

    if (orderedMatch) {
      if (listItems.length > 0 && !listItems[0].ordered) flushList(idx);
      listItems.push({ ordered: true, content: orderedMatch[1] });
      return;
    }

    flushList(idx);

    if (!trimmed) {
      elements.push(<div key={`sp-${idx}`} className="h-1.5" />);
      return;
    }

    const headingMatch = line.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      elements.push(
        <p
          key={`h-${idx}`}
          className={`font-bold mt-2 mb-1 ${
            level === 1 ? 'text-base' : level === 2 ? 'text-sm' : 'text-sm'
          }`}
        >
          {renderInlineNodes(headingMatch[2], isUser)}
        </p>,
      );
      return;
    }

    if (trimmed.startsWith('> ')) {
      elements.push(
        <blockquote
          key={`bq-${idx}`}
          className="border-l-2 border-blue-500 pl-3 my-1 text-slate-600 dark:text-slate-300 italic"
        >
          {renderInlineNodes(trimmed.slice(2), isUser)}
        </blockquote>,
      );
      return;
    }

    elements.push(
      <p key={`p-${idx}`} className="leading-relaxed break-words">
        {renderInlineNodes(line, isUser)}
      </p>,
    );
  });

  flushList(lines.length + 1);
  return elements;
}

export function RichMessageContent({
  content,
  sources = [],
  language = 'bn',
  isUser = false,
}: RichMessageContentProps) {
  const parts: Array<{ type: 'text' | 'code'; content: string; lang?: string }> = [];
  const fenceRegex = /```([a-zA-Z0-9_+-]*)\n?([\s\S]*?)```/g;

  let lastIdx = 0;
  let match: RegExpExecArray | null;
  while ((match = fenceRegex.exec(content)) !== null) {
    if (match.index > lastIdx) {
      parts.push({ type: 'text', content: content.slice(lastIdx, match.index) });
    }
    parts.push({
      type: 'code',
      lang: match[1] || 'code',
      content: match[2].replace(/\n$/, ''),
    });
    lastIdx = fenceRegex.lastIndex;
  }

  if (lastIdx < content.length) {
    parts.push({ type: 'text', content: content.slice(lastIdx) });
  }

  return (
    <div className="space-y-1 text-sm">
      {parts.map((part, idx) =>
        part.type === 'code' ? (
          <CodeBlock key={idx} code={part.content} lang={part.lang || 'code'} language={language} />
        ) : (
          <div key={idx}>{renderTextSegment(part.content, isUser)}</div>
        ),
      )}

      {sources.length > 0 && (
        <div className="pt-2.5 mt-2 border-t border-slate-200/80 dark:border-[#243256] space-y-1.5">
          <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <Globe className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            <span>{language === 'bn' ? 'ওয়েব সূত্রসমূহ' : 'Web Sources'}</span>
          </p>
          <div className="flex flex-wrap gap-1.5">
            {sources.slice(0, 6).map((src, idx) => (
              <a
                key={`${src.uri}-${idx}`}
                href={src.uri}
                target="_blank"
                rel="noopener noreferrer"
                className="max-w-[240px] px-2.5 py-1 rounded-lg border border-slate-200 dark:border-[#243256] bg-white dark:bg-[#0D1324] text-[11px] text-blue-600 dark:text-blue-300 hover:border-blue-400 inline-flex items-center gap-1.5 truncate"
              >
                <ExternalLink className="w-3 h-3 shrink-0" />
                <span className="truncate">{src.title}</span>
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
