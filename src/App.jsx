import React, { Suspense, lazy, useEffect, useState } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import DpdpConsentBanner from './components/DpdpConsentBanner';
import UserAuthModal from './components/UserAuthModal';
import PaidToolGate from './components/PaidToolGate';
import HomePage from './pages/HomePage';

import {
  getAuthoritativeSellerProfile,
  fetchLiveSystemConfig,
  syncTrustedServerClock,
  DEFAULT_SYSTEM_CONFIG,
} from './firebase/config';
import { useRouteSeo } from './utils/seoMeta';

// Code-split secondary pages & heavy tools so landing page loads instantaneously
const SampleReport = lazy(() => import('./pages/SampleReport'));
const MarketplacePage = lazy(() => import('./pages/MarketplacePage'));
const PricingPage = lazy(() => import('./pages/PricingPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const AdminPortal = lazy(() => import('./pages/AdminPortal'));
const AuthPage = lazy(() => import('./pages/AuthPage'));

const ThermalQrStudio = lazy(() => import('./tools/ThermalQrStudio'));
const BulkLabelSorter = lazy(() => import('./tools/BulkLabelSorter'));
const MeeshoCropper = lazy(() => import('./tools/MeeshoCropper'));
const FlipkartAmazonCrop = lazy(() => import('./tools/FlipkartAmazonCrop'));
const AmazonFbaStudio = lazy(() => import('./tools/AmazonFbaStudio'));
const MeeshoQrStudio = lazy(() => import('./tools/MeeshoQrStudio'));
const PdfToolkit = lazy(() => import('./tools/PdfToolkit'));
const FinanceGstSuite = lazy(() => import('./tools/FinanceGstSuite'));
const ImageSkuStudio = lazy(() => import('./tools/ImageSkuStudio'));
const Gstr1FilingStudio = lazy(() => import('./tools/Gstr1FilingStudio'));

const ACTIVE_USER_SESSION_KEY = 'sellgst_pro_active_seller_v2';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [pathname]);
  return null;
}

function PageLoader() {
  return (
    <div className="min-h-[55vh] flex flex-col items-center justify-center gap-3 px-4">
      <div className="w-9 h-9 rounded-full border-3 border-purple-200 border-t-purple-600 animate-spin" />
      <p className="text-xs font-bold text-slate-500">Loading workspace...</p>
    </div>
  );
}

