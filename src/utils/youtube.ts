export interface YTPlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  stopVideo: () => void;
  unMute: () => void;
  isMuted?: () => boolean;
  setVolume: (volume: number) => void;
  getPlayerState?: () => number;
  destroy?: () => void;
}

interface YTGlobal {
  Player: new (
    elementId: string | HTMLElement,
    options: {
      events?: {
        onReady?: (event: { target: YTPlayerInstance }) => void;
        onStateChange?: (event: { target: YTPlayerInstance; data: number }) => void;
        onError?: (event: { data: number }) => void;
      };
    },
  ) => YTPlayerInstance;
  PlayerState: {
    UNSTARTED: number;
    ENDED: number;
    PLAYING: number;
    PAUSED: number;
    BUFFERING: number;
    CUED: number;
  };
}

declare global {
  interface Window {
    YT?: YTGlobal;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let ytApiPromise: Promise<YTGlobal | null> | null = null;

export function ensureYouTubeIframeApi(): Promise<YTGlobal | null> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve(null);
  }
  if (window.YT && typeof window.YT.Player === 'function') {
    return Promise.resolve(window.YT);
  }
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise<YTGlobal | null>((resolve) => {
    const previousReady = window.onYouTubeIframeAPIReady;
    const timeoutId = window.setTimeout(() => {
      resolve(window.YT && typeof window.YT.Player === 'function' ? window.YT : null);
    }, 5000);

    window.onYouTubeIframeAPIReady = () => {
      window.clearTimeout(timeoutId);
      if (typeof previousReady === 'function') {
        try {
          previousReady();
        } catch {
          // ignore
        }
      }
      resolve(window.YT ?? null);
    };

    if (!document.querySelector('script[data-yt-iframe-api="true"]')) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.dataset.ytIframeApi = 'true';
      script.onerror = () => {
        window.clearTimeout(timeoutId);
        resolve(null);
      };
      document.head.appendChild(script);
    }
  });

  return ytApiPromise;
}

export interface YouTubeUrls {
  webUrl: string;
  appUrl: string;
  intentUrl?: string;
  query: string;
  videoId?: string;
  videoTitle?: string;
  fallbackVideoIds?: string[];
}

export function isAndroidBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /android/i.test(navigator.userAgent || '');
}

function buildAndroidIntentUrl(targetPathAndQuery: string, fallbackWebUrl: string): string {
  return `intent://www.youtube.com/${targetPathAndQuery}#Intent;scheme=https;package=com.google.android.youtube;S.browser_fallback_url=${encodeURIComponent(fallbackWebUrl)};end`;
}

export function buildYouTubeUrls(
  rawQuery?: string,
  resolved?: { videoId?: string | null; title?: string; fallbackVideoIds?: string[] },
): YouTubeUrls {
  const query = (rawQuery || '').trim();
  const validId =
    resolved?.videoId && /^[a-zA-Z0-9_-]{11}$/.test(resolved.videoId)
      ? resolved.videoId
      : undefined;
  const fallbackVideoIds = Array.isArray(resolved?.fallbackVideoIds)
    ? resolved!.fallbackVideoIds.filter((id) => /^[a-zA-Z0-9_-]{11}$/.test(id) && id !== validId)
    : [];

  if (validId) {
    const webUrl = `https://www.youtube.com/watch?v=${validId}`;
    return {
      webUrl,
      appUrl: `vnd.youtube://watch?v=${validId}`,
      intentUrl: buildAndroidIntentUrl(`watch?v=${validId}`, webUrl),
      videoId: validId,
      videoTitle: resolved?.title || query,
      fallbackVideoIds,
      query,
    };
  }

  if (!query) {
    const webUrl = 'https://www.youtube.com';
    return {
      webUrl,
      appUrl: 'vnd.youtube://',
      intentUrl: buildAndroidIntentUrl('', webUrl),
      query: '',
    };
  }
  const encoded = encodeURIComponent(query);
  const webUrl = `https://www.youtube.com/results?search_query=${encoded}`;
  return {
    webUrl,
    appUrl: `vnd.youtube://results?search_query=${encoded}`,
    intentUrl: buildAndroidIntentUrl(`results?search_query=${encoded}`, webUrl),
    query,
  };
}

export async function resolveYouTubeUrls(rawQuery?: string): Promise<YouTubeUrls> {
  const query = (rawQuery || '').trim();
  if (!query) {
    return buildYouTubeUrls('');
  }
  try {
    const res = await fetch(`/api/youtube/resolve?q=${encodeURIComponent(query)}`);
    if (!res.ok) return buildYouTubeUrls(query);
    const data = (await res.json()) as {
      videoId?: string | null;
      title?: string;
      fallbackVideoIds?: string[];
    };
    return buildYouTubeUrls(query, data);
  } catch {
    return buildYouTubeUrls(query);
  }
}
