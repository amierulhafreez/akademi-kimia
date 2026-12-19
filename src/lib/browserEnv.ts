export interface InAppBrowserInfo {
  isInApp: boolean;
  appName: string;
  isAndroid: boolean;
  isIOS: boolean;
  chromeIntentUrl: string | null;
}

export function detectInAppBrowser(): InAppBrowserInfo {
  if (typeof navigator === 'undefined' || typeof window === 'undefined') {
    return {
      isInApp: false,
      appName: '',
      isAndroid: false,
      isIOS: false,
      chromeIntentUrl: null,
    };
  }

  const ua = navigator.userAgent || '';
  const isAndroid = /Android/i.test(ua);
  const isIOS = /iPhone|iPad|iPod/i.test(ua);

  let appName = '';
  if (/WhatsApp/i.test(ua)) appName = 'WhatsApp';
  else if (/Telegram/i.test(ua)) appName = 'Telegram';
  else if (/Barcelona|Threads/i.test(ua)) appName = 'Threads';
  else if (/Instagram/i.test(ua)) appName = 'Instagram';
  else if (/FBAN|FBAV|FB_IAB/i.test(ua)) appName = 'Facebook';
  else if (/BytedanceWebview|musical_ly|TikTok/i.test(ua)) appName = 'TikTok';
  else if (/\bLine\//i.test(ua)) appName = 'LINE';
  else if (/; wv\)/i.test(ua)) appName = 'Pelayar Dalam Aplikasi';
  else if (
    isIOS &&
    /AppleWebKit/i.test(ua) &&
    !/Safari\//i.test(ua) &&
    !/CriOS|FxiOS|EdgiOS/i.test(ua)
  ) {
    appName = 'Pelayar Dalam Aplikasi';
  }

  const isInApp = Boolean(appName);
  const chromeIntentUrl =
    isInApp && isAndroid
      ? `intent://${window.location.host}${window.location.pathname}${window.location.search}#Intent;scheme=https;package=com.android.chrome;end`
      : null;

  return {
    isInApp,
    appName,
    isAndroid,
    isIOS,
    chromeIntentUrl,
  };
}
