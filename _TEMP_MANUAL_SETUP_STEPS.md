# SellGst-Pro — Ready-to-Copy Setup Guide (Updated UID & Password)

> **QUICK CLEANUP NOTE**: Copy the ready values below into **Cloudflare Pages** and **Firebase Rules**, test `/admin`, and then **DELETE `_TEMP_MANUAL_SETUP_STEPS.md` and `_TEMP_COPY_FIRESTORE_RULES.txt` from GitHub**.
>
> Zero passwords or plaintext secrets are hardcoded in `src/`, `index.html`, or compiled `dist/`.

---

## Step 1: Ready-to-Copy Cloudflare Pages Environment Variables

Open **Cloudflare Dashboard → Workers & Pages → `sellgst-pro` → Settings → Environment variables** (Production + Preview) and copy-paste these exact values:

| Variable Name | Ready-to-Copy Value |
|---|---|
| `VITE_ADMIN_USERNAME` | `SAANVI-BABY` |
| `VITE_ADMIN_PASSWORD_HASH` | `$2a$10$H9b66uXoE5ZpCtNQGl1SLOyyPxaYGln5Y3lc66ANtg9YlOzsU.UQq` |
| `VITE_ADMIN_ALERT_EMAIL` | `ritikraj3405328@gmail.com` |
| `VITE_SUPPORT_WHATSAPP` | `919661692365` |
| `VITE_WEBHOOK_SECRET` | `KAJAL-SAANVI-9661-27` *(optional upgrade — update same in Apps Script `Code.gs` if changed)* |

*(Note: `$2a$10$H9b66uXoE5ZpCtNQGl1SLOyyPxaYGln5Y3lc66ANtg9YlOzsU.UQq` is the salted bcrypt hash of your active password `Sanvi@27`. You can also sign into `/admin` directly with email `ritikraj3405328@gmail.com` or `SAANVI-BABY` + `Sanvi@27`.)*

---

## Step 2: Publish Updated Firestore Security Rules (One Copy-Paste)

Your active Firebase Auth account for `ritikraj3405328@gmail.com` is already set in the rules with UID **`aUZICO903Md2t9LkhRdBmliXyvu1`**.

1. Open [Firebase Console](https://console.firebase.google.com/) → **`sellgstpro` → Firestore Database → Rules**.
2. Open **`_TEMP_COPY_FIRESTORE_RULES.txt`** from the repo root, **Select All → Copy → Paste** into Firebase Rules, and click **Publish**.

---

## Step 3: Verify Login & Delete Both Temporary Files

1. Trigger **Retry deployment** in Cloudflare Pages after saving the env vars above.
2. Open `https://sellgst-pro.pages.dev/admin` and sign in using:
   - **Username / Email**: `SAANVI-BABY` or `ritikraj3405328@gmail.com`
   - **Password**: `Sanvi@27`
   - **Math Quiz + 6-Digit Gmail OTP**
3. Confirm everything loads & Firebase Cloud Sync shows Connected, then **delete `_TEMP_MANUAL_SETUP_STEPS.md` and `_TEMP_COPY_FIRESTORE_RULES.txt` from GitHub**.

---

## Reference Summary (For Future Apps)
- **Active Master Admin Email**: `ritikraj3405328@gmail.com`
- **Active Firebase Auth UID**: `aUZICO903Md2t9LkhRdBmliXyvu1`
- **Active Admin Username (`VITE_ADMIN_USERNAME`)**: `SAANVI-BABY`
- **Active Admin / Firebase Auth Password**: `Sanvi@27`
- **Bcrypt Hash (`VITE_ADMIN_PASSWORD_HASH`)**: `$2a$10$H9b66uXoE5ZpCtNQGl1SLOyyPxaYGln5Y3lc66ANtg9YlOzsU.UQq`
- **Keep Fixed (Do Not Rotate)**: `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`
