# SellGst-Pro — Private Secrets & Manual Setup Guide

> **CRITICAL SECURITY NOTE**: Copy the values below into **Cloudflare Pages Environment Variables** and **Firebase Console**, test `/admin`, and then **DELETE both `_TEMP_MANUAL_SETUP_STEPS.md` and `_TEMP_COPY_FIRESTORE_RULES.txt` from your GitHub repository immediately** so zero credentials ever stay in Git history!
>
> Neither your username nor your password appears anywhere in `src/`, `index.html`, or the compiled `dist/` bundle — only the one-way salted bcrypt hash below goes into Cloudflare Environment Variables.

---

## Step 1: Add These Private Admin Variables in Cloudflare Pages

Open **Cloudflare Dashboard → Workers & Pages → `sellgst-pro` → Settings → Environment variables** (Production + Preview) and add/update:

| Variable Name | Exact Value to Copy-Paste |
|---|---|
| `VITE_ADMIN_USERNAME` | `SAANVI-BABY` |
| `VITE_ADMIN_PASSWORD_HASH` | `$2a$10$6QAzJnufKMlA.0hf3IBaqOjjCLsgFRDHu5FvjtI38IKTCvmOwr.8G` |
| `VITE_ADMIN_ALERT_EMAIL` | `ritikraj3405328@gmail.com` |
| `VITE_SUPPORT_WHATSAPP` | `919661692365` |
| `VITE_WEBHOOK_SECRET` | `KAJAL-SAANVI-9661-27` *(suggested memorable rotated secret — update in Apps Script `Code.gs` too)* |

*(Note: `$2a$10$6QAzJnufKMlA.0hf3IBaqOjjCLsgFRDHu5FvjtI38IKTCvmOwr.8G` is the one-way salted bcrypt hash of `@SAANVI-27`. Even if someone reads your compiled JS bundle, they cannot reverse-engineer `@SAANVI-27`.)*

---

## Step 2: Set Your Master Admin Account in Firebase Authentication

1. Open [Firebase Console](https://console.firebase.google.com/) → project **`sellgstpro`** → **Authentication → Users**.
2. Update or Add user **`ritikraj3405328@gmail.com`** with password **`@SAANVI-27`** (matching your private Admin secret).
3. Ensure **Email/Password** provider is **Enabled** under **Authentication → Sign-in method**.
4. In `/admin`, after signing in via Username (`SAANVI-BABY` or `ritikraj3405328@gmail.com`) + Password (`@SAANVI-27`) + 6-digit Gmail OTP, click **"Connect Firebase Cloud Sync"** once in Tab 5 if needed so cloud writes use your authenticated Master Admin token.

---

## Step 3: Publish Updated Firestore Security Rules (Hardened 30d/365d Lock)

1. In Firebase Console (`sellgstpro`), go to **Firestore Database → Rules**.
2. Copy the entire contents of `_TEMP_COPY_FIRESTORE_RULES.txt` from this repo root, paste it into the editor, and click **Publish**.
3. These rules strictly block any non-admin client from modifying `planId`, `planStartMs`, `planExpiryMs`, `durationDays`, or `approvedUtr` on `sellers/{userId}`, making your 30-day & 365-day locks unbreakable from Firebase.

---

## Step 4: Rotate Your Google Apps Script Webhook Secret (Recommended)

In your **Google Apps Script (`Code.gs`)** Gmail relay project:
1. Replace `WEBHOOK_SECRET_KEY` (`SGP_LOCK_9661_SECURE`) with your new personal family-linked secret:
   - **`KAJAL-SAANVI-9661-27`** *(or pick from the suggestions below)*
2. Click **Deploy → Manage deployments → Edit → New version → Deploy**.
3. Copy the `/exec` URL if you created a fresh deployment and verify `VITE_EMAIL_WEBHOOK_URL` and `VITE_WEBHOOK_SECRET` match in Cloudflare Pages, then **Retry deployment** on Cloudflare Pages.

---

## Step 5: Master Key Guide — Which Secrets Should Change vs Which Stay Fixed

### A. Public Firebase Identifiers — **DO NOT CHANGE** (Safe & Required to Match `sellgstpro`)
These 6 values simply tell browsers which Firebase project to connect to (they are not private passwords; security comes from `firestore.rules`):
- `VITE_FIREBASE_API_KEY` (only add HTTP Referrer restriction `sellgst-pro.pages.dev/*` in Google Cloud Console if you want extra domain locking)
- `VITE_FIREBASE_AUTH_DOMAIN` (`sellgstpro.firebaseapp.com`)
- `VITE_FIREBASE_PROJECT_ID` (`sellgstpro`)
- `VITE_FIREBASE_STORAGE_BUCKET` (`sellgstpro.firebasestorage.app`)
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`

### B. Private Secrets — **REUSE ACROSS ALL YOUR FUTURE APPS** (Memorable Family Pattern: Kajal + Saanvi + Number)
- **Admin Username (`VITE_ADMIN_USERNAME`)**: `SAANVI-BABY`
- **Admin Password (Firebase Auth & `/admin`)**: `@SAANVI-27`
- **Bcrypt Hash (`VITE_ADMIN_PASSWORD_HASH`)**: `$2a$10$6QAzJnufKMlA.0hf3IBaqOjjCLsgFRDHu5FvjtI38IKTCvmOwr.8G`
- **Webhook Secret Suggestions (`VITE_WEBHOOK_SECRET`)** — pick 1 and reuse everywhere:
  1. **`KAJAL-SAANVI-9661-27`** *(Recommended — easy to recall: Kajal + Saanvi + phone prefix + 27)*
  2. **`@KS-9661-SAANVI-27#PRO`** *(Extra-long 21-char API secret)*
  3. **`Kajal@Saanvi#966127`** *(Clean mixed-case + symbols)*

---

## Step 6: Clean Up GitHub Before Pushing Permanent Commits
Once Cloudflare Pages finishes building with the new Environment Variables and you have tested `/admin`:
1. Delete `_TEMP_MANUAL_SETUP_STEPS.md` from GitHub.
2. Delete `_TEMP_COPY_FIRESTORE_RULES.txt` from GitHub.
