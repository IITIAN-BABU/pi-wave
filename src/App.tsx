/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { StoreProvider, useStore } from './context/StoreContext';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { HomePage } from './components/HomePage';
import { ProductListingPage } from './components/ProductListingPage';
import { ProductDetailPage } from './components/ProductDetailPage';
import { CartPage } from './components/CartPage';
import { CheckoutPage } from './components/CheckoutPage';
import { AccountOrdersPage } from './components/AccountOrdersPage';

const AppShell: React.FC = () => {
  const { view, toast, dismissToast } = useStore();

  return (
    <div className="min-h-screen flex flex-col bg-[#EAEDED] text-[#0F1111]">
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
          <AccountOrdersPage mode="account" initialTab={view.initialTab} />
        )}
      </div>

      <Footer />

      {/* Subtle Action Feedback Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 max-w-sm bg-[#131921] text-white px-4 py-3 rounded-md shadow-xl border border-white/15 flex items-center gap-3 animate-pw-fade-in"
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
      )}
    </div>
  );
};

export default function App() {
  return (
    <StoreProvider>
      <AppShell />
    </StoreProvider>
  );
}
