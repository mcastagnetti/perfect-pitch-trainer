import { usePwaStore } from '@/stores/pwa';
import { registerSW } from 'virtual:pwa-register';
import type { Pinia } from 'pinia';

/** Registers the service worker. A new version only reloads the page when the user accepts the banner. */
export function registerServiceWorker(pinia: Pinia): void {
  const pwa = usePwaStore(pinia);
  const updateServiceWorker = registerSW({
    onNeedRefresh: () => pwa.markUpdateAvailable(),
  });
  pwa.setUpdater(() => updateServiceWorker(true));
}
