import { useServices } from '@/services';
import { defineStore } from 'pinia';
import { ref, watch } from 'vue';
import { useSettingsStore } from './settings';

export type AudioStatus = 'loading' | 'ready' | 'error';

/** Audio readiness for the UI, and the unlock gesture. */
export const useAudioStore = defineStore('audio', () => {
  const { audio } = useServices();
  const settings = useSettingsStore();
  const status = ref<AudioStatus>('loading');

  audio.ready.then(
    () => (status.value = 'ready'),
    () => (status.value = 'error'),
  );

  // The engine keeps the level and applies it once the samples are loaded.
  watch(
    () => settings.volume,
    (volume) => audio.setVolume(volume),
    { immediate: true },
  );

  /** Call synchronously from the Start tap handler. */
  function unlock(): Promise<void> {
    const unlocked = audio.unlock();
    audio.setVolume(settings.volume);
    return unlocked;
  }

  return { status, unlock };
});
