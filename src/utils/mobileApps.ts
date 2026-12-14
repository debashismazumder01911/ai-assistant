import type { PendingAppLaunchAction } from '../types';

interface KnownMobileApp {
  aliases: string[];
  displayLabel: string;
  packageName: string;
  appUrl: (query: string) => string;
  webUrl: (query: string) => string;
  intentHost?: string;
  intentPath?: (query: string) => string;
}

const KNOWN_APPS: KnownMobileApp[] = [
  {
    aliases: ['instagram', 'ইনস্টাগ্রাম', 'insta'],
    displayLabel: 'Instagram',
    packageName: 'com.instagram.android',
    appUrl: (q) => (q ? `instagram://tag?name=${encodeURIComponent(q)}` : 'instagram://app'),
    webUrl: (q) => (q ? `https://www.instagram.com/explore/tags/${encodeURIComponent(q)}/` : 'https://www.instagram.com'),
    intentHost: 'www.instagram.com',
  },
  {
    aliases: ['messenger', 'মেসেঞ্জার', 'fb messenger'],
    displayLabel: 'Messenger',
    packageName: 'com.facebook.orca',
    appUrl: () => 'fb-messenger://',
    webUrl: () => 'https://www.messenger.com',
    intentHost: 'www.messenger.com',
  },
  {
    aliases: ['telegram', 'টেলিগ্রাম'],
    displayLabel: 'Telegram',
    packageName: 'org.telegram.messenger',
    appUrl: (q) => (q ? `tg://resolve?domain=${encodeURIComponent(q)}` : 'tg://'),
    webUrl: () => 'https://web.telegram.org',
    intentHost: 't.me',
  },
  {
    aliases: ['imo', 'ইমো'],
    displayLabel: 'imo',
    packageName: 'com.imo.android.imoim',
    appUrl: () => 'imo://',
    webUrl: () => 'https://imo.im',
  },
  {
    aliases: ['tiktok', 'টিকটক'],
    displayLabel: 'TikTok',
    packageName: 'com.zhiliaoapp.musically',
    appUrl: (q) => (q ? `snssdk1233://search?keyword=${encodeURIComponent(q)}` : 'snssdk1233://feed'),
    webUrl: (q) => (q ? `https://www.tiktok.com/search?q=${encodeURIComponent(q)}` : 'https://www.tiktok.com'),
    intentHost: 'www.tiktok.com',
  },
  {
    aliases: ['spotify', 'স্পটিফাই'],
    displayLabel: 'Spotify',
    packageName: 'com.spotify.music',
    appUrl: (q) => (q ? `spotify:search:${encodeURIComponent(q)}` : 'spotify://'),
    webUrl: (q) => (q ? `https://open.spotify.com/search/${encodeURIComponent(q)}` : 'https://open.spotify.com'),
    intentHost: 'open.spotify.com',
  },
  {
    aliases: ['gmail', 'জিমেইল', 'mail', 'email', 'ইমেইল'],
    displayLabel: 'Gmail',
    packageName: 'com.google.android.gm',
    appUrl: (q) => (q ? `mailto:?subject=${encodeURIComponent(q)}` : 'googlegmail://'),
    webUrl: () => 'https://mail.google.com',
    intentHost: 'mail.google.com',
  },
  {
    aliases: ['maps', 'google maps', 'ম্যাপস', 'গুগল ম্যাপস', 'ম্যাপ'],
    displayLabel: 'Google Maps',
    packageName: 'com.google.android.apps.maps',
    appUrl: (q) => (q ? `geo:0,0?q=${encodeURIComponent(q)}` : 'geo:0,0'),
    webUrl: (q) => (q ? `https://maps.google.com/?q=${encodeURIComponent(q)}` : 'https://maps.google.com'),
    intentHost: 'maps.google.com',
  },
  {
    aliases: ['play store', 'google play', 'প্লে স্টোর', 'প্লেস্টোর'],
    displayLabel: 'Google Play Store',
    packageName: 'com.android.vending',
    appUrl: (q) => (q ? `market://search?q=${encodeURIComponent(q)}` : 'market://home'),
    webUrl: (q) =>
      q
        ? `https://play.google.com/store/search?q=${encodeURIComponent(q)}&c=apps`
        : 'https://play.google.com/store/apps',
    intentHost: 'play.google.com',
  },
  {
    aliases: ['chrome', 'ক্রোম', 'browser', 'ব্রাউজার', 'google'],
    displayLabel: 'Chrome',
    packageName: 'com.android.chrome',
    appUrl: (q) => (q ? `https://www.google.com/search?q=${encodeURIComponent(q)}` : 'https://www.google.com'),
    webUrl: (q) => (q ? `https://www.google.com/search?q=${encodeURIComponent(q)}` : 'https://www.google.com'),
  },
  {
    aliases: ['phone', 'dialer', 'ফোন', 'ডায়ালার', 'কল'],
    displayLabel: 'Phone Dialer',
    packageName: 'com.google.android.dialer',
    appUrl: (q) => `tel:${q.replace(/[^0-9+*#]/g, '')}`,
    webUrl: (q) => `tel:${q.replace(/[^0-9+*#]/g, '')}`,
  },
  {
    aliases: ['sms', 'messages', 'message', 'মেসেজ', 'এসএমএস'],
    displayLabel: 'Messages',
    packageName: 'com.google.android.apps.messaging',
    appUrl: (q) => (q ? `sms:?body=${encodeURIComponent(q)}` : 'sms:'),
    webUrl: (q) => (q ? `sms:?body=${encodeURIComponent(q)}` : 'sms:'),
  },
  {
    aliases: ['bkash', 'বিকাশ'],
    displayLabel: 'bKash',
    packageName: 'com.bKash.customerapp',
    appUrl: () => 'bkash://',
    webUrl: () => 'https://play.google.com/store/apps/details?id=com.bKash.customerapp',
  },
  {
    aliases: ['nagad', 'নগদ'],
    displayLabel: 'Nagad',
    packageName: 'com.konasl.nagad',
    appUrl: () => 'nagad://',
    webUrl: () => 'https://play.google.com/store/apps/details?id=com.konasl.nagad',
  },
  {
    aliases: ['twitter', 'x', 'টুইটার', 'এক্স'],
    displayLabel: 'X (Twitter)',
    packageName: 'com.twitter.android',
    appUrl: (q) => (q ? `twitter://search?query=${encodeURIComponent(q)}` : 'twitter://timeline'),
    webUrl: (q) => (q ? `https://x.com/search?q=${encodeURIComponent(q)}` : 'https://x.com'),
  },
  {
    aliases: ['linkedin', 'লিংকডইন'],
    displayLabel: 'LinkedIn',
    packageName: 'com.linkedin.android',
    appUrl: () => 'linkedin://',
    webUrl: () => 'https://www.linkedin.com',
  },
  {
    aliases: ['zoom', 'জুম'],
    displayLabel: 'Zoom',
    packageName: 'us.zoom.videomeetings',
    appUrl: () => 'zoomus://',
    webUrl: () => 'https://zoom.us',
  },
  {
    aliases: ['meet', 'google meet', 'গুগল মিট'],
    displayLabel: 'Google Meet',
    packageName: 'com.google.android.apps.meetings',
    appUrl: () => 'https://meet.google.com',
    webUrl: () => 'https://meet.google.com',
  },
  {
    aliases: ['drive', 'google drive', 'ড্রাইভ'],
    displayLabel: 'Google Drive',
    packageName: 'com.google.android.apps.docs',
    appUrl: () => 'https://drive.google.com',
    webUrl: () => 'https://drive.google.com',
  },
  {
    aliases: ['netflix', 'নেটফ্লিক্স'],
    displayLabel: 'Netflix',
    packageName: 'com.netflix.mediaclient',
    appUrl: () => 'nflx://',
    webUrl: () => 'https://www.netflix.com',
  },
  {
    aliases: ['calculator', 'ক্যালকুলেটর'],
    displayLabel: 'Calculator',
    packageName: 'com.google.android.calculator',
    appUrl: () => 'market://details?id=com.google.android.calculator',
    webUrl: () => 'https://www.google.com/search?q=calculator',
  },
  {
    aliases: ['clock', 'alarm', 'ঘড়ি', 'অ্যালার্ম'],
    displayLabel: 'Clock',
    packageName: 'com.google.android.deskclock',
    appUrl: () => 'market://details?id=com.google.android.deskclock',
    webUrl: () => 'https://www.google.com/search?q=timer',
  },
  {
    aliases: ['photos', 'gallery', 'গ্যালারি', 'ফটোস'],
    displayLabel: 'Photos',
    packageName: 'com.google.android.apps.photos',
    appUrl: () => 'https://photos.google.com',
    webUrl: () => 'https://photos.google.com',
  },
];

