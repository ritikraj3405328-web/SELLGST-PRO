import bcrypt from 'bcryptjs';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db, isFirebaseConfigured, signInFirebaseAdminWithDetails } from '../firebase/config';

const RATE_LIMIT_STORAGE_KEY = 'sellgst_pro_rate_limits_v3';
const ADMIN_TOKEN_STORAGE_KEY = 'sellgst_pro_admin_token_v3';
const LOCAL_ADMIN_VAULT_KEY = 'sellgst_pro_admin_vault_v3';
const MAX_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000; // 15 minutes lockout
const ADMIN_IDLE_TIMEOUT_MS = 20 * 60 * 1000; // 20 minutes auto-lock

/**
 * Generates a unique random salt per user + slow bcrypt hash
 */
export async function hashPassword(plainPassword) {
  const clean = String(plainPassword || '');
  const uniqueSalt = await bcrypt.genSalt(10);
  return await bcrypt.hash(clean, uniqueSalt);
}

/**
 * Verifies typed password against stored salted slow hash
 */
export async function verifyPassword(plainPassword, storedHash) {
  if (!plainPassword || !storedHash) return false;
  try {
    return await bcrypt.compare(String(plainPassword), String(storedHash));
  } catch {
    return false;
  }
}

/**
 * Sanitize plain user-entered strings against unexpected control characters
 */
export function sanitizeText(value, maxLen = 200) {
  return String(value || '')
    .replace(/[<>]/g, '')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);
}

/**
 * Strict Client-Side File Upload Validator (Extension + Size Limit)
 */
export function validateUploadedFiles(
  fileList,
  {
    allowedExtensions = ['pdf', 'zip', 'csv', 'xlsx', 'xls'],
    maxSizeMb = 25,
    maxFiles = 40,
  } = {}
) {
  const files = Array.from(fileList || []);
  if (!files.length) {
    return { valid: false, files: [], error: 'No files selected.' };
  }
  if (files.length > maxFiles) {
    return {
      valid: false,
      files: [],
      error: `Please upload up to ${maxFiles} files at a time for smooth browser-RAM processing.`,
    };
  }

  const normalizedExts = allowedExtensions.map((e) =>
    String(e || '').toLowerCase().replace(/^\./, '')
  );
  const maxBytes = maxSizeMb * 1024 * 1024;
  const accepted = [];

  for (const file of files) {
    const ext = String(file.name || '').split('.').pop()?.toLowerCase() || '';
    if (!normalizedExts.includes(ext)) {
      return {
        valid: false,
        files: [],
        error: `Unsupported file "${file.name}". Allowed formats: ${normalizedExts
          .map((e) => `.${e.toUpperCase()}`)
          .join(', ')}.`,
      };
    }
    if (file.size > maxBytes) {
      return {
        valid: false,
        files: [],
        error: `File "${file.name}" exceeds the ${maxSizeMb} MB browser-RAM safety limit.`,
      };
    }
    accepted.push(file);
  }

  return { valid: true, files: accepted, error: '' };
}

/**
 * Brute-Force Bot Protection: Check if bucket is locked
 */
export function checkRateLimit(bucketKey) {
  try {
    const raw = JSON.parse(localStorage.getItem(RATE_LIMIT_STORAGE_KEY) || '{}');
    const entry = raw[bucketKey];
    if (!entry) {
      return { blocked: false, remainingAttempts: MAX_ATTEMPTS, retryAfterSeconds: 0 };
    }

    const now = Date.now();
    if (entry.lockedUntil && now < entry.lockedUntil) {
      return {
        blocked: true,
        remainingAttempts: 0,
        retryAfterSeconds: Math.ceil((entry.lockedUntil - now) / 1000),
      };
    }

    if (entry.lockedUntil && now >= entry.lockedUntil) {
      delete raw[bucketKey];
      localStorage.setItem(RATE_LIMIT_STORAGE_KEY, JSON.stringify(raw));
      return { blocked: false, remainingAttempts: MAX_ATTEMPTS, retryAfterSeconds: 0 };
    }

    const used = Number(entry.attempts) || 0;
    return {
      blocked: false,
      remainingAttempts: Math.max(0, MAX_ATTEMPTS - used),
      retryAfterSeconds: 0,
    };
  } catch {
    return { blocked: false, remainingAttempts: MAX_ATTEMPTS, retryAfterSeconds: 0 };
  }
}

