import React from 'react';
import { useStore } from '../context/StoreContext';
import { PiWaveLogo } from './PiWaveLogo';

export const Footer: React.FC = () => {
  const { navigateToListing, navigateToOrders, navigateToAccount, navigateHome } = useStore();

  return (
    <footer className="mt-10 text-white">
      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        className="w-full py-3.5 bg-[#37475A] hover:bg-[#485769] text-[13px] font-medium transition-colors cursor-pointer"
      >
        Back to top
      </button>

      <div className="bg-[#232F3E] border-b border-white/10">
        <div className="max-w-[1200px] mx-auto px-6 py-10 grid grid-cols-2 sm:grid-cols-4 gap-8 text-sm">
          <div>
            <h3 className="font-display font-bold text-white mb-3">Shop on Pi Wave</h3>
            <ul className="space-y-2 text-[#DDDDDD] text-xs">
              <li>
                <button type="button" onClick={() => navigateToListing({ category: 'Electronics' })} className="hover:underline cursor-pointer">
                  Electronics & Audio
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigateToListing({ category: 'Mobiles' })} className="hover:underline cursor-pointer">
                  Mobiles & Tablets
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigateToListing({ category: 'Fashion' })} className="hover:underline cursor-pointer">
                  Fashion & Everyday Carry
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigateToListing({ category: 'Home & Kitchen' })} className="hover:underline cursor-pointer">
                  Home & Kitchen
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigateToListing({ category: 'Books' })} className="hover:underline cursor-pointer">
                  Books & Literature
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-display font-bold text-white mb-3">Your Account</h3>
            <ul className="space-y-2 text-[#DDDDDD] text-xs">
              <li>
                <button type="button" onClick={() => navigateToAccount()} className="hover:underline cursor-pointer">
                  Account Profile
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigateToOrders()} className="hover:underline cursor-pointer">
                  Track Orders
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigateToListing({ dealsOnly: true })} className="hover:underline cursor-pointer">
                  Today's Deals
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigateToListing({ bestSellersOnly: true })} className="hover:underline cursor-pointer">
                  Best Sellers
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-display font-bold text-white mb-3">Customer Care</h3>
            <ul className="space-y-2 text-[#DDDDDD] text-xs">
              <li><span>Free Delivery on orders ₹499+</span></li>
              <li><span>14-Day Easy Returns & Exchanges</span></li>
              <li><span>UPI, Cards, Net Banking & COD</span></li>
              <li><span>100% Purchase Protection</span></li>
            </ul>
          </div>

          <div>
            <h3 className="font-display font-bold text-white mb-3">India Marketplace</h3>
            <ul className="space-y-2 text-[#DDDDDD] text-xs">
              <li><span>Serving 19,000+ Indian Pincodes</span></li>
              <li><span>Prices inclusive of applicable GST</span></li>
              <li><span>Currency: Indian Rupee (₹ / INR)</span></li>
              <li><span>Support: care@piwave.in</span></li>
            </ul>
          </div>
        </div>
      </div>

      <div className="bg-[#131921] py-7 px-4">
        <div className="max-w-[1200px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <button type="button" onClick={navigateHome} className="cursor-pointer">
            <PiWaveLogo variant="light" size="sm" />
          </button>
          <p className="text-xs text-[#CCCCCC] text-center sm:text-right">
            India · English · INR (₹) — © 2026 Pi Wave Retail India Pvt. Ltd.
          </p>
        </div>
      </div>
    </footer>
  );
};
