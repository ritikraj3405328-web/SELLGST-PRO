# SellGst-Pro — Post-Deployment Manual Setup Steps

> **IMPORTANT**: After completing steps 1–5 below and verifying the live site, **delete** `_TEMP_COPY_FIRESTORE_RULES.txt` and `_TEMP_MANUAL_SETUP_STEPS.md` from your repository before pushing permanent commits.

---

## Step 1: Publish Updated Firestore Security Rules
1. Open [Firebase Console](https://console.firebase.google.com/) and select project **`sellgstpro`**.
2. Go to **Firestore Database → Rules**.
3. Open `_TEMP_COPY_FIRESTORE_RULES.txt` from the repo root, copy the entire contents, paste into the Firebase Rules editor, and click **Publish**.
4. Verify in **Firestore → Data** that `system_config/settings` can be written once logged in as Master Admin (supports `isFreeLaunchMode: true` by default + 1-click switch to Paid Mode).

---

## Step 2: Verify Firebase Authentication Master Admin Account
1. In Firebase Console (`sellgstpro`), go to **Authentication → Users**.
2. Confirm that **`ritikraj3405328@gmail.com`** exists with Email/Password sign-in enabled and matches authorized Admin UIDs (`sss8ksZhATXeB5K0ik8Gg98XmSw1`, `wjvtDfGzfWZAhIPR7SkkSaREMfo2`, or `dslj6E7AcoOl9FpX2HO86TkMFoR2`).
3. Keep Email/Password provider enabled under **Authentication → Sign-in method**.
4. You can now sign in directly at `/admin` using your **Firebase Auth password** (with 6-digit Gmail OTP) — it automatically initializes `admin_vault/master_credentials` in Firestore!

---

## Step 3: Set Salted Bcrypt Admin Password Hash (Zero Hardcoded Passwords)
All hardcoded client passwords were removed from the JavaScript bundle. Pick **either** Option A or Option B:

- **Option A (Recommended — 1-Click Browser Setup via Gmail OTP)**:
  1. First complete Step 4 below so your Gmail OTP webhook (`VITE_EMAIL_WEBHOOK_URL`) is active.
  2. Visit `https://sellgst-pro.pages.dev/admin`.
  3. On the Gate screen, click **"Setup Admin Password via Gmail OTP"** (or **"Forgot / Reset Password?"**), enter your new strong password, verify the 6-digit OTP sent to `ritikraj3405328@gmail.com`, and save directly to Firestore `admin_vault/master_credentials`.

- **Option B (Environment Variable Salted Hash)**:
  Generate a bcrypt hash locally using Node.js:
  ```bash
  node -e "import('bcryptjs').then(async b => console.log(await b.default.hash('YOUR_STRONG_PASSWORD', 10)))"
  ```
  Copy the `$2b$10$...` output and paste it into Cloudflare Pages as `VITE_ADMIN_PASSWORD_HASH`.

---

## Step 4: Configure Cloudflare Pages Environment Variables & Apps Script Webhook
1. Open [Cloudflare Dashboard](https://dash.cloudflare.com/) → **Workers & Pages → sellgst-pro → Settings → Environment variables**.
2. Add the following **Production** (and Preview) variables (no quotes, trim whitespace):
   - `VITE_FIREBASE_API_KEY` — Firebase Web API key
   - `VITE_FIREBASE_AUTH_DOMAIN` — `sellgstpro.firebaseapp.com`
   - `VITE_FIREBASE_PROJECT_ID` — `sellgstpro`
   - `VITE_FIREBASE_STORAGE_BUCKET` — `sellgstpro.firebasestorage.app`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID` — Firebase Sender ID
   - `VITE_FIREBASE_APP_ID` — Firebase Web App ID
   - `VITE_ADMIN_ALERT_EMAIL` — `ritikraj3405328@gmail.com`
   - `VITE_ADMIN_USERNAME` — `admin`
   - `VITE_ADMIN_PASSWORD_HASH` — *(Optional if using Option A Firestore Vault above)* Salted bcrypt hash `$2b$10$...`
   - `VITE_EMAIL_WEBHOOK_URL` — Your deployed Google Apps Script Web App `/exec` URL (sends real Gmail OTPs & approval alerts)
   - `VITE_WEBHOOK_SECRET` — Shared secret string matching your Google Apps Script `Code.gs`
3. Trigger a fresh deployment on Cloudflare Pages (`npm run build` outputs to `dist/`).

---

## Step 5: Verify Production Headers, SEO, & Clean Up Temporary Files
1. Visit `https://sellgst-pro.pages.dev/robots.txt` and `https://sellgst-pro.pages.dev/sitemap.xml` — confirm HTTP `200` and valid XML/directives.
2. Check security headers (CSP, HSTS, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`) via DevTools Network tab (`dist/_headers` is applied automatically by Cloudflare Pages).
3. Accept the DPDP Consent Banner on first load, visit `/admin`, check **Growth & Traffic** & **DPDP Bot & VPN Filter** tabs, and test the **1-Click Launch Mode Toggle** (`100% Free Launch Mode` ↔ `Paid Subscription Mode`).
4. **Delete** `_TEMP_COPY_FIRESTORE_RULES.txt` and `_TEMP_MANUAL_SETUP_STEPS.md` once all steps above are verified.
