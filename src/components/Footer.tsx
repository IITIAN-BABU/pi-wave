import React from 'react';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../utils/format';
import { PiWaveLogo } from './PiWaveLogo';

export const Footer: React.FC = () => {
  const {
    navigateToListing,
    navigateToOrders,
    navigateToAccount,
    navigateHome,
    storeSettings,
    storeCategories,
  } = useStore();

  const activeCategories = storeCategories.filter((c) => c.active);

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
            <h3 className="font-display font-bold text-white mb-3">
              Shop on {storeSettings.brandName}
            </h3>
            <ul className="space-y-2 text-[#DDDDDD] text-xs">
              {activeCategories.slice(0, 6).map((cat) => (
                <li key={cat.id}>
                  <button
                    type="button"
                    onClick={() => navigateToListing({ category: cat.name })}
                    className="hover:underline cursor-pointer text-left"
                  >
                    {cat.name}
                  </button>
                </li>
              ))}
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
                  Today&apos;s Deals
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
              <li>
                <span>
                  {storeSettings.freeDeliveryThreshold > 0
                    ? `Free Delivery on orders ${formatINR(storeSettings.freeDeliveryThreshold)}+`
                    : 'Free Delivery on all orders'}
                </span>
              </li>
              <li><span>14-Day Easy Returns &amp; Exchanges</span></li>
              <li><span>UPI, Cards, Net Banking &amp; COD</span></li>
              <li><span>100% Purchase Protection</span></li>
            </ul>
          </div>

          <div>
            <h3 className="font-display font-bold text-white mb-3">India Marketplace</h3>
            <ul className="space-y-2 text-[#DDDDDD] text-xs">
              <li><span>Serving 19,000+ Indian Pincodes</span></li>
              <li><span>Prices inclusive of applicable GST</span></li>
              {storeSettings.supportEmail && (
                <li><span>Email: {storeSettings.supportEmail}</span></li>
              )}
              {storeSettings.supportPhone && (
                <li className="tabular-nums"><span>Phone: {storeSettings.supportPhone}</span></li>
              )}
            </ul>
          </div>
        </div>
      </div>

      <div className="bg-[#131921] py-7 px-4">
        <div className="max-w-[1200px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <button type="button" onClick={navigateHome} className="cursor-pointer">
            <PiWaveLogo variant="light" size="sm" brandName={storeSettings.brandName} />
          </button>
          <p className="text-xs text-[#CCCCCC] text-center sm:text-right">
            India · English · INR (₹) — © 2026 {storeSettings.brandName} Retail India Pvt. Ltd.
          </p>
        </div>
      </div>
    </footer>
  );
};
