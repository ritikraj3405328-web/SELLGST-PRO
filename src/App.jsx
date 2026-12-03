import React, { useEffect, useState } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import DpdpConsentBanner from './components/DpdpConsentBanner';
import UserAuthModal from './components/UserAuthModal';

import HomePage from './pages/HomePage';
import SampleReport from './pages/SampleReport';
import MarketplacePage from './pages/MarketplacePage';
import PricingPage from './pages/PricingPage';
import DashboardPage from './pages/DashboardPage';
import AdminPortal from './pages/AdminPortal';
import AuthPage from './pages/AuthPage';

import ThermalQrStudio from './tools/ThermalQrStudio';
import BulkLabelSorter from './tools/BulkLabelSorter';
import MeeshoCropper from './tools/MeeshoCropper';
import FlipkartAmazonCrop from './tools/FlipkartAmazonCrop';
import AmazonFbaStudio from './tools/AmazonFbaStudio';
import MeeshoQrStudio from './tools/MeeshoQrStudio';
import PdfToolkit from './tools/PdfToolkit';
import FinanceGstSuite from './tools/FinanceGstSuite';
import ImageSkuStudio from './tools/ImageSkuStudio';
import Gstr1FilingStudio from './tools/Gstr1FilingStudio';

import {
  getSellerProfile,
  fetchLiveSystemConfig,
  DEFAULT_SYSTEM_CONFIG,
} from './firebase/config';
import { useRouteSeo } from './utils/seoMeta';

const ACTIVE_USER_SESSION_KEY = 'sellgst_pro_active_seller_v2';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [pathname]);
  return null;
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

  // Load live Admin-configured WhatsApp number, Alert Email & UPI ID
  useEffect(() => {
    let active = true;
    fetchLiveSystemConfig()
      .then((cfg) => {
        if (active && cfg) setSystemConfig(cfg);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Sync latest seller profile & plan expiry/approval state from Firestore
  useEffect(() => {
    if (!currentUser?.userId) return;
    getSellerProfile(currentUser.userId)
      .then((fresh) => {
        if (fresh) {
          setCurrentUser(fresh);
          localStorage.setItem(ACTIVE_USER_SESSION_KEY, JSON.stringify(fresh));
        }
      })
      .catch(() => {});
  }, [currentUser?.userId]);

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
            element={<MarketplacePage onOpenAuth={handleOpenAuth} />}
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
            element={
              <DashboardPage
                currentUser={currentUser}
                systemConfig={systemConfig}
                onOpenAuth={handleOpenAuth}
                onUserUpdated={handleUserUpdated}
              />
            }
          />

          {/* Free Seller Studio Tools */}
          <Route path="/tools/thermal-qr-studio" element={<ThermalQrStudio />} />
          <Route path="/tools/bulk-label-sorter" element={<BulkLabelSorter />} />
          <Route path="/tools/meesho-cropper" element={<MeeshoCropper />} />
          <Route path="/tools/flipkart-amazon-cropper" element={<FlipkartAmazonCrop />} />
          <Route path="/tools/amazon-fba-label" element={<AmazonFbaStudio />} />
          <Route path="/tools/meesho-qr-sticker" element={<MeeshoQrStudio />} />
          <Route path="/tools/pdf-toolkit" element={<PdfToolkit />} />
          <Route path="/tools/finance-gst-suite" element={<FinanceGstSuite />} />
          <Route path="/tools/image-sku-studio" element={<ImageSkuStudio />} />
          <Route
            path="/tools/gstr1-filing"
            element={
              <Gstr1FilingStudio
                currentUser={currentUser}
                systemConfig={systemConfig}
                onOpenAuth={handleOpenAuth}
              />
            }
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
      </main>

      {!isAdminRoute && <Footer systemConfig={systemConfig} />}
      {!isAdminRoute && <DpdpConsentBanner />}

      <UserAuthModal
        isOpen={authModalState.isOpen}
        initialMode={authModalState.mode}
        gateReason={authModalState.gateReason}
        onClose={handleCloseAuth}
        onAuthSuccess={handleAuthSuccess}
      />
    </div>
  );
}
