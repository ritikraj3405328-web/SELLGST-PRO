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
| `VITE_WEBHOOK_SECRET` | `KAJAL-SAANVI-9661-27` |
| `VITE_EMAIL_WEBHOOK_URL` | `https://script.google.com/macros/s/AKfycbxCJmPB_GdLiTCmMK2kaib02L3yIx4CHI-pzs0jBCblDjOxD296FqDP4bzGolUK9LlK/exec` *(your `/exec` Web App URL)* |

*(Note: `$2a$10$H9b66uXoE5ZpCtNQGl1SLOyyPxaYGln5Y3lc66ANtg9YlOzsU.UQq` is the salted bcrypt hash of your active password `Sanvi@27`. You can sign into `/admin` directly with `SAANVI-BABY` or `ritikraj3405328@gmail.com` + `Sanvi@27`.)*

---

## Step 2: Update Google Apps Script (`Code.gs`) & Deploy New Version (Fixes OTP Not Arriving)

Your live Apps Script URL is currently returning `{"ok":false,"error":"Unauthorized webhook secret"}` because `Code.gs` still has the older secret. Replace your entire `Code.gs` with the ready-to-copy code below:

```javascript
const WEBHOOK_SECRET = 'KAJAL-SAANVI-9661-27';

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet() {
  return jsonResponse({ ok: true, service: 'SellGst-Pro Gmail Relay Active' });
}

function doPost(e) {
  try {
    const raw = (e && e.postData && e.postData.contents) ? String(e.postData.contents) : '';
    const data = raw ? JSON.parse(raw) : {};
    const incomingSecret = String(data.secret || data.secretKey || '').trim();

    if (!incomingSecret || incomingSecret !== WEBHOOK_SECRET) {
      return jsonResponse({ ok: false, error: 'Unauthorized webhook secret' });
    }

    const to = String(data.to || '').trim();
    const subject = String(data.subject || 'SellGst-Pro Notification').trim();
    const htmlBody = String(data.htmlBody || '');

    if (!to || to.indexOf('@') === -1) {
      return jsonResponse({ ok: false, error: 'Invalid recipient email address' });
    }

    MailApp.sendEmail({
      to: to,
      subject: subject,
      htmlBody: htmlBody,
      name: 'SellGst-Pro Security',
    });

    return jsonResponse({ ok: true, delivered: true });
  } catch (err) {
    return jsonResponse({ ok: false, error: err && err.message ? err.message : String(err) });
  }
}
```

### Important: Deploy as a **New Version** (Not just Save!)
1. Open [Google Apps Script](https://script.google.com/) → open your SellGst-Pro email project → paste the `Code.gs` above and click **Save** (Ctrl+S).
2. Click **Deploy → Manage deployments**.
3. Click the **Edit (pencil icon)** next to your active Web App deployment.
4. Change **Version** from current version to **New version**.
5. Make sure **Execute as** = **Me (`ritikraj3405328@gmail.com`)** and **Who has access** = **Anyone**.
6. Click **Deploy** (if the `/exec` URL changes, update `VITE_EMAIL_WEBHOOK_URL` in Cloudflare Pages; if it stays the same, no URL edit needed).

---

## Step 3: Publish Updated Firestore Security Rules (One Copy-Paste)

Your active Firebase Auth account for `ritikraj3405328@gmail.com` is already set in the rules with UID **`aUZICO903Md2t9LkhRdBmliXyvu1`**.

1. Open [Firebase Console](https://console.firebase.google.com/) → **`sellgstpro` → Firestore Database → Rules**.
2. Open **`_TEMP_COPY_FIRESTORE_RULES.txt`** from the repo root, **Select All → Copy → Paste** into Firebase Rules, and click **Publish**.

---

## Step 4: Verify Login & Delete Both Temporary Files

1. Push these changes to GitHub (Cloudflare Pages will auto-deploy).
2. Open `https://sellgst-pro.pages.dev/admin` and sign in using:
   - **Username / Email**: `SAANVI-BABY` or `ritikraj3405328@gmail.com`
   - **Password**: `Sanvi@27`
   - **Math Quiz + 6-Digit Gmail OTP** (or **Firebase Master Recovery** fallback right on the OTP screen if Gmail is ever delayed).
3. Confirm OTP arrives in Gmail & Firebase Cloud Sync shows Connected, then **delete `_TEMP_MANUAL_SETUP_STEPS.md` and `_TEMP_COPY_FIRESTORE_RULES.txt` from GitHub**.

---

## Reference Summary (For Future Apps)
- **Active Master Admin Email**: `ritikraj3405328@gmail.com`
- **Active Firebase Auth UID**: `aUZICO903Md2t9LkhRdBmliXyvu1`
- **Active Admin Username (`VITE_ADMIN_USERNAME`)**: `SAANVI-BABY`
- **Active Admin / Firebase Auth Password**: `Sanvi@27`
- **Bcrypt Hash (`VITE_ADMIN_PASSWORD_HASH`)**: `$2a$10$H9b66uXoE5ZpCtNQGl1SLOyyPxaYGln5Y3lc66ANtg9YlOzsU.UQq`
- **Webhook Secret (`VITE_WEBHOOK_SECRET`)**: `KAJAL-SAANVI-9661-27`
- **Keep Fixed (Do Not Rotate)**: `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`