export function buildMobileAppLaunch(appNameRaw: string, queryRaw = ''): PendingAppLaunchAction {
  const cleanApp = appNameRaw.trim();
  const normalized = cleanApp.toLowerCase();
  const query = queryRaw.trim();

  const matched = KNOWN_APPS.find((entry) =>
    entry.aliases.some((alias) => normalized === alias || normalized.includes(alias)),
  );

  if (matched) {
    const webUrl = matched.webUrl(query);
    const appUrl = matched.appUrl(query);
    const intentUrl = matched.packageName
      ? `intent://${matched.intentHost || ''}#Intent;scheme=https;package=${matched.packageName};S.browser_fallback_url=${encodeURIComponent(webUrl)};end`
      : undefined;

    return {
      id: `${Date.now()}`,
      appName: cleanApp || matched.displayLabel,
      displayLabel: matched.displayLabel,
      query,
      appUrl,
      intentUrl,
      webUrl,
    };
  }

  const encodedName = encodeURIComponent(cleanApp || 'android');
  const playWeb = `https://play.google.com/store/search?q=${encodedName}&c=apps`;
  return {
    id: `${Date.now()}`,
    appName: cleanApp || 'App',
    displayLabel: cleanApp || 'Mobile App',
    query,
    appUrl: `market://search?q=${encodedName}`,
    webUrl: playWeb,
  };
}
