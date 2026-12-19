import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { useSessionStore } from './session';

/** Tracks a waiting service worker and decides when it is safe to offer the reload. */
export const usePwaStore = defineStore('pwa', () => {
  const session = useSessionStore();

  const updateAvailable = ref(false);
  const dismissed = ref(false);
  let updater: (() => Promise<void>) | null = null;

  // Reloading mid-session would lose the running exercise (spec 07).
  const sessionRunning = computed(
    () =>
      session.phase === 'introduction' ||
      session.phase === 'question' ||
      session.phase === 'feedback' ||
      session.phase === 'earCleaner',
  );
  const bannerVisible = computed(
    () => updateAvailable.value && !dismissed.value && !sessionRunning.value,
  );

  function markUpdateAvailable(): void {
    updateAvailable.value = true;
    dismissed.value = false;
  }

  function setUpdater(update: () => Promise<void>): void {
    updater = update;
  }

  function dismiss(): void {
    dismissed.value = true;
  }

  async function applyUpdate(): Promise<void> {
    if (!updateAvailable.value || sessionRunning.value || !updater) return;
    await updater();
  }

  return { bannerVisible, markUpdateAvailable, setUpdater, dismiss, applyUpdate };
});
