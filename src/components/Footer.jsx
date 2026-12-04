import React from 'react';
import { Link } from 'react-router-dom';
import { MessageCircle, ShieldCheck, ArrowUpRight, Lock, Mail } from 'lucide-react';
import { MARKETPLACES_LIST } from '../data/mockAnalytics';
import { DEFAULT_SYSTEM_CONFIG } from '../firebase/config';

export default function Footer({ systemConfig }) {
  const activeCfg = { ...DEFAULT_SYSTEM_CONFIG, ...(systemConfig || {}) };
  const isFreeLaunch = activeCfg.isFreeLaunchMode !== false;
  const whatsappNumber = String(activeCfg.supportWhatsapp || '919661692365').replace(/\D/g, '');
  const supportEmail = activeCfg.supportEmail || 'ritikraj3405328@gmail.com';
  const whatsappHref = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
    'Hi SellGst-Pro Team, I need help with seller reconciliation & GST filing.'
  )}`;

  return (
    <>
      <footer className="bg-white border-t border-slate-200 mt-16 w-full">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {/* Column 1: Brand & Live WhatsApp Support */}
            <div className="space-y-4">
              <Link to="/" className="inline-flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-purple-600 to-purple-800 text-white flex items-center justify-center font-display font-extrabold text-lg">
                  S
                </div>
                <span className="font-display font-extrabold text-xl text-slate-900">
                  SellGst<span className="text-purple-600">-Pro</span>
                </span>
              </Link>

              <p className="text-xs text-slate-600 leading-relaxed">
                Automated marketplace payment reconciliation, GSTR-1 &amp; GSTR-3B filing studio, and 32+ browser-RAM shipping label &amp; PDF utilities built for Indian eCommerce sellers.
              </p>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition"
                >
                  <MessageCircle className="w-4 h-4" />
                  WhatsApp Support (+{whatsappNumber})
                </a>
              </div>

              <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-purple-700 bg-purple-50 border border-purple-100 px-2.5 py-1 rounded-lg">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" /> 100% Browser RAM • Zero File Upload
              </div>
            </div>

            {/* Column 2: 8 Marketplaces */}
            <div>
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 mb-3.5">
                Marketplaces (8+)
              </h3>
              <ul className="space-y-2 text-xs text-slate-600">
                {MARKETPLACES_LIST.map((mp) => (
                  <li key={mp.id}>
                    <Link
                      to={`/marketplace/${mp.id}`}
                      className="hover:text-purple-700 transition inline-flex items-center gap-1"
                    >
                      <span>{mp.name} Reconciliation</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Column 3: Free Seller Studio Tools */}
            <div>
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 mb-3.5">
                Free Seller Studio Tools
              </h3>
              <ul className="space-y-2 text-xs text-slate-600">
                <li>
                  <Link
                    to="/tools/gstr1-filing"
                    className="hover:text-purple-700 transition font-semibold text-purple-700"
                  >
                    GSTR-1 &amp; GSTR-3B JSON Filing Studio
                  </Link>
                </li>
                <li>
                  <Link to="/tools/thermal-qr-studio" className="hover:text-purple-700 transition">
                    4x6 Thermal + Thank You QR Studio
                  </Link>
                </li>
                <li>
                  <Link to="/tools/bulk-label-sorter" className="hover:text-purple-700 transition">
                    Bulk Label Sorter (4/6/9 per A4)
                  </Link>
                </li>
                <li>
                  <Link to="/tools/meesho-cropper" className="hover:text-purple-700 transition">
                    Meesho Label Sorter &amp; Cropper
                  </Link>
                </li>
                <li>
                  <Link
                    to="/tools/flipkart-amazon-cropper"
                    className="hover:text-purple-700 transition"
                  >
                    Flipkart, Amazon &amp; Blinkit Cropper
                  </Link>
                </li>
                <li>
                  <Link to="/tools/pdf-toolkit" className="hover:text-purple-700 transition">
                    15-in-1 Seller PDF Toolkit
                  </Link>
                </li>
                <li>
                  <Link to="/tools/finance-gst-suite" className="hover:text-purple-700 transition">
                    Profit Margin, GST &amp; HSN Suite
                  </Link>
                </li>
                <li>
                  <Link to="/tools/image-sku-studio" className="hover:text-purple-700 transition">
                    Image Watermark, QR &amp; SKU Maker
                  </Link>
                </li>
              </ul>
            </div>

            {/* Column 4: Platform & Live Contact */}
            <div>
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 mb-3.5">
                Platform &amp; Support
              </h3>
              <ul className="space-y-2 text-xs text-slate-600">
                <li>
                  <Link
                    to="/sample-report"
                    className="hover:text-purple-700 transition inline-flex items-center gap-1"
                  >
                    Live Sample Report <ArrowUpRight className="w-3 h-3" />
                  </Link>
                </li>
                {!isFreeLaunch && (
                  <li>
                    <Link to="/pricing" className="hover:text-purple-700 transition">
                      30-Day &amp; 365-Day Pricing
                    </Link>
                  </li>
                )}
                <li>
                  <Link to="/dashboard" className="hover:text-purple-700 transition">
                    Seller Reconciliation Dashboard
                  </Link>
                </li>
                <li className="pt-1 text-slate-500 break-all">
                  <a
                    href={`mailto:${supportEmail}`}
                    className="inline-flex items-center gap-1.5 font-semibold text-slate-700 hover:text-purple-700"
                  >
                    <Mail className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                    <span>{supportEmail}</span>
                  </a>
                </li>
                {!isFreeLaunch && (
                  <li className="text-slate-500">
                    Billing Policy:{' '}
                    <span className="font-semibold text-slate-700">Auto-Lock at Expiry</span>
                  </li>
                )}
              </ul>
            </div>
          </div>

          {/* Bottom Copyright & DPDP Compliance Bar */}
          <div className="mt-10 pt-6 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-slate-500">
            <p>© {new Date().getFullYear()} SellGst-Pro. Built in India for Indian eCommerce Sellers.</p>
            <div className="flex flex-wrap items-center justify-center gap-4">
              <button
                type="button"
                onClick={() => window.dispatchEvent(new Event('sellgst-open-dpdp'))}
                className="inline-flex items-center gap-1 text-slate-600 hover:text-purple-700 font-semibold transition"
              >
                <Lock className="w-3 h-3 text-purple-600" aria-hidden="true" /> DPDP Act 2023 Preferences
              </button>
              <span>Salted Hash + OTP Auth</span>
              <span>Zero Server File Storage</span>
            </div>
          </div>
        </div>
      </footer>

      {/* Floating Green WhatsApp Support Bubble */}
      <a
        href={whatsappHref}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="WhatsApp Support"
        className="fixed bottom-4 right-4 z-30 inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-extrabold shadow-lg shadow-emerald-600/30 transition transform hover:scale-105"
      >
        <MessageCircle className="w-4 h-4 fill-current" />
        <span>Get Help!</span>
      </a>
    </>
  );
}
