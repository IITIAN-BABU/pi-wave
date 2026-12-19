import React, { useEffect, useState } from 'react';
import { Loader2, Save } from 'lucide-react';
import { doc, setDoc } from 'firebase/firestore';
import { db } from '../../firebase';
import { stripUndefined } from '../../data/defaults';
import { useStore } from '../../context/StoreContext';

export const AdminSettings: React.FC = () => {
  const { storeSettings, showToast } = useStore();
  const [brandName, setBrandName] = useState(storeSettings.brandName);
  const [announcementBar, setAnnouncementBar] = useState(
    storeSettings.announcementBar
  );
  const [deliveryFee, setDeliveryFee] = useState(String(storeSettings.deliveryFee));
  const [freeDeliveryThreshold, setFreeDeliveryThreshold] = useState(
    String(storeSettings.freeDeliveryThreshold)
  );
  const [supportPhone, setSupportPhone] = useState(storeSettings.supportPhone);
  const [supportEmail, setSupportEmail] = useState(storeSettings.supportEmail);
  const [bannerAutoSlideSeconds, setBannerAutoSlideSeconds] = useState(
    String(storeSettings.bannerAutoSlideSeconds)
  );
  const [maintenanceMode, setMaintenanceMode] = useState(
    storeSettings.maintenanceMode
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setBrandName(storeSettings.brandName);
    setAnnouncementBar(storeSettings.announcementBar);
    setDeliveryFee(String(storeSettings.deliveryFee));
    setFreeDeliveryThreshold(String(storeSettings.freeDeliveryThreshold));
    setSupportPhone(storeSettings.supportPhone);
    setSupportEmail(storeSettings.supportEmail);
    setBannerAutoSlideSeconds(String(storeSettings.bannerAutoSlideSeconds));
    setMaintenanceMode(storeSettings.maintenanceMode);
  }, [storeSettings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await setDoc(
        doc(db, 'settings', 'store'),
        stripUndefined({
          brandName: brandName.trim() || 'Pi Wave',
          announcementBar: announcementBar.trim(),
          deliveryFee: Math.max(0, Number(deliveryFee) || 0),
          freeDeliveryThreshold: Math.max(0, Number(freeDeliveryThreshold) || 0),
          supportPhone: supportPhone.trim(),
          supportEmail: supportEmail.trim(),
          bannerAutoSlideSeconds: Math.max(
            2,
            Math.min(20, Number(bannerAutoSlideSeconds) || 5.5)
          ),
          maintenanceMode,
        }),
        { merge: true }
      );
      showToast('Store settings saved to Firestore');
    } catch (err) {
      console.error('Save settings failed:', err);
      showToast('Could not save store settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl animate-pw-fade-in">
      <form
        onSubmit={handleSave}
        className="bg-white border border-[#E2E8F0] rounded-lg p-6 space-y-5 text-xs"
      >
        <div className="border-b border-[#E2E8F0] pb-3">
          <h2 className="font-display text-base font-bold text-[#131921]">
            Global Store Settings
          </h2>
          <p className="text-[#64748B] mt-0.5">
            Changes sync live to your storefront header, footer, cart, and checkout.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-bold text-[#131921] mb-1">Brand Name</label>
            <input
              type="text"
              required
              value={brandName}
              onChange={(e) => setBrandName(e.target.value)}
              className="w-full px-3 py-2 border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#FF9900]"
            />
          </div>
          <div>
            <label className="block font-bold text-[#131921] mb-1">
              Banner Auto-Slide (seconds)
            </label>
            <input
              type="number"
              min={2}
              max={20}
              step={0.5}
              value={bannerAutoSlideSeconds}
              onChange={(e) => setBannerAutoSlideSeconds(e.target.value)}
              className="w-full px-3 py-2 border border-[#CBD5E1] rounded-md tabular-nums focus:outline-none focus:ring-2 focus:ring-[#FF9900]"
            />
          </div>
        </div>

        <div>
          <label className="block font-bold text-[#131921] mb-1">
            Announcement / Offer Bar Text (leave blank to hide)
          </label>
          <input
            type="text"
            value={announcementBar}
            onChange={(e) => setAnnouncementBar(e.target.value)}
            placeholder="e.g., Festive Sale Live: Use PIWAVE10 for 10% off!"
            className="w-full px-3 py-2 border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#FF9900]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-bold text-[#131921] mb-1">
              Standard Delivery Fee (₹)
            </label>
            <input
              type="number"
              min={0}
              value={deliveryFee}
              onChange={(e) => setDeliveryFee(e.target.value)}
              className="w-full px-3 py-2 border border-[#CBD5E1] rounded-md tabular-nums focus:outline-none focus:ring-2 focus:ring-[#FF9900]"
            />
          </div>
          <div>
            <label className="block font-bold text-[#131921] mb-1">
              Free Delivery Threshold (₹)
            </label>
            <input
              type="number"
              min={0}
              value={freeDeliveryThreshold}
              onChange={(e) => setFreeDeliveryThreshold(e.target.value)}
              className="w-full px-3 py-2 border border-[#CBD5E1] rounded-md tabular-nums focus:outline-none focus:ring-2 focus:ring-[#FF9900]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-bold text-[#131921] mb-1">Support Phone</label>
            <input
              type="text"
              value={supportPhone}
              onChange={(e) => setSupportPhone(e.target.value)}
              className="w-full px-3 py-2 border border-[#CBD5E1] rounded-md tabular-nums focus:outline-none focus:ring-2 focus:ring-[#FF9900]"
            />
          </div>
          <div>
            <label className="block font-bold text-[#131921] mb-1">Support Email</label>
            <input
              type="email"
              value={supportEmail}
              onChange={(e) => setSupportEmail(e.target.value)}
              className="w-full px-3 py-2 border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#FF9900]"
            />
          </div>
        </div>

        <div className="pt-2 border-t border-[#E2E8F0]">
          <label className="flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <span className="block font-bold text-[#131921]">
                Store Maintenance Mode
              </span>
              <span className="text-[#64748B]">
                Temporarily pause customer storefront access while keeping Admin Panel open.
              </span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={maintenanceMode}
              onClick={() => setMaintenanceMode((prev) => !prev)}
              className={`relative w-11 h-6 rounded-full transition-colors cursor-pointer shrink-0 ${
                maintenanceMode ? 'bg-[#CC0C39]' : 'bg-[#CBD5E1]'
              }`}
            >
              <span
                className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                  maintenanceMode ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </label>
        </div>

        <div className="flex justify-end pt-3 border-t border-[#E2E8F0]">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#FF9900] hover:bg-[#F3A847] disabled:opacity-60 text-xs font-bold text-[#131921] cursor-pointer"
          >
            {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
            Save Settings
          </button>
        </div>
      </form>
    </div>
  );
};
