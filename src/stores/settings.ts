import {
  defaultNotation,
  type BlackKeys,
  type Notation,
  type NotationSettings,
} from '@/core/music/notation';
import { detectLocale, type AppLocale } from '@/i18n';
import { defineStore } from 'pinia';
import { computed, ref } from 'vue';

export const DEFAULT_SESSION_LENGTH = 20;

/** In memory for now: #3 persists it, #6 edits it. Field names follow `Settings` in spec 06. */
export const useSettingsStore = defineStore('settings', () => {
  const locale = ref<AppLocale>(detectLocale(globalThis.navigator?.language));
  const notation = ref<Notation>(defaultNotation(locale.value));
  const blackKeys = ref<BlackKeys>('sharps');
  const sessionLength = ref(DEFAULT_SESSION_LENGTH);
  const feedbackSounds = ref(true);
  const haptics = ref(true);
  const volume = ref(0.8);
  const coloredButtons = ref(false);

  const notationSettings = computed<NotationSettings>(() => ({
    notation: notation.value,
    blackKeys: blackKeys.value,
  }));

  return {
    locale,
    notation,
    blackKeys,
    sessionLength,
    feedbackSounds,
    haptics,
    volume,
    coloredButtons,
    notationSettings,
  };
});
