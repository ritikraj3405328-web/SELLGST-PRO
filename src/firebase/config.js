import { initializeApp, getApps } from 'firebase/app';
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  addDoc,
  collection,
  getDocs,
  query,
  orderBy,
  limit,
  serverTimestamp,
} from 'firebase/firestore';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.projectId &&
    firebaseConfig.appId &&
    !firebaseConfig.apiKey.includes('YOUR_')
);

let app = null;
let db = null;

if (isFirebaseConfigured) {
  app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
  db = getFirestore(app);
}

export { app, db };

const LOCAL_SELLERS_KEY = 'sellgst_pro_sellers_v1';
const LOCAL_PRICING_KEY = 'sellgst_pro_pricing_v1';
const LOCAL_TRAFFIC_KEY = 'sellgst_pro_dpdp_traffic_v1';
const LOCAL_EMAIL_OUTBOX_KEY = 'sellgst_pro_email_outbox_v1';

export const DEFAULT_PRICING_PLANS = [
  {
    id: 'free',
    name: 'Starter Free',
    badge: '30-Day Free Trial',
    price: 0,
    durationDays: 30,
    periodLabel: '/ 30 days',
    description: 'Explore 32 free browser-RAM seller tools & sample reconciliation.',
    popular: false,
    ctaText: 'Start Free (30 Days)',
    features: [
      'All 32 Free Shipping Label, PDF & QR Tools',
      '4-Step GSTR-1 Simulation & Rule Scanner',
      'Sample 8-Marketplace Reconciliation Report',
      '100% Browser RAM Privacy (Zero Server Upload)',
    ],
  },
  {
    id: 'growth',
    name: 'Growth Seller',
    badge: 'Best for Single Portal',
    price: 199,
    durationDays: 30,
    periodLabel: '/ 30 days',
    description: 'Reconcile up to 2,500 orders/month with GSTR-1 JSON & Excel exports.',
    popular: false,
    ctaText: 'Activate Growth (₹199)',
    features: [
      'Up to 2,500 Orders / 30-Day Cycle',
      'Portal-Ready GSTR-1 JSON + Negative B2CS Guard',
      '2-Tab Colored Executive Excel (.XLSX) Export',
      'Auto-Lock at Day 30 (Zero Auto-Debit)',
    ],
  },
  {
    id: 'scale',
    name: 'Scale Pro',
    badge: 'Most Popular',
    price: 499,
    durationDays: 30,
    periodLabel: '/ 30 days',
    description: 'Multi-marketplace reconciliation for Amazon, Flipkart, Meesho & Myntra.',
    popular: true,
    ctaText: 'Activate Scale Pro (₹499)',
    features: [
      'Up to 15,000 Orders across All 8 Marketplaces',
      'SKU-Level True Profit, COGS & Return Drain Audit',
      'Unlimited GSTR-1 JSON & CA Working Excel Sheets',
      'Priority WhatsApp Support + 30-Day Auto-Lock',
    ],
  },
  {
    id: 'brand_max',
    name: 'Brand Max',
    badge: 'High-Volume D2C',
    price: 999,
    durationDays: 30,
    periodLabel: '/ 30 days',
    description: 'Unlimited order reconciliation for high-volume brands & multi-GSTIN sellers.',
    popular: false,
    ctaText: 'Activate Brand Max (₹999)',
    features: [
      'Unlimited Orders & Multi-Month ZIP Merging',
      'Full 8-Marketplace Combined Executive Dashboard',
      'Dedicated Fee Overcharge & Weight Slab Alerts',
      'Auto-Lock at Day 30 (Zero Auto-Debit)',
    ],
  },
];

export function evaluatePlanLockStatus(sellerProfile) {
  if (!sellerProfile) {
    return { isLocked: true, daysLeft: 0, expiredAtMs: 0 };
  }

  const now = Date.now();
  const expiryMs = Number(sellerProfile.planExpiryMs) || 0;
  const manuallyLocked = Boolean(sellerProfile.planLocked);

  if (manuallyLocked || (expiryMs > 0 && now >= expiryMs)) {
    return {
      isLocked: true,
      daysLeft: 0,
      expiredAtMs: expiryMs,
    };
  }

  const remainingMs = Math.max(0, expiryMs - now);
  const daysLeft = Math.max(1, Math.ceil(remainingMs / (24 * 60 * 60 * 1000)));
  return {
    isLocked: false,
    daysLeft,
    expiredAtMs: expiryMs,
  };
}

