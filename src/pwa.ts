import { useEffect, useState } from 'preact/hooks';
import { registerSW } from 'virtual:pwa-register';

let update: ((reload?: boolean) => Promise<void>) | null = null;
let ready = false;
const listeners = new Set<(ready: boolean) => void>();

export const isNativeApp = () =>
  !!(
    globalThis as { Capacitor?: { isNativePlatform?: () => boolean } }
  ).Capacitor?.isNativePlatform?.();

/**
 * Register the service worker. A new version waits instead of taking over, so it never
 * interrupts a match: it is applied from the home screen (see useApplyUpdateWhenIdle)
 * or, at the latest, on the next launch once all old windows are closed.
 */
export function initPwa(): void {
  if (isNativeApp() || !('serviceWorker' in navigator) || import.meta.env.DEV) return;
  update = registerSW({
    onNeedRefresh() {
      ready = true;
      listeners.forEach((fn) => fn(true));
    },
  });
}

/** Apply a waiting update when `idle` (no match in progress). */
export function useApplyUpdateWhenIdle(idle: boolean): void {
  const [isReady, setReady] = useState(ready);
  useEffect(() => {
    listeners.add(setReady);
    return () => void listeners.delete(setReady);
  }, []);
  useEffect(() => {
    if (idle && isReady && update) void update(true);
  }, [idle, isReady]);
}

export function isIos(): boolean {
  const ua = navigator.userAgent;
  return /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
}

export function isStandalone(): boolean {
  return (
    (navigator as { standalone?: boolean }).standalone === true ||
    window.matchMedia?.('(display-mode: standalone)').matches === true
  );
}

/** iPhone/iPad Safari, not yet installed: show the add-to-home-screen guide. */
export function shouldShowIosGuide(dismissed: boolean): boolean {
  return !dismissed && !isNativeApp() && isIos() && !isStandalone();
}