export function recordFailedAttempt(bucketKey) {
  try {
    const raw = JSON.parse(localStorage.getItem(RATE_LIMIT_STORAGE_KEY) || '{}');
    const prev = raw[bucketKey] || { attempts: 0, lockedUntil: 0 };
    const nextAttempts = (Number(prev.attempts) || 0) + 1;

    if (nextAttempts >= MAX_ATTEMPTS) {
      const lockedUntil = Date.now() + LOCKOUT_DURATION_MS;
      raw[bucketKey] = { attempts: nextAttempts, lockedUntil };
      localStorage.setItem(LOCAL_RATE_SAFE_KEY(RATE_LIMIT_STORAGE_KEY), JSON.stringify(raw));
      return {
        blocked: true,
        remainingAttempts: 0,
        retryAfterSeconds: Math.ceil(LOCKOUT_DURATION_MS / 1000),
      };
    }

    raw[bucketKey] = { attempts: nextAttempts, lockedUntil: 0 };
    localStorage.setItem(RATE_LIMIT_STORAGE_KEY, JSON.stringify(raw));
    return {
      blocked: false,
      remainingAttempts: MAX_ATTEMPTS - nextAttempts,
      retryAfterSeconds: 0,
    };
  } catch {
    return { blocked: false, remainingAttempts: MAX_ATTEMPTS - 1, retryAfterSeconds: 0 };
  }
}

function LOCAL_RATE_SAFE_KEY(k) {
  return k;
}

export function clearRateLimit(bucketKey) {
  try {
    const raw = JSON.parse(localStorage.getItem(RATE_LIMIT_STORAGE_KEY) || '{}');
    delete raw[bucketKey];
    localStorage.setItem(RATE_LIMIT_STORAGE_KEY, JSON.stringify(raw));
  } catch {
    // ignore storage errors
  }
}

export function validateEmail(rawEmail) {
  const normalized = String(rawEmail || '').trim().toLowerCase();
  const valid = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalized);
  return { valid, normalized };
}

export function validateIndianPhone(rawPhone) {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  const tenDigit = digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits;
  const valid = /^[6-9]\d{9}$/.test(tenDigit);
  return { valid, normalized: valid ? `+91${tenDigit}` : '' };
}

export function validateStrongPassword(rawPassword) {
  const pwd = String(rawPassword || '');
  if (pwd.length < 8) {
    return { valid: false, message: 'Password must be at least 8 characters long.' };
  }
  if (!/[A-Za-z]/.test(pwd) || !/[0-9]/.test(pwd)) {
    return { valid: false, message: 'Password must include both letters and numbers.' };
  }
  return { valid: true, message: 'Strong password' };
}

/**
 * Single-Digit Human Verification Math Quiz (1 to 9 + 1 to 9)
 */
export function generateSingleDigitMathQuiz() {
  const numA = Math.floor(Math.random() * 9) + 1;
  const numB = Math.floor(Math.random() * 9) + 1;
  const nonce = Math.random().toString(36).slice(2, 8);
  const sig = ((numA * 17 + numB * 31 + 73) ^ 0x55).toString(16);
  return {
    numA,
    numB,
    question: `${numA} + ${numB} = ?`,
    token: `${numA}.${numB}.${nonce}.${sig}`,
  };
}