export default function App() {
  useRouteSeo();
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith('/admin');

  const [systemConfig, setSystemConfig] = useState(DEFAULT_SYSTEM_CONFIG);

  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem(ACTIVE_USER_SESSION_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [authModalState, setAuthModalState] = useState({
    isOpen: false,
    mode: 'signup',
    gateReason: '',
  });

  // Load live Admin-configured Free/Paid Mode, WhatsApp, Alert Email & sync server clock
  useEffect(() => {
    let active = true;
    syncTrustedServerClock().catch(() => {});
    fetchLiveSystemConfig()
      .then((cfg) => {
        if (active && cfg) setSystemConfig(cfg);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Authoritative Firestore server verification so plan expiry & locks cannot be bypassed locally
  useEffect(() => {
    if (!currentUser?.userId) return;
    getAuthoritativeSellerProfile(currentUser.userId)
      .then((fresh) => {
        if (fresh) {
          setCurrentUser(fresh);
          localStorage.setItem(ACTIVE_USER_SESSION_KEY, JSON.stringify(fresh));
        }
      })
      .catch(() => {});
  }, [currentUser?.userId]);

  // Idle background prefetch of most-visited seller tools after first paint
  useEffect(() => {
    const timer = setTimeout(() => {
      import('./pages/SampleReport').catch(() => {});
      import('./tools/Gstr1FilingStudio').catch(() => {});
      import('./pages/DashboardPage').catch(() => {});
    }, 1500);
    return () => clearTimeout(timer);
  }, []);

  const handleOpenAuth = (mode = 'signup', gateReason = '') => {
    setAuthModalState({
      isOpen: true,
      mode,
      gateReason,
    });
  };

  const handleCloseAuth = () => {
    setAuthModalState((prev) => ({ ...prev, isOpen: false }));
  };

  const handleAuthSuccess = (sellerProfile) => {
    setCurrentUser(sellerProfile);
    localStorage.setItem(ACTIVE_USER_SESSION_KEY, JSON.stringify(sellerProfile));
  };

  const handleUserUpdated = (updatedProfile) => {
    setCurrentUser(updatedProfile);
    localStorage.setItem(ACTIVE_USER_SESSION_KEY, JSON.stringify(updatedProfile));
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem(ACTIVE_USER_SESSION_KEY);
  };

  const withPaidGate = (featureTitle, element) => (
    <PaidToolGate
      currentUser={currentUser}
      systemConfig={systemConfig}
      onOpenAuth={handleOpenAuth}
      onUserUpdated={handleUserUpdated}
      featureTitle={featureTitle}
    >
      {element}
    </PaidToolGate>
  );

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900 overflow-x-hidden">
      <ScrollToTop />

      {!isAdminRoute && (
        <Navbar
          currentUser={currentUser}
          systemConfig={systemConfig}
          onOpenAuth={handleOpenAuth}
          onLogout={handleLogout}
        />
      )}

      <main className="flex-1 w-full">
        <Suspense fallback={<PageLoader />}>
          <Routes>
            {/* Core Public & Seller Pages */}
            <Route
              path="/"
              element={<HomePage onOpenAuth={handleOpenAuth} systemConfig={systemConfig} />}
            />
            <Route
              path="/login"
              element={
                <AuthPage
                  defaultMode="login"
                  currentUser={currentUser}
                  systemConfig={systemConfig}
                  onAuthSuccess={handleAuthSuccess}
                />
              }
            />
            <Route
              path="/signup"
              element={
                <AuthPage
                  defaultMode="signup"
                  currentUser={currentUser}
                  systemConfig={systemConfig}
                  onAuthSuccess={handleAuthSuccess}
                />
              }
            />
            <Route
              path="/sample-report"
              element={
                <SampleReport
                  currentUser={currentUser}
                  systemConfig={systemConfig}
                  onOpenAuth={handleOpenAuth}
                />
              }
            />
            <Route
              path="/marketplace/:marketplaceId"
              element={<MarketplacePage onOpenAuth={handleOpenAuth} systemConfig={systemConfig} />}
            />
            <Route
              path="/pricing"
              element={
                <PricingPage
                  currentUser={currentUser}
                  systemConfig={systemConfig}
                  onOpenAuth={handleOpenAuth}
                  onUserUpdated={handleUserUpdated}
                />
              }
            />
            <Route
              path="/dashboard"
              element={withPaidGate(
                'Seller Reconciliation Dashboard',
                <DashboardPage
                  currentUser={currentUser}
                  systemConfig={systemConfig}
                  onOpenAuth={handleOpenAuth}
                  onUserUpdated={handleUserUpdated}
                />
              )}
            />

            {/* Seller Studio Tools (Free in Launch Mode; strictly locked via Firebase in Paid Mode) */}
            <Route
              path="/tools/thermal-qr-studio"
              element={withPaidGate('4x6 Thermal & QR Studio', <ThermalQrStudio />)}
            />
            <Route
              path="/tools/bulk-label-sorter"
              element={withPaidGate('Bulk Label Sorter', <BulkLabelSorter />)}
            />
            <Route
              path="/tools/meesho-cropper"
              element={withPaidGate('Meesho Label Cropper', <MeeshoCropper />)}
            />
            <Route
              path="/tools/flipkart-amazon-cropper"
              element={withPaidGate('Flipkart & Amazon Cropper', <FlipkartAmazonCrop />)}
            />
            <Route
              path="/tools/amazon-fba-label"
              element={withPaidGate('Amazon FBA Label Studio', <AmazonFbaStudio />)}
            />
            <Route
              path="/tools/meesho-qr-sticker"
              element={withPaidGate('Meesho QR Sticker Studio', <MeeshoQrStudio />)}
            />
            <Route
              path="/tools/pdf-toolkit"
              element={withPaidGate('15-in-1 PDF Toolkit', <PdfToolkit />)}
            />
            <Route
              path="/tools/finance-gst-suite"
              element={withPaidGate('Profit Margin & GST Suite', <FinanceGstSuite />)}
            />
            <Route
              path="/tools/image-sku-studio"
              element={withPaidGate('Image & SKU Barcode Studio', <ImageSkuStudio />)}
            />
            <Route
              path="/tools/gstr1-filing"
              element={withPaidGate(
                'GSTR-1 & GSTR-3B Filing Studio',
                <Gstr1FilingStudio
                  currentUser={currentUser}
                  systemConfig={systemConfig}
                  onOpenAuth={handleOpenAuth}
                />
              )}
            />

            {/* 4-Layer Protected Admin Console */}
            <Route
              path="/admin"
              element={
                <AdminPortal
                  systemConfig={systemConfig}
                  onSystemConfigUpdated={setSystemConfig}
                />
              }
            />

            {/* Fallback Route */}
            <Route
              path="*"
              element={<HomePage onOpenAuth={handleOpenAuth} systemConfig={systemConfig} />}
            />
          </Routes>
        </Suspense>
      </main>

      {!isAdminRoute && <Footer systemConfig={systemConfig} />}
      {!isAdminRoute && <DpdpConsentBanner />}

      <UserAuthModal
        isOpen={authModalState.isOpen}
        initialMode={authModalState.mode}
        gateReason={authModalState.gateReason}
        systemConfig={systemConfig}
        onClose={handleCloseAuth}
        onAuthSuccess={handleAuthSuccess}
      />
    </div>
  );
}
