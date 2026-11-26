/**
 * SellGst-Pro Colorful HTML Email Templates (Gmail & Mobile Optimized)
 * Includes:
 * 1. buildOtpEmailTemplate (6-Digit Verification OTP)
 * 2. buildWelcomeEmailTemplate (First-Time Seller Welcome + 30-Day Cycle Info)
 * 3. buildAdminLeadAlertTemplate (Instant Admin Lead Alert with Source & VPN/Bot Badge)
 * 4. buildPlanLockNoticeTemplate (30-Day Plan Expiry & Automatic Lock Notice)
 */

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function wrapEmailLayout({ accentHeaderBg, badgeText, badgeBg, badgeColor, headline, subheadline, innerHtml }) {
  const appUrl = 'https://sellgst-pro.pages.dev';
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(headline)}</title>
</head>
<body style="margin:0;padding:0;background-color:#f3f0ff;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f3f0ff;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#ffffff;border-radius:20px;overflow:hidden;border:1px solid #ddd6fe;box-shadow:0 10px 28px rgba(109,40,217,0.12);">
          
          <!-- Colorful Top Gradient Banner -->
          <tr>
            <td style="background:${accentHeaderBg};padding:28px 26px;text-align:left;">
              <div style="display:inline-block;background-color:${badgeBg};color:${badgeColor};font-size:11px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;padding:5px 12px;border-radius:999px;margin-bottom:12px;">
                ${escapeHtml(badgeText)}
              </div>
              <h1 style="margin:0;color:#ffffff;font-size:22px;line-height:1.3;font-weight:800;">
                ${escapeHtml(headline)}
              </h1>
              <p style="margin:6px 0 0 0;color:#ede9fe;font-size:13px;line-height:1.5;">
                ${escapeHtml(subheadline)}
              </p>
            </td>
          </tr>

          <!-- Main Content Body -->
          <tr>
            <td style="padding:26px;">
              ${innerHtml}
            </td>
          </tr>

          <!-- Footer Strip -->
          <tr>
            <td style="background-color:#faf8ff;border-top:1px solid #ede9fe;padding:18px 26px;text-align:center;">
              <p style="margin:0;font-size:12px;font-weight:700;color:#5b21b6;">
                SellGst-Pro • Indian eCommerce Reconciliation &amp; GSTR-1 Suite
              </p>
              <p style="margin:5px 0 0 0;font-size:11px;color:#64748b;">
                100% Browser-RAM Privacy • Zero Auto-Debit Policy • <a href="${appUrl}" style="color:#7c3aed;text-decoration:none;font-weight:700;">Open Portal</a>
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/**
 * 1. Colorful 6-Digit OTP Verification Email
 */
export function buildOtpEmailTemplate({ otp, email, expiryMinutes = 5 }) {
  const safeOtp = escapeHtml(otp);
  const safeEmail = escapeHtml(email);

  const innerHtml = `
    <p style="margin:0 0 14px 0;font-size:14px;color:#334155;line-height:1.6;">
      Namaste Seller, use the 6-digit verification code below to verify <strong style="color:#0f172a;">${safeEmail}</strong>:
    </p>

    <!-- Highlighted Purple OTP Box -->
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:18px 0;">
      <tr>
        <td align="center" style="background-color:#f5f3ff;border:2px dashed #7c3aed;border-radius:16px;padding:22px 16px;">
          <div style="font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:0.12em;color:#6d28d9;margin-bottom:6px;">
            ONE-TIME VERIFICATION CODE
          </div>
          <div style="font-family:'Courier New',Courier,monospace;font-size:34px;font-weight:900;letter-spacing:10px;color:#4c1d95;">
            ${safeOtp}
          </div>
          <div style="font-size:12px;font-weight:700;color:#059669;margin-top:8px;">
            Valid for ${expiryMinutes} minutes
          </div>
        </td>
      </tr>
    </table>

    <!-- Security Notice Box -->
    <div style="background-color:#fffbeb;border:1px solid #fde68a;border-radius:12px;padding:12px 14px;font-size:12px;color:#92400e;line-height:1.5;">
      <strong>Security Tip:</strong> SellGst-Pro never asks for your OTP or password on phone or WhatsApp. If you did not request this code, you can safely ignore this email.
    </div>
  `;

  return wrapEmailLayout({
    accentHeaderBg: 'linear-gradient(135deg,#4c1d95 0%,#7c3aed 100%)',
    badgeText: 'SELLGST-PRO VERIFIED ACCESS',
    badgeBg: '#fde68a',
    badgeColor: '#78350f',
    headline: 'Your 6-Digit Verification OTP',
    subheadline: 'Complete your secure seller verification in seconds.',
    innerHtml,
  });
}

/**
 * 2. Colorful First-Time Seller Welcome Email
 */