export function verifySingleDigitMathQuiz(quizObj, userAnswer) {
  if (!quizObj || !quizObj.token) return false;
  const parsedAns = parseInt(String(userAnswer || '').trim(), 10);
  if (Number.isNaN(parsedAns)) return false;

  const parts = String(quizObj.token).split('.');
  if (parts.length !== 4) return false;
  const a = Number(parts[0]);
  const b = Number(parts[1]);
  const expectedSig = ((a * 17 + b * 31 + 73) ^ 0x55).toString(16);
  return parts[3] === expectedSig && a + b === parsedAns;
}

export const generateTwoDigitMathQuiz = generateSingleDigitMathQuiz;
export const verifyTwoDigitMathQuiz = verifySingleDigitMathQuiz;

/**
 * Read Master Admin Vault from Firestore (or local cache)
 */
async function readMasterAdminVault() {
  if (isFirebaseConfigured && db) {
    try {
      const snap = await getDoc(doc(db, 'admin_vault', 'master_credentials'));
      if (snap.exists()) {
        const data = snap.data();
        localStorage.setItem(LOCAL_ADMIN_VAULT_KEY, JSON.stringify(data));
        return data;
      }
    } catch {
      // Fallback to local cache
    }
  }
  try {
    return JSON.parse(localStorage.getItem(LOCAL_ADMIN_VAULT_KEY) || 'null');
  } catch {
    return null;
  }
}

/**
 * Check if Master Admin Vault or VITE_ADMIN_PASSWORD_HASH is already initialized
 */
export async function hasAdminVaultConfigured() {
  const envHash = (import.meta.env.VITE_ADMIN_PASSWORD_HASH || '').trim();
  if (envHash && envHash.startsWith('$2')) return true;
  const vault = await readMasterAdminVault();
  return Boolean(vault?.passwordHash && vault.passwordHash.startsWith('$2'));
}

