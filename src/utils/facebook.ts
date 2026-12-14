export interface FacebookUrls {
  webUrl: string;
  appUrl: string;
  intentUrl: string;
  query: string;
}

function buildFacebookAndroidIntent(pathAndQuery: string, fallbackWebUrl: string): string {
  return `intent://www.facebook.com/${pathAndQuery}#Intent;scheme=https;package=com.facebook.katana;S.browser_fallback_url=${encodeURIComponent(fallbackWebUrl)};end`;
}

export function buildFacebookUrls(rawQuery?: string): FacebookUrls {
  const query = (rawQuery || '').trim();
  if (!query) {
    const webUrl = 'https://www.facebook.com';
    return {
      webUrl,
      appUrl: 'fb://feed/',
      intentUrl: buildFacebookAndroidIntent('', webUrl),
      query: '',
    };
  }

  const encoded = encodeURIComponent(query);
  const webUrl = `https://www.facebook.com/search/top?q=${encoded}`;
  return {
    webUrl,
    appUrl: `fb://facewebmodal/f?href=${encodeURIComponent(webUrl)}`,
    intentUrl: buildFacebookAndroidIntent(`search/top?q=${encoded}`, webUrl),
    query,
  };
}

export function getPreferredFacebookLaunchUrl(urls: FacebookUrls): string {
  return urls.webUrl;
}