export function buildWelcomeEmailTemplate({ name, email, phone, planName, expiryDateStr }) {
  const safeName = escapeHtml(name || 'Super Seller');
  const safeEmail = escapeHtml(email);
  const safePhone = escapeHtml(phone || '');
  const safePlan = escapeHtml(planName || 'Starter Free (30-Day Cycle)');
  const safeExpiry = escapeHtml(expiryDateStr || '30 Days from today');

  const innerHtml = `
    <p style="margin:0 0 14px 0;font-size:14px;color:#334155;line-height:1.6;">
      Welcome aboard, <strong style="color:#0f172a;">${safeName}</strong>! Your SellGst-Pro seller workspace is now verified and active.
    </p>

    <!-- Account Summary Card -->
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:14px;margin:16px 0;">
      <tr>
        <td style="padding:16px;">
          <div style="font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:0.08em;color:#7c3aed;margin-bottom:10px;">
            YOUR ACCOUNT &amp; 30-DAY CYCLE DETAILS
          </div>
          <table role="presentation" width="100%" cellspacing="0" cellpadding="4" style="font-size:13px;color:#1e293b;">
            <tr>
              <td style="color:#64748b;font-weight:600;">Registered Email:</td>
              <td align="right" style="font-weight:700;">${safeEmail}</td>
            </tr>
            <tr>
              <td style="color:#64748b;font-weight:600;">Mobile Number:</td>
              <td align="right" style="font-weight:700;">${safePhone}</td>
            </tr>
            <tr>
              <td style="color:#64748b;font-weight:600;">Active Plan:</td>
              <td align="right" style="font-weight:800;color:#059669;">${safePlan}</td>
            </tr>
            <tr>
              <td style="color:#64748b;font-weight:600;">30-Day Auto-Lock Date:</td>
              <td align="right" style="font-weight:700;color:#b45309;">${safeExpiry}</td>
            </tr>
          </table>
        </td>
      </tr>
    </table>

    <!-- 3 Colorful Feature Pills -->
    <div style="margin:16px 0;font-size:13px;line-height:1.6;">
      <div style="padding:10px 12px;background-color:#f5f3ff;border-left:4px solid #7c3aed;border-radius:8px;margin-bottom:8px;">
        <strong style="color:#5b21b6;">1. 4-Step GSTR-1 JSON Studio:</strong> Auto-scan 20+ rules &amp; protect negative B2CS states.
      </div>
      <div style="padding:10px 12px;background-color:#ecfdf5;border-left:4px solid #059669;border-radius:8px;margin-bottom:8px;">
        <strong style="color:#065f46;">2. Colored 2-Tab Executive Excel:</strong> Export Overview + Action Plan profit reports in 1 click.
      </div>
      <div style="padding:10px 12px;background-color:#fffbeb;border-left:4px solid #d97706;border-radius:8px;">
        <strong style="color:#92400e;">3. 32 Free Browser-RAM Tools:</strong> Crop 4×6 thermal labels, FBA barcodes &amp; QR cards with zero server upload.
      </div>
    </div>

    <div style="text-align:center;margin-top:22px;">
      <a href="https://sellgst-pro.pages.dev/dashboard" style="display:inline-block;background-color:#7c3aed;color:#ffffff;font-size:13px;font-weight:800;text-decoration:none;padding:13px 26px;border-radius:12px;">
        Open Seller Dashboard &rarr;
      </a>
    </div>
  `;

  return wrapEmailLayout({
    accentHeaderBg: 'linear-gradient(135deg,#5b21b6 0%,#059669 100%)',
    badgeText: '🎉 WELCOME TO SELLGST-PRO',
    badgeBg: '#dcfce7',
    badgeColor: '#065f46',
    headline: `Welcome, ${safeName}!`,
    subheadline: 'Your 30-day Indian marketplace reconciliation & GST workspace is ready.',
    innerHtml,
  });
}

/**
 * 3. Colorful Admin Lead Alert Email (Sent to Admin on Every New Verified Signup)
 */