export async function syncLocalVaultToCloudIfAuthenticated() {
  if (!isFirebaseConfigured || !db || !auth?.currentUser) return false;
  try {
    const localVault = JSON.parse(localStorage.getItem(LOCAL_ADMIN_VAULT_KEY) || 'null');
    if (!localVault?.passwordHash || !String(localVault.passwordHash).startsWith('$2')) return false;
    const snap = await getDoc(doc(db, 'admin_vault', 'master_credentials')).catch(() => null);
    const cloudUpdated = Number(snap?.data()?.updatedAtMs || 0);
    if (!snap?.exists() || Number(localVault.updatedAtMs || 0) > cloudUpdated) {
      await setDoc(
        doc(db, 'admin_vault', 'master_credentials'),
        {
          username: String(localVault.username || import.meta.env.VITE_ADMIN_USERNAME || 'admin').trim(),
          passwordHash: localVault.passwordHash,
          updatedAtMs: Number(localVault.updatedAtMs) || Date.now(),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      return true;
    }
  } catch {
    // Ignore sync errors
  }
  return false;
}

/**
 * Save / Update Salted Bcrypt Admin Password Hash in Firestore Vault (safely handles unauthenticated Gate resets)
 */
export async function updateMasterAdminPassword(newPlainPassword, username = '') {
  const cleanUser = String(
    username || import.meta.env.VITE_ADMIN_USERNAME || 'admin'
  ).trim();
  const saltedHash = await hashPassword(newPlainPassword);
  const record = {
    username: cleanUser,
    passwordHash: saltedHash,
    updatedAtMs: Date.now(),
    syncedToCloud: false,
  };

  localStorage.setItem(LOCAL_ADMIN_VAULT_KEY, JSON.stringify(record));

  if (isFirebaseConfigured && db) {
    try {
      const ref = doc(db, 'admin_vault', 'master_credentials');
      const existingSnap = await getDoc(ref).catch(() => null);
      const existsInCloud = Boolean(existingSnap?.exists());
      const isSignedInAdmin = Boolean(auth?.currentUser);

      // Only write to Firestore when creating first time OR authenticated as Master Admin
      if (!existsInCloud || isSignedInAdmin) {
        await setDoc(
          ref,
          {
            username: cleanUser,
            passwordHash: saltedHash,
            updatedAtMs: record.updatedAtMs,
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
        record.syncedToCloud = true;
        localStorage.setItem(LOCAL_ADMIN_VAULT_KEY, JSON.stringify(record));
      }
    } catch {
      // Unauthenticated browser reset saved locally; cloud hash syncs cleanly after Cloud Sync
    }
  }
  return record;
}

/**
 * Verify Admin Username & Password (Zero hardcoded passwords in client bundle)
 * Checks Cloudflare Env Hash (VITE_ADMIN_PASSWORD_HASH), Firestore Salted Bcrypt Vault, and Firebase Auth.
 */
export async function verifyAdminCredentials({ username, password }) {
  const cleanUser = String(username || '').trim().toLowerCase();
  const cleanPass = String(password || '');
  if (!cleanUser || !cleanPass) return false;

  const envUser = (import.meta.env.VITE_ADMIN_USERNAME || '').trim().toLowerCase();
  const masterEmail = (import.meta.env.VITE_ADMIN_ALERT_EMAIL || 'ritikraj3405328@gmail.com')
    .trim()
    .toLowerCase();

  const vault = await readMasterAdminVault();
  const vaultUser = (vault?.username || '').trim().toLowerCase();

  const allowedUsernames = new Set([masterEmail]);
  if (envUser) {
    allowedUsernames.add(envUser);
  } else {
    allowedUsernames.add(vaultUser || 'admin');
  }

  if (!allowedUsernames.has(cleanUser)) return false;

  // 1. Check Cloudflare/Vite Env Salted Bcrypt Hash (VITE_ADMIN_PASSWORD_HASH)
  const envHash = (import.meta.env.VITE_ADMIN_PASSWORD_HASH || '').trim();
  if (envHash && envHash.startsWith('$2')) {
    const okEnv = await verifyPassword(cleanPass, envHash);
    if (okEnv) return true;
  }

  // 2. Check Firestore Admin Vault Salted Bcrypt Hash
  if (vault?.passwordHash && vault.passwordHash.startsWith('$2')) {
    const okVault = await verifyPassword(cleanPass, vault.passwordHash);
    if (okVault) return true;
  }

  // 3. Verify directly against Google Firebase Authentication for Master Admin email
  if (isFirebaseConfigured) {
    const fbRes = await signInFirebaseAdminWithDetails(masterEmail, cleanPass);
    if (fbRes.ok) {
      await updateMasterAdminPassword(cleanPass, envUser || 'admin').catch(() => {});
      return true;
    }
  }

  return false;
}

/**
 * Create & Validate OTP-Verified Admin Session Token with 20-Min Idle Timeout
 */
export function createAdminSessionToken(username) {
  const now = Date.now();
  const nonce = Math.random().toString(36).slice(2, 12);
  const payload = {
    u: String(username || 'admin'),
    otpVerified: true,
    iat: now,
    lastActive: now,
    nonce,
  };
  sessionStorage.setItem(ADMIN_TOKEN_STORAGE_KEY, JSON.stringify(payload));
}

export function validateAdminSessionToken() {
  try {
    const raw = sessionStorage.getItem(ADMIN_TOKEN_STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.otpVerified !== true || !parsed.nonce || !parsed.lastActive) {
      return false;
    }

    const now = Date.now();
    if (now - Number(parsed.lastActive) > ADMIN_IDLE_TIMEOUT_MS) {
      sessionStorage.removeItem(ADMIN_TOKEN_STORAGE_KEY);
      return false;
    }

    parsed.lastActive = now;
    sessionStorage.setItem(ADMIN_TOKEN_STORAGE_KEY, JSON.stringify(parsed));
    return true;
  } catch {
    return false;
  }
}

export function destroyAdminSessionToken() {
  sessionStorage.removeItem(ADMIN_TOKEN_STORAGE_KEY);
}