export async function upsertSellerProfile(userId, patchData) {
  const cleanId = String(userId || '').trim();
  if (!cleanId) throw new Error('Invalid seller userId');

  const localMap = JSON.parse(localStorage.getItem(LOCAL_SELLERS_KEY) || '{}');
  const existingLocal = localMap[cleanId] || {};

  const merged = {
    ...existingLocal,
    ...patchData,
    userId: cleanId,
    updatedAtMs: Date.now(),
  };

  localMap[cleanId] = merged;
  localStorage.setItem(LOCAL_SELLERS_KEY, JSON.stringify(localMap));

  if (isFirebaseConfigured && db) {
    try {
      await setDoc(
        doc(db, 'sellers', cleanId),
        {
          ...merged,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    } catch (err) {
      console.warn('Firestore sellers sync warning:', err?.message);
    }
  }

  return merged;
}

export async function getSellerProfile(userId) {
  const cleanId = String(userId || '').trim();
  if (!cleanId) return null;

  const localMap = JSON.parse(localStorage.getItem(LOCAL_SELLERS_KEY) || '{}');

  if (isFirebaseConfigured && db) {
    try {
      const snap = await getDoc(doc(db, 'sellers', cleanId));
      if (snap.exists()) {
        const data = snap.data();
        localMap[cleanId] = data;
        localStorage.setItem(LOCAL_SELLERS_KEY, JSON.stringify(localMap));
        return data;
      }
    } catch {
      // Fallback to local cache
    }
  }

  return localMap[cleanId] || null;
}

export async function fetchLivePricing() {
  if (isFirebaseConfigured && db) {
    try {
      const snap = await getDoc(doc(db, 'pricing_config', 'active_plans'));
      if (snap.exists() && Array.isArray(snap.data().plans)) {
        const plans = snap.data().plans;
        localStorage.setItem(LOCAL_PRICING_KEY, JSON.stringify(plans));
        return plans;
      }
    } catch {
      // Fallback to local/default
    }
  }

  try {
    const cached = JSON.parse(localStorage.getItem(LOCAL_PRICING_KEY) || 'null');
    if (Array.isArray(cached) && cached.length > 0) return cached;
  } catch {
    // ignore
  }

  return DEFAULT_PRICING_PLANS;
}

export async function saveLivePricing(plans) {
  localStorage.setItem(LOCAL_PRICING_KEY, JSON.stringify(plans));

  if (isFirebaseConfigured && db) {
    try {
      await setDoc(
        doc(db, 'pricing_config', 'active_plans'),
        {
          plans,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    } catch (err) {
      console.warn('Firestore pricing write warning:', err?.message);
    }
  }

  return plans;
}

export async function logConsentedTraffic(trafficData = {}) {
  const allowedSources = ['Facebook', 'WhatsApp', 'Instagram', 'Others'];
  const normalizedSource = allowedSources.includes(trafficData.source)
    ? trafficData.source
    : 'Others';

  const entry = {
    source: normalizedSource,
    isBot: Boolean(trafficData.isBot),
    isVpn: Boolean(trafficData.isVpn),
    deviceType: String(trafficData.deviceType || 'Mobile'),
    timezone: String(trafficData.timezone || 'Asia/Calcutta'),
    landingPath: String(trafficData.landingPath || '/'),
    timestampMs: Math.floor(Number(trafficData.timestampMs) || Date.now()),
  };

  try {
    const existing = JSON.parse(localStorage.getItem(LOCAL_TRAFFIC_KEY) || '[]');
    const updated = [entry, ...existing].slice(0, 200);
    localStorage.setItem(LOCAL_TRAFFIC_KEY, JSON.stringify(updated));
  } catch {
    // ignore storage errors
  }

  if (isFirebaseConfigured && db) {
    try {
      await addDoc(collection(db, 'dpdp_traffic'), {
        ...entry,
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      console.warn('Firestore dpdp_traffic log warning:', err?.message);
    }
  }

  return entry;
}

export async function fetchAllSellersForAdmin() {
  const localMap = JSON.parse(localStorage.getItem(LOCAL_SELLERS_KEY) || '{}');
  const list = Object.values(localMap);

  if (isFirebaseConfigured && db) {
    try {
      const snap = await getDocs(collection(db, 'sellers'));
      snap.forEach((docSnap) => {
        const data = docSnap.data();
        if (data?.userId) {
          localMap[data.userId] = data;
        }
      });
      localStorage.setItem(LOCAL_SELLERS_KEY, JSON.stringify(localMap));
      return Object.values(localMap).sort(
        (a, b) => (Number(b.updatedAtMs) || 0) - (Number(a.updatedAtMs) || 0)
      );
    } catch {
      // Return local admin registry cleanly
    }
  }

  return list.sort((a, b) => (Number(b.updatedAtMs) || 0) - (Number(a.updatedAtMs) || 0));
}

export async function fetchTrafficLogsForAdmin() {
  let localLogs = [];
  try {
    localLogs = JSON.parse(localStorage.getItem(LOCAL_TRAFFIC_KEY) || '[]');
  } catch {
    localLogs = [];
  }

  if (isFirebaseConfigured && db) {
    try {
      const q = query(collection(db, 'dpdp_traffic'), orderBy('timestampMs', 'desc'), limit(150));
      const snap = await getDocs(q);
      const remoteLogs = [];
      snap.forEach((d) => remoteLogs.push(d.data()));
      if (remoteLogs.length > 0) return remoteLogs;
    } catch {
      // Fallback to local logs
    }
  }

  return localLogs.sort((a, b) => (Number(b.timestampMs) || 0) - (Number(a.timestampMs) || 0));
}

/**
 * Dispatch Real Colorful HTML Email via Google Apps Script Web App (`VITE_EMAIL_WEBHOOK_URL`)
 * Uses `text/plain;charset=utf-8` so Google Apps Script `doPost(e)` executes without CORS preflight blocks.
 */
export async function dispatchColorfulEmail({ to, subject, type, htmlBody, meta = {} }) {
  const sentAtMs = Math.floor(Date.now());
  const record = {
    id: `mail_${sentAtMs}_${Math.random().toString(36).slice(2, 6)}`,
    to: String(to || '').trim(),
    subject: String(subject || '').trim(),
    type: String(type || 'OTP_VERIFICATION'),
    htmlBody: String(htmlBody || ''),
    meta,
    sentAtMs,
    delivered: false,
  };

  // 1. Save to Local Outbox for Admin Outbox Preview
  try {
    const existing = JSON.parse(localStorage.getItem(LOCAL_EMAIL_OUTBOX_KEY) || '[]');
    const updated = [record, ...existing].slice(0, 60);
    localStorage.setItem(LOCAL_EMAIL_OUTBOX_KEY, JSON.stringify(updated));
  } catch {
    // ignore storage quota errors
  }

  // 2. Write Audit Log to Firestore `email_outbox`
  if (isFirebaseConfigured && db) {
    try {
      await addDoc(collection(db, 'email_outbox'), {
        to: record.to,
        subject: record.subject,
        type: record.type,
        sentAtMs: record.sentAtMs,
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      console.warn('Firestore email_outbox log skipped:', err?.message);
    }
  }

  // 3. Deliver Real Email via Google Apps Script Gmail Relay
  const webhookUrl = (import.meta.env.VITE_EMAIL_WEBHOOK_URL || '').trim();
  if (webhookUrl) {
    try {
      await fetch(webhookUrl, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          to: record.to,
          subject: record.subject,
          type: record.type,
          htmlBody: record.htmlBody,
        }),
      });
      record.delivered = true;
    } catch (err) {
      console.warn('Google Apps Script email delivery error:', err?.message);
    }
  }

  return record;
}

export function getLocalEmailOutbox() {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_EMAIL_OUTBOX_KEY) || '[]');
  } catch {
    return [];
  }
}
