import { logConsentedTraffic } from '../firebase/config';

const DPDP_CONSENT_KEY = 'sellgst_pro_dpdp_consent_v1';
const DPDP_SESSION_LOGGED_KEY = 'sellgst_pro_dpdp_session_logged';

/**
 * Read current DPDP Act consent state
 * Returns: { decided: boolean, accepted: boolean, timestampMs: number | null, version: string }
 */
export function getDpdpConsentStatus() {
  try {
    const raw = localStorage.getItem(DPDP_CONSENT_KEY);
    if (!raw) {
      return { decided: false, accepted: false, timestampMs: null, version: 'DPDP-2023-v1' };
    }
    return JSON.parse(raw);
  } catch {
    return { decided: false, accepted: false, timestampMs: null, version: 'DPDP-2023-v1' };
  }
}

/**
 * Save user's DPDP Act consent choice and immediately log visit if accepted
 */
export async function saveDpdpConsent(accepted) {
  const record = {
    decided: true,
    accepted: Boolean(accepted),
    timestampMs: Date.now(),
    version: 'DPDP-2023-v1',
  };
  localStorage.setItem(DPDP_CONSENT_KEY, JSON.stringify(record));

  if (accepted) {
    await trackVisitorWithConsent(true);
  }
  return record;
}

/**
 * Detect primary acquisition bucket allowed by Firestore rules:
 * Facebook | WhatsApp | Instagram | Others
 */
export function detectTrafficSource() {
  if (typeof window === 'undefined') return 'Others';

  const params = new URLSearchParams(window.location.search);
  const utmSource = (params.get('utm_source') || params.get('source') || params.get('ref') || '').toLowerCase();
  const hasFbClid = params.has('fbclid');
  const hasIgShid = params.has('igshid');
  const referrer = (document.referrer || '').toLowerCase();

  // 1. WhatsApp Detection
  if (
    utmSource.includes('whatsapp') ||
    utmSource === 'wa' ||
    referrer.includes('whatsapp.com') ||
    referrer.includes('wa.me')
  ) {
    return 'WhatsApp';
  }

  // 2. Instagram Detection
  if (
    hasIgShid ||
    utmSource.includes('instagram') ||
    utmSource === 'ig' ||
    referrer.includes('instagram.com') ||
    referrer.includes('l.instagram.com')
  ) {
    return 'Instagram';
  }

  // 3. Facebook Detection
  if (
    hasFbClid ||
    utmSource.includes('facebook') ||
    utmSource === 'fb' ||
    referrer.includes('facebook.com') ||
    referrer.includes('fb.com') ||
    referrer.includes('m.facebook.com') ||
    referrer.includes('l.facebook.com')
  ) {
    return 'Facebook';
  }

  // 4. Direct / Search / Others
  return 'Others';
}

/**
 * Detect granular channel label for Admin Analytics:
 * Instagram | WhatsApp | Facebook | Google Search | Direct | Other Referral
 */
export function detectChannelDetail() {
  if (typeof window === 'undefined') return 'Direct';

  const bucket = detectTrafficSource();
  if (bucket !== 'Others') return bucket;

  const params = new URLSearchParams(window.location.search);
  const utmSource = (params.get('utm_source') || params.get('source') || '').toLowerCase();
  const referrer = (document.referrer || '').toLowerCase();

  if (
    utmSource.includes('google') ||
    utmSource.includes('bing') ||
    utmSource.includes('search') ||
    referrer.includes('google.') ||
    referrer.includes('bing.com') ||
    referrer.includes('duckduckgo.com') ||
    referrer.includes('yahoo.com')
  ) {
    return 'Google Search';
  }

  if (referrer && !referrer.includes('sellgst-pro.pages.dev') && !referrer.includes(window.location.hostname)) {
    return 'Other Referral';
  }

  return 'Direct';
}

/**
 * Heuristic Bot & VPN / Proxy Filter (Client-Side Privacy-Safe Signals)
 */
export function detectBotAndVpn() {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return { isBot: false, isVpn: false, riskReasons: [], timezone: 'Unknown', deviceType: 'Desktop' };
  }

  const ua = navigator.userAgent || '';
  const uaLower = ua.toLowerCase();
  const riskReasons = [];

  // --- A. Bot Detection ---
  const botSignatures = [
    'bot',
    'crawl',
    'spider',
    'slurp',
    'headlesschrome',
    'phantomjs',
    'puppeteer',
    'playwright',
    'selenium',
    'curl/',
    'wget/',
    'python-requests',
    'scrapy',
    'lighthouse',
  ];

  const matchedBotSig = botSignatures.some((sig) => uaLower.includes(sig));
  const isWebdriver = Boolean(navigator.webdriver);
  const zeroScreen = window.screen?.width === 0 || window.screen?.height === 0;
  const noLanguages = !navigator.languages || navigator.languages.length === 0;

  let isBot = false;
  if (matchedBotSig || isWebdriver || zeroScreen || noLanguages) {
    isBot = true;
    riskReasons.push('Automated Crawler / Headless Browser Signature');
  }

  // --- B. VPN / Foreign Proxy Detection (for Indian eCommerce Context) ---
  let timezone = 'Unknown';
  try {
    timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Unknown';
  } catch {
    timezone = 'Unknown';
  }

  const tzOffsetMinutes = new Date().getTimezoneOffset(); // IST is -330
  const isIndianTimezone =
    timezone === 'Asia/Kolkata' || timezone === 'Asia/Calcutta' || tzOffsetMinutes === -330;

  const langList = (navigator.languages || [navigator.language || '']).join(',').toLowerCase();
  const hasIndianLocale = langList.includes('-in') || langList.includes('hi');

  let isVpn = false;
  if (!isBot && (!isIndianTimezone || (hasIndianLocale && tzOffsetMinutes !== -330))) {
    isVpn = true;
    riskReasons.push(`Non-IST Timezone / Proxy Routing (${timezone})`);
  }

  const isMobile = /android|iphone|ipad|ipod|mobile/i.test(uaLower);
  const deviceType = isMobile ? 'Mobile' : 'Desktop';

  return {
    isBot,
    isVpn,
    riskReasons,
    timezone,
    deviceType,
  };
}

/**
 * Track visitor ONLY if DPDP Act consent has been explicitly accepted
 */
export async function trackVisitorWithConsent(force = false) {
  const consent = getDpdpConsentStatus();
  if (!consent.accepted) {
    return { tracked: false, reason: 'DPDP_CONSENT_REQUIRED' };
  }

  if (!force && sessionStorage.getItem(DPDP_SESSION_LOGGED_KEY) === '1') {
    return { tracked: false, reason: 'ALREADY_LOGGED_IN_SESSION' };
  }

  const source = detectTrafficSource();
  const channelDetail = detectChannelDetail();
  const { isBot, isVpn, riskReasons, timezone, deviceType } = detectBotAndVpn();

  const payload = {
    source, // 'Facebook' | 'WhatsApp' | 'Instagram' | 'Others'
    channelDetail, // 'Instagram' | 'WhatsApp' | 'Facebook' | 'Google Search' | 'Direct' | 'Other Referral'
    isBot,
    isVpn,
    trafficCategory: isBot ? 'Bot' : isVpn ? 'VPN' : 'Verified Human',
    riskReasons,
    timezone,
    deviceType,
    landingPath: window.location.pathname || '/',
    consentVersion: consent.version,
    consentTimestampMs: consent.timestampMs,
  };

  sessionStorage.setItem(DPDP_SESSION_LOGGED_KEY, '1');
  const saved = await logConsentedTraffic(payload);
  return { tracked: true, data: saved };
}