export function buildAdminLeadAlertTemplate({
  name,
  email,
  phone,
  source,
  isVpn,
  isBot,
  registeredAt,
}) {
  const safeName = escapeHtml(name || 'New Seller');
  const safeEmail = escapeHtml(email);
  const safePhone = escapeHtml(phone || 'N/A');
  const safeSource = escapeHtml(source || 'Others');
  const safeTime = escapeHtml(registeredAt || new Date().toLocaleString('en-IN'));

  const securityBadge = isBot
    ? '<span style="background:#fee2e2;color:#b91c1c;padding:3px 10px;border-radius:999px;font-weight:800;font-size:11px;">Bot Flagged</span>'
    : isVpn
    ? '<span style="background:#fef3c7;color:#92400e;padding:3px 10px;border-radius:999px;font-weight:800;font-size:11px;">VPN / Proxy</span>'
    : '<span style="background:#dcfce7;color:#065f46;padding:3px 10px;border-radius:999px;font-weight:800;font-size:11px;">Verified Indian Human ✓</span>';

  const innerHtml = `
    <p style="margin:0 0 14px 0;font-size:14px;color:#334155;line-height:1.5;">
      A new seller just verified their email via 6-digit OTP on <strong>SellGst-Pro</strong>:
    </p>

    <table role="presentation" width="100%" cellspacing="0" cellpadding="8" style="background-color:#f8fafc;border:1px solid #cbd5e1;border-radius:14px;font-size:13px;">
      <tr style="border-bottom:1px solid #e2e8f0;">
        <td style="color:#64748b;font-weight:700;width:38%;">Seller Name:</td>
        <td style="color:#0f172a;font-weight:800;">${safeName}</td>
      </tr>
      <tr style="border-bottom:1px solid #e2e8f0;">
        <td style="color:#64748b;font-weight:700;">Mobile (+91):</td>
        <td><a href="tel:${safePhone}" style="color:#059669;font-weight:800;text-decoration:none;">${safePhone}</a></td>
      </tr>
      <tr style="border-bottom:1px solid #e2e8f0;">
        <td style="color:#64748b;font-weight:700;">Email ID:</td>
        <td><a href="mailto:${safeEmail}" style="color:#7c3aed;font-weight:700;text-decoration:none;">${safeEmail}</a></td>
      </tr>
      <tr style="border-bottom:1px solid #e2e8f0;">
        <td style="color:#64748b;font-weight:700;">Traffic Source:</td>
        <td><span style="background:#ede9fe;color:#5b21b6;padding:3px 10px;border-radius:999px;font-weight:800;font-size:11px;">${safeSource}</span></td>
      </tr>
      <tr style="border-bottom:1px solid #e2e8f0;">
        <td style="color:#64748b;font-weight:700;">Security Check:</td>
        <td>${securityBadge}</td>
      </tr>
      <tr>
        <td style="color:#64748b;font-weight:700;">Signup Time:</td>
        <td style="color:#334155;font-weight:600;">${safeTime}</td>
      </tr>
    </table>

    <div style="text-align:center;margin-top:20px;">
      <a href="https://sellgst-pro.pages.dev/admin" style="display:inline-block;background-color:#0f172a;color:#ffffff;font-size:12px;font-weight:800;text-decoration:none;padding:12px 22px;border-radius:10px;">
        Open Admin Console &rarr;
      </a>
    </div>
  `;

  return wrapEmailLayout({
    accentHeaderBg: 'linear-gradient(135deg,#1e1b4b 0%,#6d28d9 100%)',
    badgeText: `🔥 NEW SELLER LEAD • ${safeSource.toUpperCase()}`,
    badgeBg: '#fef3c7',
    badgeColor: '#92400e',
    headline: `${safeName} (${safePhone})`,
    subheadline: `Acquired via ${safeSource} • OTP Verified Seller Account`,
    innerHtml,
  });
}

/**
 * 4. Colorful 30-Day Plan Expiry & Automatic Lock Notice Email
 */
export function buildPlanLockNoticeTemplate({ name, email, planName, lockedAtStr }) {
  const safeName = escapeHtml(name || 'Seller');
  const safeEmail = escapeHtml(email);
  const safePlan = escapeHtml(planName || '30-Day Seller Plan');
  const safeDate = escapeHtml(lockedAtStr || new Date().toLocaleDateString('en-IN'));

  const innerHtml = `
    <p style="margin:0 0 14px 0;font-size:14px;color:#334155;line-height:1.6;">
      Hi <strong style="color:#0f172a;">${safeName}</strong>, your 30-day cycle for <strong>${safePlan}</strong> (${safeEmail}) ended on <strong>${safeDate}</strong>.
    </p>

    <div style="background-color:#fef2f2;border:1px solid #fecaca;border-radius:14px;padding:16px;margin:16px 0;">
      <div style="font-size:12px;font-weight:800;color:#b91c1c;margin-bottom:6px;">
        🔒 AUTOMATIC 30-DAY LOCK ACTIVATED (ZERO AUTO-DEBIT)
      </div>
      <p style="margin:0;font-size:12px;color:#7f1d1d;line-height:1.5;">
        To protect you from surprise auto-renewals, paid GSTR-1 JSON and Executive Excel exports have been locked automatically. All 32 browser-RAM shipping label &amp; PDF tools remain free to use.
      </p>
    </div>

    <div style="text-align:center;margin-top:22px;">
      <a href="https://sellgst-pro.pages.dev/pricing" style="display:inline-block;background-color:#7c3aed;color:#ffffff;font-size:13px;font-weight:800;text-decoration:none;padding:13px 26px;border-radius:12px;">
        Renew 30-Day Plan &amp; Unlock &rarr;
      </a>
    </div>
  `;

  return wrapEmailLayout({
    accentHeaderBg: 'linear-gradient(135deg,#991b1b 0%,#dc2626 100%)',
    badgeText: '🔒 30-DAY CYCLE COMPLETED',
    badgeBg: '#fee2e2',
    badgeColor: '#991b1b',
    headline: 'Your Plan Has Auto-Locked at Day 30',
    subheadline: 'Zero auto-debit — renew anytime in 1 click to unlock exports.',
    innerHtml,
  });
}
