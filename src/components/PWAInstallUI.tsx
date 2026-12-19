import React from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../context/PWAInstallContext';

/**
 * Compact "Install App" button for the top header bar.
 * Automatically hides once running as an installed PWA.
 */
export const HeaderInstallButton: React.FC = () => {
  const { isInstalled, triggerInstall } = usePWAInstall();

  if (isInstalled) return null;

  return (
    <button
      type="button"
      onClick={() => {
        void triggerInstall();
      }}
      aria-label="Install Pi Wave App"
      className="inline-flex items-center gap-1.5 h-9 px-2.5 sm:px-3 rounded-lg border border-[#FF9900]/75 bg-[#FF9900]/15 hover:bg-[#FF9900] text-[#F3A847] hover:text-[#131921] text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
    >
      <Download size={14} className="shrink-0" />
      <span className="hidden sm:inline">Install App</span>
      <span className="sm:hidden">Install</span>
    </button>
  );
};

/**
 * Dismissible floating bottom bar on mobile screens (< 768px) prompting users
 * to install Pi Wave when not already installed.
 */
export const MobileInstallBanner: React.FC = () => {
  const { isInstalled, isBannerDismissed, dismissBanner, triggerInstall } =
    usePWAInstall();

  if (isInstalled || isBannerDismissed) return null;

  return (
    <div
      role="region"
      aria-label="Install Pi Wave App"
      className="md:hidden fixed inset-x-3 bottom-3 z-50 bg-[#131921] text-white border border-white/15 rounded-xl shadow-2xl px-3 py-2.5 flex items-center gap-2.5 animate-pw-fade-in"
    >
      <img
        src="/pwa-192x192.png"
        alt="Pi Wave"
        className="w-10 h-10 rounded-lg border border-white/15 shrink-0"
      />
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-bold leading-tight truncate">
          Get the Pi Wave App
        </p>
        <p className="text-[11px] text-[#CBD5E1] leading-tight truncate flex items-center gap-1 mt-0.5">
          <Smartphone size={11} className="text-[#FF9900] shrink-0" />
          Shop fast from your home screen
        </p>
      </div>
      <button
        type="button"
        onClick={() => {
          void triggerInstall();
        }}
        className="min-h-[38px] px-3 rounded-lg bg-[#FF9900] hover:bg-[#F3A847] text-[#131921] text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
      >
        Install App
      </button>
      <button
        type="button"
        onClick={dismissBanner}
        aria-label="Dismiss install banner"
        className="p-1 rounded-md text-white/65 hover:text-white hover:bg-white/10 shrink-0 cursor-pointer"
      >
        <X size={16} />
      </button>
    </div>
  );
};
