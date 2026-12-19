import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Download, Share, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

interface PWAInstallContextValue {
  isInstallable: boolean;
  isInstalled: boolean;
  isIOS: boolean;
  isBannerDismissed: boolean;
  dismissBanner: () => void;
  triggerInstall: () => Promise<void>;
}

const PWAInstallContext = createContext<PWAInstallContextValue | null>(null);

const BANNER_DISMISSED_KEY = 'piwave_pwa_banner_dismissed_v1';

function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function detectIOS(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent.toLowerCase();
  const isClassicIOS = /iphone|ipad|ipod/.test(ua);
  const isIPadOS =
    window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1;
  return isClassicIOS || isIPadOS;
}

export const PWAInstallProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(
    null
  );
  const [isInstalled, setIsInstalled] = useState<boolean>(() => detectStandalone());
  const [isIOS] = useState<boolean>(() => detectIOS());
  const [guideMode, setGuideMode] = useState<'closed' | 'ios' | 'browser'>('closed');
  const [isBannerDismissed, setBannerDismissed] = useState<boolean>(() => {
    try {
      return window.sessionStorage.getItem(BANNER_DISMISSED_KEY) === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    setIsInstalled(detectStandalone());

    const mq = window.matchMedia('(display-mode: standalone)');
    const handleDisplayModeChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        setIsInstalled(true);
        setDeferredPrompt(null);
      }
    };

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      setGuideMode('closed');
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    mq.addEventListener?.('change', handleDisplayModeChange);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
      mq.removeEventListener?.('change', handleDisplayModeChange);
    };
  }, []);

  const dismissBanner = useCallback(() => {
    setBannerDismissed(true);
    try {
      window.sessionStorage.setItem(BANNER_DISMISSED_KEY, '1');
    } catch {
      // Ignore storage restrictions
    }
  }, []);

  const triggerInstall = useCallback(async () => {
    if (isInstalled) return;

    if (deferredPrompt) {
      try {
        await deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;
        if (outcome === 'accepted') {
          setIsInstalled(true);
          setDeferredPrompt(null);
        }
      } catch {
        setGuideMode(isIOS ? 'ios' : 'browser');
      }
      return;
    }

    if (isIOS) {
      setGuideMode('ios');
      return;
    }

    setGuideMode('browser');
  }, [deferredPrompt, isInstalled, isIOS]);

  return (
    <PWAInstallContext.Provider
      value={{
        isInstallable: Boolean(deferredPrompt),
        isInstalled,
        isIOS,
        isBannerDismissed,
        dismissBanner,
        triggerInstall,
      }}
    >
      {children}

      {guideMode !== 'closed' && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-guide-title"
        >
          <div
            className="fixed inset-0 bg-black/55"
            onClick={() => setGuideMode('closed')}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full max-w-sm bg-white rounded-xl shadow-2xl border border-[#E5E7EB] p-6 text-[#111827] animate-pw-fade-in">
            <button
              type="button"
              onClick={() => setGuideMode('closed')}
              aria-label="Close install instructions"
              className="absolute right-3.5 top-3.5 p-1 rounded-md text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111827] cursor-pointer"
            >
              <X size={18} />
            </button>

            <div className="flex items-center gap-3 mb-3 pr-6">
              <img
                src="/pwa-192x192.png"
                alt="Pi Wave app icon"
                className="w-11 h-11 rounded-xl border border-[#E5E7EB] shrink-0"
              />
              <div>
                <h2
                  id="pwa-install-guide-title"
                  className="font-display text-base font-bold text-[#131921]"
                >
                  Install Pi Wave App
                </h2>
                <p className="text-xs text-[#6B7280]">Quick home screen access</p>
              </div>
            </div>

            {guideMode === 'ios' ? (
              <p className="text-sm text-[#374151] leading-relaxed bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-3.5">
                Tap the{' '}
                <span className="inline-flex items-center gap-1 font-semibold text-[#131921]">
                  <Share size={14} className="text-[#007185]" /> Share
                </span>{' '}
                button in Safari, then choose{' '}
                <strong className="text-[#131921]">&apos;Add to Home Screen&apos;</strong>.
              </p>
            ) : (
              <p className="text-sm text-[#374151] leading-relaxed bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-3.5">
                Open your browser menu{' '}
                <span className="inline-flex items-center gap-1 font-semibold text-[#131921]">
                  <Download size={14} className="text-[#FF9900]" />
                </span>{' '}
                and choose{' '}
                <strong className="text-[#131921]">&apos;Install app&apos;</strong> or{' '}
                <strong className="text-[#131921]">&apos;Add to Home Screen&apos;</strong>.
              </p>
            )}

            <button
              type="button"
              onClick={() => setGuideMode('closed')}
              className="mt-4 w-full min-h-[42px] rounded-lg bg-[#131921] hover:bg-[#232F3E] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </PWAInstallContext.Provider>
  );
};

export function usePWAInstall(): PWAInstallContextValue {
  const ctx = useContext(PWAInstallContext);
  if (!ctx) {
    throw new Error('usePWAInstall must be used inside PWAInstallProvider');
  }
  return ctx;
}
