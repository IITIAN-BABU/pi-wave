/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { CheckCircle2, Mail, Phone, Wrench, X } from 'lucide-react';
import { StoreProvider, useStore } from './context/StoreContext';
import { PWAInstallProvider } from './context/PWAInstallContext';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { HomePage } from './components/HomePage';
import { ProductListingPage } from './components/ProductListingPage';
import { ProductDetailPage } from './components/ProductDetailPage';
import { CartPage } from './components/CartPage';
import { CheckoutPage } from './components/CheckoutPage';
import { AccountOrdersPage } from './components/AccountOrdersPage';
import { AdminPanel } from './components/admin/AdminPanel';
import { PiWaveLogo } from './components/PiWaveLogo';
import { MobileInstallBanner } from './components/PWAInstallUI';

const ToastBanner: React.FC = () => {
  const { toast, dismissToast } = useStore();
  if (!toast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 md:bottom-5 right-4 sm:right-5 z-[60] max-w-sm bg-[#131921] text-white px-4 py-3 rounded-md shadow-xl border border-white/15 flex items-center gap-3 animate-pw-fade-in"
    >
      <CheckCircle2 size={18} className="text-[#FF9900] shrink-0" />
      <span className="text-xs sm:text-sm leading-snug flex-1">{toast.text}</span>
      {toast.actionLabel && toast.onAction && (
        <button
          type="button"
          onClick={() => {
            toast.onAction?.();
            dismissToast();
          }}
          className="text-xs font-bold text-[#F3A847] hover:underline whitespace-nowrap cursor-pointer"
        >
          {toast.actionLabel}
        </button>
      )}
      <button
        type="button"
        onClick={dismissToast}
        aria-label="Dismiss notification"
        className="text-white/60 hover:text-white cursor-pointer"
      >
        <X size={15} />
      </button>
    </div>
  );
};

const AppShell: React.FC = () => {
  const { view, isAdmin, storeSettings, navigateToAccount } = useStore();

  if (view.name === 'admin') {
    return (
      <>
        <AdminPanel />
        <ToastBanner />
      </>
    );
  }

  if (storeSettings.maintenanceMode && !isAdmin && view.name !== 'account') {
    return (
      <div className="min-h-screen bg-[#EAEDED] flex flex-col items-center justify-center p-6 text-[#0F1111]">
        <div className="max-w-md w-full bg-white border border-[#D5D9D9] rounded-lg shadow-sm overflow-hidden text-center">
          <div className="bg-[#131921] px-6 py-5 flex justify-center">
            <PiWaveLogo variant="light" size="md" brandName={storeSettings.brandName} />
          </div>
          <div className="p-7 space-y-4">
            <div className="w-12 h-12 mx-auto rounded-full bg-[#FFF8EB] text-[#FF9900] flex items-center justify-center">
              <Wrench size={22} />
            </div>
            <h1 className="font-display text-xl font-bold text-[#131921]">
              We&apos;ll be right back
            </h1>
            <p className="text-sm text-[#565959] leading-relaxed">
              {storeSettings.brandName} is temporarily paused for scheduled updates. Thank you for your patience.
            </p>
            {(storeSettings.supportEmail || storeSettings.supportPhone) && (
              <div className="pt-3 border-t border-[#EAEDED] space-y-1.5 text-xs text-[#565959]">
                {storeSettings.supportEmail && (
                  <p className="inline-flex items-center justify-center gap-1.5 w-full">
                    <Mail size={13} className="text-[#007185]" /> {storeSettings.supportEmail}
                  </p>
                )}
                {storeSettings.supportPhone && (
                  <p className="inline-flex items-center justify-center gap-1.5 w-full tabular-nums">
                    <Phone size={13} className="text-[#007185]" /> {storeSettings.supportPhone}
                  </p>
                )}
              </div>
            )}
            <div className="pt-2">
              <button
                type="button"
                onClick={() => navigateToAccount('signin')}
                className="text-xs font-semibold text-[#007185] hover:text-[#C7511F] hover:underline cursor-pointer"
              >
                Admin Sign In
              </button>
            </div>
          </div>
        </div>
        <ToastBanner />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#EAEDED] text-[#0F1111] overflow-x-clip">
      <Header />

      <div className="flex-1">
        {view.name === 'home' && <HomePage />}
        {view.name === 'listing' && <ProductListingPage />}
        {view.name === 'product' && <ProductDetailPage productId={view.productId} />}
        {view.name === 'cart' && <CartPage />}
        {view.name === 'checkout' && <CheckoutPage />}
        {view.name === 'orders' && (
          <AccountOrdersPage mode="orders" highlightedOrderId={view.highlightedOrderId} />
        )}
        {view.name === 'account' && (
          <AccountOrdersPage
            mode="account"
            initialTab={view.initialTab}
            initialSection={view.section}
          />
        )}
      </div>

      <Footer />
      <MobileInstallBanner />
      <ToastBanner />
    </div>
  );
};

export default function App() {
  return (
    <PWAInstallProvider>
      <StoreProvider>
        <AppShell />
      </StoreProvider>
    </PWAInstallProvider>
  );
}
