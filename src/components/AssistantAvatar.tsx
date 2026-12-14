import { useState } from 'react';

interface AssistantAvatarProps {
  size?: 'sm' | 'md' | 'lg';
  alt?: string;
}

export function AssistantAvatar({ size = 'md', alt = 'Personal AI Agent emblem' }: AssistantAvatarProps) {
  const [failed, setFailed] = useState(false);

  const dims =
    size === 'lg'
      ? 'w-16 h-16 rounded-2xl'
      : size === 'sm'
        ? 'w-10 h-10 rounded-xl'
        : 'w-14 h-14 rounded-2xl';

  if (failed) {
    return (
      <div
        className={`${dims} flex items-center justify-center bg-gradient-to-br from-blue-600 to-violet-700 text-white shrink-0 border border-white/20`}
        aria-label={alt}
      >
        <svg viewBox="0 0 32 32" className="w-7 h-7" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="16" cy="16" r="10" className="opacity-80" />
          <circle cx="16" cy="16" r="5" />
          <path d="M16 3v5M16 24v5M3 16h5M24 16h5" />
        </svg>
      </div>
    );
  }

  return (
    <img
      src="/src/assets/images/assistant_avatar_1797184801155.jpg"
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${dims} object-cover shrink-0 border border-white/20 shadow-sm`}
    />
  );
}
