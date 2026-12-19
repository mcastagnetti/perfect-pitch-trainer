import type { NotationSettings } from '@/core/music/notation';
import { defaultSettings, withLocale, type Locale, type Settings } from '@/core/settings';
import { detectLocale } from '@/i18n';
import { useServices } from '@/services';
import { defineStore } from 'pinia';
import { computed, reactive, toRefs, watch } from 'vue';
import { reportStorageError } from './storage-errors';

/** The `Settings` record of spec 06, one ref per field. Saved on every change. */
export const useSettingsStore = defineStore('settings', () => {
  const { repositories } = useServices();
  const state = reactive<Settings>(defaultSettings(detectLocale(globalThis.navigator?.language)));

  const notationSettings = computed<NotationSettings>(() => ({
    notation: state.notation,
    blackKeys: state.blackKeys,
  }));

  watch(state, () => repositories.settings.save(state).catch(reportStorageError), { deep: true });

  async function load(): Promise<void> {
    const saved = await repositories.settings.get();
    // Defaults first, so fields added after the record was saved get a value. Nothing saved (first
    // launch, or after a reset) means defaults, which a reload after import or reset relies on.
    Object.assign(
      state,
      saved
        ? { ...defaultSettings(saved.locale), ...saved }
        : defaultSettings(detectLocale(globalThis.navigator?.language)),
    );
  }

  /** Changes the language and, unless the user picked one, the notation that goes with it. */
  function setLocale(locale: Locale): void {
    Object.assign(state, withLocale(state, locale));
  }

  return { ...toRefs(state), notationSettings, load, setLocale };
});
