import { initializeApp, getApps } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import {
  getFirestore,
  initializeFirestore,
  doc,
  getDoc,
  getDocFromServer,
  setDoc,
  addDoc,
  deleteDoc,
  collection,
  getDocs,
  onSnapshot,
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
let auth = null;

if (isFirebaseConfigured) {
  app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
  try {
    db = initializeFirestore(app, {
      experimentalAutoDetectLongPolling: true,
    });
  } catch {
    db = getFirestore(app);
  }
  auth = getAuth(app);
}

function withFirestoreTimeout(promise, ms = 4500) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error('firestore_timeout')), ms)),
  ]);
}

export { app, db, auth };

const LOCAL_SELLERS_KEY = 'sellgst_pro_sellers_v2';
const LOCAL_PRICING_KEY = 'sellgst_pro_pricing_v2';
const LOCAL_SYSTEM_CONFIG_KEY = 'sellgst_pro_system_config_v2';
const LOCAL_PAYMENT_REQS_KEY = 'sellgst_pro_payment_reqs_v2';
const LOCAL_TRAFFIC_KEY = 'sellgst_pro_dpdp_traffic_v2';
const LOCAL_EMAIL_OUTBOX_KEY = 'sellgst_pro_email_outbox_v2';

export const DEFAULT_SYSTEM_CONFIG = {
  supportWhatsapp: (import.meta.env.VITE_SUPPORT_WHATSAPP || '919661692365').replace(/\D/g, ''),
  adminAlertEmail: (import.meta.env.VITE_ADMIN_ALERT_EMAIL || 'ritikraj3405328@gmail.com').trim(),
  supportEmail: (import.meta.env.VITE_ADMIN_ALERT_EMAIL || 'ritikraj3405328@gmail.com').trim(),
  upiId: '9661692365@naviaxis',
  upiPayeeName: 'SellGst-Pro',
  isFreeLaunchMode: true,
};

