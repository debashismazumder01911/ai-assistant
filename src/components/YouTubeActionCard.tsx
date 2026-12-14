import { useEffect, useId, useRef, useState } from 'react';
import { ExternalLink, Play, Smartphone, Volume2, X } from 'lucide-react';
import type { LanguageCode, PendingYouTubeAction } from '../types';
import { ensureYouTubeIframeApi, type YTPlayerInstance } from '../utils/youtube';

interface YouTubeActionCardProps {
  language: LanguageCode;
  action: PendingYouTubeAction;
  onDismiss: () => void;
  onBeforeExternalLaunch?: () => void;
}

export function YouTubeActionCard({
  language,
  action,
  onDismiss,
  onBeforeExternalLaunch,
}: YouTubeActionCardProps) {
  const isBn = language === 'bn';
  const rawId = useId();
  const iframeId = `yt-player-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}-${action.id}`;
  const playerRef = useRef<YTPlayerInstance | null>(null);
  const launchedCleanupRef = useRef(false);
  const onBeforeLaunchRef = useRef(onBeforeExternalLaunch);
  onBeforeLaunchRef.current = onBeforeExternalLaunch;

  const candidateIds = [
    ...(action.videoId ? [action.videoId] : []),
    ...(action.fallbackVideoIds || []),
  ].filter((id, idx, arr) => id && arr.indexOf(id) === idx);

  const [candidateIndex, setCandidateIndex] = useState(0);
  const activeVideoId = candidateIds[candidateIndex] || '';

  const [playerState, setPlayerState] = useState<'loading' | 'playing' | 'needsTap' | 'error'>(
    activeVideoId ? 'loading' : 'error',
  );

  useEffect(() => {
    setCandidateIndex(0);
  }, [action.id]);

  useEffect(() => {
    launchedCleanupRef.current = false;
    if (!activeVideoId) {
      setPlayerState('error');
      return;
    }

    let cancelled = false;
    setPlayerState('loading');

    const unmuteAndPlay = (target: YTPlayerInstance) => {
      try {
        target.unMute();
        target.setVolume(100);
        target.playVideo();
      } catch {
        // ignore if player not ready yet
      }
    };

    const fallbackTimer = window.setTimeout(() => {
      if (cancelled) return;
      const p = playerRef.current;
      if (p) {
        unmuteAndPlay(p);
        const rawState = p.getPlayerState?.();
        if (rawState === 1 || rawState === 3) {
          return;
        }
      }
      setPlayerState((prev) => (prev === 'loading' ? 'needsTap' : prev));
    }, 4200);

    void ensureYouTubeIframeApi().then((YT) => {
      if (cancelled || !YT || !document.getElementById(iframeId)) return;
      try {
        const player = new YT.Player(iframeId, {
          events: {
            onReady: (event) => {
              if (cancelled) return;
              unmuteAndPlay(event.target);
            },
            onStateChange: (event) => {
              if (cancelled) return;
              if (event.data === YT.PlayerState.PLAYING) {
                if (typeof event.target.isMuted === 'function' && event.target.isMuted()) {
                  unmuteAndPlay(event.target);
                }
                setPlayerState('playing');
                if (!launchedCleanupRef.current) {
                  launchedCleanupRef.current = true;
                  onBeforeLaunchRef.current?.();
                }
              } else if (event.data === YT.PlayerState.BUFFERING) {
                if (typeof event.target.isMuted === 'function' && event.target.isMuted()) {
                  unmuteAndPlay(event.target);
                }
              } else if (event.data === YT.PlayerState.CUED) {
                unmuteAndPlay(event.target);
              }
            },
            onError: () => {
              if (cancelled) return;
              if (candidateIndex + 1 < candidateIds.length) {
                setCandidateIndex((prev) => prev + 1);
              } else {
                setPlayerState('error');
              }
            },
          },
        });
        playerRef.current = player;
      } catch {
        if (!cancelled) setPlayerState('error');
      }
    });

    return () => {
      cancelled = true;
      window.clearTimeout(fallbackTimer);
      try {
        playerRef.current?.stopVideo();
        playerRef.current?.destroy?.();
      } catch {
        // ignore destroy errors
      }
      playerRef.current = null;
    };
  }, [action.id, activeVideoId, candidateIndex, candidateIds.length, iframeId]);

  const handleTapPlayUnmuted = () => {
    onBeforeExternalLaunch?.();
    const p = playerRef.current;
    if (p) {
      try {
        p.unMute();
        p.setVolume(100);
        p.playVideo();
        setPlayerState('playing');
      } catch {
        setPlayerState('error');
      }
    }
  };

  const originParam =
    typeof window !== 'undefined' && window.location?.origin
      ? `&origin=${encodeURIComponent(window.location.origin)}`
      : '';

  const embedSrc = activeVideoId
    ? `https://www.youtube.com/embed/${activeVideoId}?autoplay=1&mute=0&playsinline=1&enablejsapi=1&rel=0&modestbranding=1${originParam}`
    : '';

  return (
    <div className="rounded-2xl border border-rose-300 dark:border-rose-900/60 bg-rose-50/75 dark:bg-rose-950/30 p-4 space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-10 h-10 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0">
            <Play className="w-5 h-5 fill-current" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-bold text-slate-900 dark:text-slate-50 truncate">
              YouTube
            </p>
            <p className="text-xs text-rose-700 dark:text-rose-300 truncate">
              {action.videoTitle
                ? action.videoTitle
                : action.query
                  ? isBn
                    ? `সার্চ / প্লে: ${action.query}`
                    : `Search / Play: ${action.query}`
                  : isBn
                    ? 'YouTube হোমপেজ খোলার জন্য প্রস্তুত'
                    : 'Ready to open YouTube'}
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

      {activeVideoId && playerState !== 'error' && (
        <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-black">
          <iframe
            id={iframeId}
            key={`${action.id}-${activeVideoId}`}
            src={embedSrc}
            title={action.videoTitle || action.query || 'YouTube Player'}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            className="w-full h-full border-0"
          />
          {playerState === 'needsTap' && (
            <button
              type="button"
              onClick={handleTapPlayUnmuted}
              className="absolute inset-0 bg-black/55 hover:bg-black/45 text-white flex flex-col items-center justify-center gap-2 transition-colors"
            >
              <span className="w-14 h-14 rounded-full bg-rose-600 flex items-center justify-center shadow-lg">
                <Volume2 className="w-6 h-6" />
              </span>
              <span className="text-sm font-semibold">
                {isBn ? 'সরাসরি সাউন্ডসহ চালান' : 'Play with Sound'}
              </span>
            </button>
          )}
        </div>
      )}

      <div className="flex flex-wrap gap-2.5">
        <a
          href={action.appUrl}
          onClick={() => onBeforeExternalLaunch?.()}
          className="min-h-[42px] px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
        >
          <Smartphone className="w-4 h-4" />
          <span>{isBn ? 'YouTube অ্যাপে খুলুন' : 'Open YouTube App'}</span>
        </a>
        <a
          href={action.webUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => onBeforeExternalLaunch?.()}
          className="min-h-[42px] px-4 py-2 rounded-xl border border-rose-600/40 bg-white dark:bg-[#11182B] text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-[#17203A] text-sm font-semibold inline-flex items-center gap-2 transition-colors"
        >
          <ExternalLink className="w-4 h-4" />
          <span>{isBn ? 'নতুন ট্যাবে খুলুন' : 'Open in Tab'}</span>
        </a>
      </div>
    </div>
  );
}
