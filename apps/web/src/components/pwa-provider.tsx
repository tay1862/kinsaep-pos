'use client';

import { Download, Smartphone, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

export type InstallPromptState = 'hidden' | 'available' | 'ios-instructions' | 'installed';
export type StandaloneMode = 'browser' | 'standalone';

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
  prompt: () => Promise<void>;
}

const PWA_DISMISS_KEY = 'kinsaep.pwa.prompt.dismissedAt';
const DISMISS_INTERVAL_MS = 1000 * 60 * 60 * 12;

function isIosSafari(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent.toLowerCase();
  const isIos = /iphone|ipad|ipod/.test(ua);
  const isSafari = /safari/.test(ua) && !/crios|fxios|edgios/.test(ua);
  return isIos && isSafari;
}

function getStandaloneMode(): StandaloneMode {
  if (typeof window === 'undefined') return 'browser';
  const standaloneByMedia = window.matchMedia('(display-mode: standalone)').matches;
  const standaloneByNavigator = (window.navigator as Navigator & { standalone?: boolean }).standalone;
  return standaloneByMedia || standaloneByNavigator ? 'standalone' : 'browser';
}

export function PwaProvider() {
  const enabled = process.env.NEXT_PUBLIC_ENABLE_PWA !== 'false';
  const [installPromptState, setInstallPromptState] = useState<InstallPromptState>('hidden');
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [standaloneMode, setStandaloneMode] = useState<StandaloneMode>('browser');

  const canShowPrompt = useMemo(() => {
    if (typeof window === 'undefined') return false;
    const dismissedAt = Number(localStorage.getItem(PWA_DISMISS_KEY) || 0);
    return Date.now() - dismissedAt > DISMISS_INTERVAL_MS;
  }, []);

  useEffect(() => {
    if (!enabled || typeof window === 'undefined' || !('serviceWorker' in navigator)) return;

    void navigator.serviceWorker.register('/sw.js').catch(() => {
      // no-op: app should work normally if SW registration fails
    });
  }, [enabled]);

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return;

    const updateStandalone = () => {
      const mode = getStandaloneMode();
      setStandaloneMode(mode);
      if (mode === 'standalone') {
        setInstallPromptState('installed');
      }
    };

    updateStandalone();
    window.addEventListener('appinstalled', updateStandalone);
    window.addEventListener('visibilitychange', updateStandalone);

    return () => {
      window.removeEventListener('appinstalled', updateStandalone);
      window.removeEventListener('visibilitychange', updateStandalone);
    };
  }, [enabled]);

  useEffect(() => {
    if (!enabled || typeof window === 'undefined' || !canShowPrompt) return;

    const onBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
      setInstallPromptState('available');
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);

    if (isIosSafari() && standaloneMode === 'browser') {
      setInstallPromptState('ios-instructions');
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
    };
  }, [canShowPrompt, enabled, standaloneMode]);

  const dismissPrompt = () => {
    localStorage.setItem(PWA_DISMISS_KEY, String(Date.now()));
    setInstallPromptState('hidden');
  };

  const installPwa = async () => {
    if (!deferredPrompt) return;

    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    if (choice.outcome === 'accepted') {
      setInstallPromptState('installed');
      return;
    }

    dismissPrompt();
  };

  if (!enabled || installPromptState === 'hidden' || installPromptState === 'installed') {
    return null;
  }

  return (
    <div className="fixed inset-x-0 bottom-3 z-[80] mx-auto w-[calc(100%-1rem)] max-w-md rounded-xl border bg-card p-3 shadow-lg">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 rounded-lg bg-orange-100 p-2 text-orange-700 dark:bg-orange-900 dark:text-orange-300">
          <Smartphone className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">Install KINSAEP POS</p>
          {installPromptState === 'available' ? (
            <p className="mt-0.5 text-xs text-muted-foreground">
              ຕິດຕັ້ງແອັບເຂົ້າໜ້າ Home ເພື່ອໃຊ້ງານໄວຂຶ້ນແລະເຕັມຈໍ.
            </p>
          ) : (
            <p className="mt-0.5 text-xs text-muted-foreground">
              Safari: ກົດ Share (⬆) ແລ້ວເລືອກ “Add to Home Screen”.
            </p>
          )}
          {installPromptState === 'available' && (
            <button
              onClick={() => void installPwa()}
              className="mt-2 inline-flex items-center gap-1 rounded-lg bg-orange-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-orange-700"
            >
              <Download className="h-3.5 w-3.5" />
              Install
            </button>
          )}
        </div>
        <button
          onClick={dismissPrompt}
          className="rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
          aria-label="Dismiss install prompt"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