export const DEFAULT_PRICING_PLANS = [
  {
    id: 'free',
    name: 'Starter Free',
    badge: '30-Day Free Trial',
    price: 0,
    durationDays: 30,
    periodLabel: '/ 30 days',
    orderLimitLabel: 'Sample & Free Tools',
    marketplacesLabel: 'All 8 Portals (Sample)',
    gstr1Export: 'Simulation Only',
    excelExport: 'Sample Only',
    supportTier: 'Community Help',
    description: 'Explore 32 free browser-RAM seller tools & sample reconciliation.',
    popular: false,
    ctaText: 'Start Free (30 Days)',
    features: [
      'All 32 Free Shipping Label, PDF & QR Tools',
      '4-Step GSTR-1 & GSTR-3B Simulation Scanner',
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
    orderLimitLabel: 'Up to 2,500 Orders/mo',
    marketplacesLabel: 'Single Marketplace',
    gstr1Export: 'GSTR-1 + 3B JSON',
    excelExport: '2-Tab Colored XLSX',
    supportTier: 'WhatsApp Chat',
    description: 'Reconcile up to 2,500 orders/month with GSTR-1 & 3B JSON + Excel exports.',
    popular: false,
    ctaText: 'Activate Growth (₹199)',
    features: [
      'Up to 2,500 Orders / 30-Day Cycle',
      'Portal-Ready GSTR-1 & GSTR-3B JSON Export',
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
    orderLimitLabel: 'Up to 15,000 Orders/mo',
    marketplacesLabel: 'All 8 Marketplaces',
    gstr1Export: 'Unlimited JSON + Guard',
    excelExport: 'Unlimited Colored XLSX',
    supportTier: 'Priority WhatsApp',
    description: 'Multi-marketplace reconciliation for Amazon, Flipkart, Meesho, Blinkit & Myntra.',
    popular: true,
    ctaText: 'Activate Scale Pro (₹499)',
    features: [
      'Up to 15,000 Orders across All 8 Marketplaces',
      'SKU-Level True Profit, COGS & Return Drain Audit',
      'Unlimited GSTR-1 & 3B JSON + CA Working Excel',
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
    orderLimitLabel: 'Unlimited Orders/mo',
    marketplacesLabel: 'All 8 + Multi-GSTIN',
    gstr1Export: 'Unlimited + Multi-ZIP',
    excelExport: 'Executive + CA Pack',
    supportTier: 'Dedicated Manager',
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
  {
    id: 'enterprise_annual',
    name: 'Enterprise Annual',
    badge: 'Best Value • 365 Days',
    price: 8000,
    durationDays: 365,
    periodLabel: '/ 365 days (Full Year)',
    orderLimitLabel: 'Unlimited (12 Months)',
    marketplacesLabel: 'All 8 + Multi-Brand',
    gstr1Export: '12-Month GSTR-1 & 3B',
    excelExport: 'Full Year Audit Suite',
    supportTier: 'VIP Direct Call + WA',
    description: 'Complete 365-day annual license with unlimited orders, multi-GSTIN & VIP support.',
    popular: false,
    ctaText: 'Activate Full Year (₹8,000)',
    features: [
      'Full 365 Days (1 Year) Uninterrupted Access',
      'Unlimited Orders Across All 8+ Marketplaces',
      'Complete GSTR-1 + GSTR-3B Annual Filing Suite',
      'VIP Priority WhatsApp & Call Onboarding Support',
    ],
  },
];

let serverClockOffsetMs = 0;

/**
 * Sync in-memory offset against HTTP Date header so local device clock rollback cannot defeat expiry locks
 */
export async function syncTrustedServerClock() {
  try {
    if (typeof window === 'undefined' || typeof fetch !== 'function') return;
    const res = await fetch(`${window.location.origin}/robots.txt?t=${Date.now()}`, {
      method: 'HEAD',
      cache: 'no-store',
    });
    const dateHdr = res.headers?.get('date');
    if (dateHdr) {
      const serverMs = Date.parse(dateHdr);
      if (!Number.isNaN(serverMs) && serverMs > 1700000000000) {
        serverClockOffsetMs = serverMs - Date.now();
      }
    }
  } catch {
    // Ignore offline errors; fallback to Date.now()
  }
}

export function getTrustedNowMs() {
  const localNow = Date.now();
  // Use whichever is strictly >= server baseline when offset indicates local clock was rolled back
  return serverClockOffsetMs > 60000 ? localNow + serverClockOffsetMs : localNow;
}

export function evaluatePlanLockStatus(sellerProfile, options = {}) {
  const { requirePaidPlan = false } = options;
  if (!sellerProfile) {
    return {
      isLocked: true,
      isExpired: true,
      isPaidTier: false,
      daysLeft: 0,
      expiredAtMs: 0,
      durationDays: 30,
    };
  }

  const now = getTrustedNowMs();
  const durationDays = Number(sellerProfile.durationDays) === 365 ? 365 : 30;
  const startMs = Number(sellerProfile.planStartMs) || 0;
  const rawExpiryMs = Number(sellerProfile.planExpiryMs) || 0;
  const maxAllowedExpiryMs = startMs > 0 ? startMs + durationDays * 24 * 60 * 60 * 1000 : rawExpiryMs;
  const effectiveExpiryMs =
    startMs > 0 && rawExpiryMs > maxAllowedExpiryMs + 60000 ? maxAllowedExpiryMs : rawExpiryMs;

  const isPaidTier = Boolean(sellerProfile.planId && sellerProfile.planId !== 'free');
  const manuallyLocked = Boolean(sellerProfile.planLocked);
  const isExpired = effectiveExpiryMs <= 0 || now >= effectiveExpiryMs;
  const isLocked = manuallyLocked || isExpired || (requirePaidPlan && !isPaidTier);

  if (isLocked) {
    return {
      isLocked: true,
      isExpired,
      isPaidTier,
      daysLeft: 0,
      expiredAtMs: effectiveExpiryMs,
      durationDays,
    };
  }

  const remainingMs = Math.max(0, effectiveExpiryMs - now);
  const daysLeft = Math.max(1, Math.ceil(remainingMs / (24 * 60 * 60 * 1000)));
  return {
    isLocked: false,
    isExpired: false,
    isPaidTier,
    daysLeft,
    expiredAtMs: effectiveExpiryMs,
    durationDays,
  };
}

export async function fetchLiveSystemConfig() {
  if (isFirebaseConfigured && db) {
    try {
      const snap = await withFirestoreTimeout(getDoc(doc(db, 'system_config', 'settings')));
      if (snap.exists()) {
        const merged = { ...DEFAULT_SYSTEM_CONFIG, ...snap.data() };
        localStorage.setItem(LOCAL_SYSTEM_CONFIG_KEY, JSON.stringify(merged));
        return merged;
      }
    } catch {
      // Fallback to localStorage cache
    }
  }
  try {
    const cached = JSON.parse(localStorage.getItem(LOCAL_SYSTEM_CONFIG_KEY) || 'null');
    if (cached) return { ...DEFAULT_SYSTEM_CONFIG, ...cached };
  } catch {
    // ignore
  }
  return DEFAULT_SYSTEM_CONFIG;
}

export async function saveLiveSystemConfig(nextConfig) {
  const merged = { ...DEFAULT_SYSTEM_CONFIG, ...nextConfig };
  localStorage.setItem(LOCAL_SYSTEM_CONFIG_KEY, JSON.stringify(merged));

  if (isFirebaseConfigured && db) {
    await setDoc(
      doc(db, 'system_config', 'settings'),
      {
        ...merged,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  }
  return merged;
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
          ...patchData,
          userId: cleanId,
          updatedAtMs: merged.updatedAtMs,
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

export async function getSellerProfile(userId, { forceServer = false } = {}) {
  const cleanId = String(userId || '').trim();
  if (!cleanId) return null;

  const localMap = JSON.parse(localStorage.getItem(LOCAL_SELLERS_KEY) || '{}');

  if (isFirebaseConfigured && db) {
    try {
      const ref = doc(db, 'sellers', cleanId);
      const snap = await withFirestoreTimeout(
        forceServer ? getDocFromServer(ref).catch(() => getDoc(ref)) : getDoc(ref),
        5000
      );
      if (snap.exists()) {
        const data = snap.data();
        localMap[cleanId] = data;
        localStorage.setItem(LOCAL_SELLERS_KEY, JSON.stringify(localMap));
        return data;
      }
    } catch {
      // Fallback only if offline
    }
  }

  return localMap[cleanId] || null;
}

export async function getAuthoritativeSellerProfile(userId) {
  return getSellerProfile(userId, { forceServer: true });
}

/**
 * Real-Time Seller Profile Listener (Unlocks User Dashboard instantly when Admin approves!)
 */
export function subscribeToSellerProfile(userId, onUpdate) {
  const cleanId = String(userId || '').trim();
  if (!cleanId || !isFirebaseConfigured || !db) return () => {};

  return onSnapshot(
    doc(db, 'sellers', cleanId),
    (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        const localMap = JSON.parse(localStorage.getItem(LOCAL_SELLERS_KEY) || '{}');
        localMap[cleanId] = data;
        localStorage.setItem(LOCAL_SELLERS_KEY, JSON.stringify(localMap));
        if (onUpdate) onUpdate(data);
      }
    },
    () => {}
  );
}

/**
 * Delete Seller Account (Admin Action)
 */
export async function deleteSellerAccount(userId, email) {
  const cleanId = String(userId || '').trim();
  const cleanEmail = String(email || '').trim().toLowerCase();

  const localMap = JSON.parse(localStorage.getItem(LOCAL_SELLERS_KEY) || '{}');
  delete localMap[cleanId];
  localStorage.setItem(LOCAL_SELLERS_KEY, JSON.stringify(localMap));

  if (isFirebaseConfigured && db) {
    if (cleanId) {
      await deleteDoc(doc(db, 'sellers', cleanId)).catch(() => {});
    }
    if (cleanEmail) {
      await deleteDoc(doc(db, 'user_credentials', cleanEmail)).catch(() => {});
    }
  }
}

/**
 * Submit Manual UPI Payment Request with Strict Duplicate UTR Blocker
 */
export async function submitManualPaymentRequest({
  userId,
  name,
  email,
  phone,
  planId,
  planName,
  amount,
  durationDays,
  utrNumber,
}) {
  const cleanUtr = String(utrNumber || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (cleanUtr.length < 6) {
    throw new Error('Please enter a valid 12-digit UPI UTR / Reference Number.');
  }

  // 1. Check local cache first for duplicate UTR
  const existing = JSON.parse(localStorage.getItem(LOCAL_PAYMENT_REQS_KEY) || '[]');
  const dupLocal = existing.find((r) => String(r.utrNumber || '').toUpperCase() === cleanUtr);
  if (dupLocal) {
    throw new Error(
      `This UTR (${cleanUtr}) has already been submitted (${dupLocal.status.toUpperCase()}). Please wait for Admin verification.`
    );
  }

  // 2. Check Firestore directly by UTR document ID so the same UTR can NEVER be submitted twice
  if (isFirebaseConfigured && db) {
    try {
      const existingSnap = await getDoc(doc(db, 'payment_requests', cleanUtr));
      if (existingSnap.exists()) {
        const prevStatus = existingSnap.data()?.status || 'pending';
        throw new Error(
          `This UTR (${cleanUtr}) is already submitted and currently "${prevStatus.toUpperCase()}". Duplicate UTR is not allowed.`
        );
      }
    } catch (err) {
      if (err?.message?.includes('already submitted')) throw err;
    }
  }

  const reqRecord = {
    id: cleanUtr,
    userId: String(userId || ''),
    name: String(name || 'Seller'),
    email: String(email || '').trim().toLowerCase(),
    phone: String(phone || ''),
    planId: String(planId || 'growth'),
    planName: String(planName || 'Growth Seller'),
    amount: Number(amount) || 0,
    durationDays: Number(durationDays) || 30,
    utrNumber: cleanUtr,
    status: 'pending',
    createdAtMs: Date.now(),
  };

  if (isFirebaseConfigured && db) {
    await setDoc(doc(db, 'payment_requests', cleanUtr), {
      ...reqRecord,
      createdAt: serverTimestamp(),
    });
  }

  localStorage.setItem(LOCAL_PAYMENT_REQS_KEY, JSON.stringify([reqRecord, ...existing]));

  await upsertSellerProfile(userId, {
    paymentPending: true,
    pendingPlanName: planName,
    pendingUtr: cleanUtr,
    lastApprovalNotice: '',
  });

  return reqRecord;
}

export async function fetchPaymentRequestsForAdmin() {
  let localReqs = [];
  try {
    localReqs = JSON.parse(localStorage.getItem(LOCAL_PAYMENT_REQS_KEY) || '[]');
  } catch {
    localReqs = [];
  }

  if (isFirebaseConfigured && db) {
    try {
      const q = query(collection(db, 'payment_requests'), orderBy('createdAtMs', 'desc'), limit(100));
      const snap = await getDocs(q);
      const map = {};
      localReqs.forEach((r) => (map[r.id] = r));
      snap.forEach((d) => {
        map[d.id] = { id: d.id, ...d.data() };
      });
      const merged = Object.values(map).sort(
        (a, b) => (Number(b.createdAtMs) || 0) - (Number(a.createdAtMs) || 0)
      );
      localStorage.setItem(LOCAL_PAYMENT_REQS_KEY, JSON.stringify(merged));
      return merged;
    } catch {
      // Fallback
    }
  }

  return localReqs;
}

/**
 * Real-Time Payment Requests Listener for Admin Panel (Fires Instant Push Notification on New Request!)
 */
export function subscribeToPaymentRequestsForAdmin(onUpdate) {
  if (!isFirebaseConfigured || !db) return () => {};
  const q = query(collection(db, 'payment_requests'), orderBy('createdAtMs', 'desc'), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const list = [];
      snap.forEach((d) => list.push({ id: d.id, ...d.data() }));
      localStorage.setItem(LOCAL_PAYMENT_REQS_KEY, JSON.stringify(list));
      if (onUpdate) onUpdate(list);
    },
    () => {}
  );
}

/**
 * Approve or Reject Payment Request (Writes directly to Firestore Sellers + Payment Requests)
 */
export async function processPaymentApproval(paymentReq, approve = true) {
  const nextStatus = approve ? 'approved' : 'rejected';
  const now = Date.now();
  const days = Number(paymentReq.durationDays) || 30;
  const expiryMs = now + days * 24 * 60 * 60 * 1000;
  const docKey = paymentReq.id || paymentReq.utrNumber;

  if (isFirebaseConfigured && db) {
    await setDoc(
      doc(db, 'payment_requests', docKey),
      { status: nextStatus, reviewedAtMs: now, reviewedAt: serverTimestamp() },
      { merge: true }
    );

    if (approve && paymentReq.userId) {
      await setDoc(
        doc(db, 'sellers', paymentReq.userId),
        {
          userId: paymentReq.userId,
          planId: paymentReq.planId,
          planName: paymentReq.planName,
          durationDays: days,
          planStartMs: now,
          planExpiryMs: expiryMs,
          planLocked: false,
          lockEmailSent: false,
          paymentPending: false,
          approvedUtr: paymentReq.utrNumber,
          lastApprovalNotice: `${paymentReq.planName} (₹${paymentReq.amount}) Approved! Valid for ${days} days.`,
          updatedAtMs: now,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    } else if (paymentReq.userId) {
      await setDoc(
        doc(db, 'sellers', paymentReq.userId),
        {
          userId: paymentReq.userId,
          paymentPending: false,
          rejectedUtr: paymentReq.utrNumber,
          lastApprovalNotice: `UTR ${paymentReq.utrNumber} was rejected. Please verify UTR or contact WhatsApp support.`,
          updatedAtMs: now,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    }
  }

  const localReqs = JSON.parse(localStorage.getItem(LOCAL_PAYMENT_REQS_KEY) || '[]');
  const updatedReqs = localReqs.map((r) =>
    r.id === docKey ? { ...r, status: nextStatus, reviewedAtMs: now } : r
  );
  localStorage.setItem(LOCAL_PAYMENT_REQS_KEY, JSON.stringify(updatedReqs));

  if (approve && paymentReq.userId) {
    await upsertSellerProfile(paymentReq.userId, {
      planId: paymentReq.planId,
      planName: paymentReq.planName,
      durationDays: days,
      planStartMs: now,
      planExpiryMs: expiryMs,
      planLocked: false,
      lockEmailSent: false,
      paymentPending: false,
      approvedUtr: paymentReq.utrNumber,
      lastApprovalNotice: `${paymentReq.planName} (₹${paymentReq.amount}) Approved! Valid for ${days} days.`,
    });
  } else if (paymentReq.userId) {
    await upsertSellerProfile(paymentReq.userId, {
      paymentPending: false,
      rejectedUtr: paymentReq.utrNumber,
      lastApprovalNotice: `UTR ${paymentReq.utrNumber} was rejected. Please verify UTR or contact WhatsApp support.`,
    });
  }

  return nextStatus;
}

export async function fetchLivePricing() {
  if (isFirebaseConfigured && db) {
    try {
      const snap = await withFirestoreTimeout(getDoc(doc(db, 'pricing_config', 'active_plans')));
      if (snap.exists() && Array.isArray(snap.data().plans)) {
        const plans = snap.data().plans;
        localStorage.setItem(LOCAL_PRICING_KEY, JSON.stringify(plans));
        return plans;
      }
    } catch {
      // Fallback to localStorage cache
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
    await setDoc(
      doc(db, 'pricing_config', 'active_plans'),
      {
        plans,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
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
    channelDetail: String(trafficData.channelDetail || normalizedSource),
    trafficCategory: String(
      trafficData.trafficCategory ||
        (trafficData.isBot ? 'Bot' : trafficData.isVpn ? 'VPN' : 'Verified Human')
    ),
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
    // ignore
  }

  if (isFirebaseConfigured && db) {
    try {
      await addDoc(collection(db, 'dpdp_traffic'), {
        ...entry,
        createdAt: serverTimestamp(),
      });
    } catch {
      // ignore
    }
  }

  return entry;
}

export async function fetchAllSellersForAdmin() {
  const localMap = JSON.parse(localStorage.getItem(LOCAL_SELLERS_KEY) || '{}');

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
    } catch {
      // Fallback
    }
  }

  return Object.values(localMap).sort(
    (a, b) => (Number(b.updatedAtMs) || 0) - (Number(a.updatedAtMs) || 0)
  );
}

export async function fetchTrafficLogsForAdmin() {
  let localLogs = [];
  try {
    localLogs = JSON.parse(localStorage.getItem(LOCAL_TRAFFIC_KEY) || '[]');
  } catch {
    localLogs = [];
  }

  let remoteLogs = [];
  if (isFirebaseConfigured && db) {
    try {
      const q = query(collection(db, 'dpdp_traffic'), orderBy('timestampMs', 'desc'), limit(250));
      const snap = await getDocs(q);
      snap.forEach((d) => remoteLogs.push(d.data()));
    } catch {
      // Fallback to local logs
    }
  }

  const dedupMap = new Map();
  [...remoteLogs, ...localLogs].forEach((row) => {
    const key = `${row.timestampMs || 0}_${row.source || 'Others'}_${row.landingPath || '/'}`;
    if (!dedupMap.has(key)) {
      dedupMap.set(key, row);
    }
  });

  return Array.from(dedupMap.values()).sort(
    (a, b) => (Number(b.timestampMs) || 0) - (Number(a.timestampMs) || 0)
  );
}

export async function ensureFirebaseAdminSession(email, password) {
  if (!isFirebaseConfigured || !auth || !email || !password) return false;
  try {
    if (auth.currentUser?.email?.toLowerCase() === email.toLowerCase()) return true;
    await signInWithEmailAndPassword(auth, email, password);
    return true;
  } catch {
    return false;
  }
}

export async function signInFirebaseAdminWithDetails(email, password) {
  if (!isFirebaseConfigured || !auth) {
    return { ok: false, error: 'Firebase environment variables are not configured.' };
  }
  if (!email || !password) {
    return { ok: false, error: 'Please enter your Firebase Auth email and password.' };
  }
  try {
    if (auth.currentUser?.email?.toLowerCase() === email.toLowerCase()) {
      return { ok: true, error: '' };
    }
    await signInWithEmailAndPassword(auth, email.trim(), password);
    return { ok: true, error: '' };
  } catch (err) {
    return { ok: false, error: err?.message || 'Firebase Auth login failed.' };
  }
}

export function resolveAppsScriptWebhookUrl(rawVal) {
  const trimmed = String(rawVal || '').trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  const cleanId = trimmed.replace(/^\/+|\/+$/g, '');
  return `https://script.google.com/macros/s/${cleanId}/exec`;
}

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

  try {
    const existing = JSON.parse(localStorage.getItem(LOCAL_EMAIL_OUTBOX_KEY) || '[]');
    const updated = [record, ...existing].slice(0, 40);
    localStorage.setItem(LOCAL_EMAIL_OUTBOX_KEY, JSON.stringify(updated));
  } catch {
    // ignore
  }

  if (isFirebaseConfigured && db) {
    try {
      await addDoc(collection(db, 'email_outbox'), {
        to: record.to,
        subject: record.subject,
        type: record.type,
        sentAtMs: record.sentAtMs,
        createdAt: serverTimestamp(),
      });
    } catch {
      // ignore
    }
  }

  const webhookUrl = resolveAppsScriptWebhookUrl(import.meta.env.VITE_EMAIL_WEBHOOK_URL);
  const webhookSecret = (import.meta.env.VITE_WEBHOOK_SECRET || '').trim();

  if (webhookUrl) {
    try {
      await fetch(webhookUrl, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          secret: webhookSecret,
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
