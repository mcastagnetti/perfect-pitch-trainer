<script setup lang="ts">
import { useGamificationStore } from '@/stores/gamification';
import { useSettingsStore } from '@/stores/settings';
import type { EarCleanerMode } from '@/core/settings';
import { timbrePool } from '@/core/learning/timbres';
import type { Timbre } from '@/core/music/timbre';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import SettingChoice from './SettingChoice.vue';
import SettingSlider from './SettingSlider.vue';
import SettingToggle from './SettingToggle.vue';
import SettingsSection from './SettingsSection.vue';

const { t } = useI18n();
const settings = useSettingsStore();
const gamification = useGamificationStore();

type TimbreChoice = 'mix' | Timbre;
const timbreChoices = computed(() => [
  { value: 'mix' as TimbreChoice, label: t('settings.sound.timbreModes.mix') },
  ...timbrePool({ kind: 'progressive' }, gamification.unlockedTimbres).map((value) => ({
    value: value as TimbreChoice,
    label: t(`timbres.${value}`),
  })),
]);
// A forced timbre that is locked (after an import) plays the mix, so show the mix.
const timbreChoice = computed<TimbreChoice>({
  get() {
    const mode = settings.timbreMode;
    if (mode.kind === 'progressive') return 'mix';
    const pool = timbrePool(mode, gamification.unlockedTimbres);
    return pool.length === 1 && pool[0] === mode.timbre ? mode.timbre : 'mix';
  },
  set(value) {
    settings.timbreMode =
      value === 'mix' ? { kind: 'progressive' } : { kind: 'forced', timbre: value };
  },
});

const earCleanerModes = (['notes', 'noise', 'off'] as const).map((value: EarCleanerMode) => ({
  value,
  label: t(`settings.sound.earCleanerModes.${value}`),
}));
</script>

<template>
  <SettingsSection :title="t('settings.sound.title')">
    <SettingSlider
      data-test="volume"
      :label="t('settings.sound.volume')"
      :model-value="Math.round(settings.volume * 100)"
      :min="0"
      :max="100"
      :step="5"
      @update:model-value="(percent: number) => (settings.volume = percent / 100)"
    />
    <SettingChoice
      v-model="timbreChoice"
      data-test="timbre-mode"
      :label="t('settings.sound.timbre')"
      :description="t('settings.sound.timbreHint')"
      :options="timbreChoices"
    />
    <SettingChoice
      v-model="settings.earCleaner"
      data-test="ear-cleaner"
      :label="t('settings.sound.earCleaner')"
      :options="earCleanerModes"
    />
    <SettingToggle
      v-model="settings.feedbackSounds"
      data-test="feedback-sounds"
      :label="t('settings.sound.feedbackSounds')"
      :description="t('settings.sound.feedbackSoundsHint')"
    />
    <SettingToggle
      v-model="settings.haptics"
      data-test="haptics"
      :label="t('settings.sound.haptics')"
      :description="t('settings.sound.hapticsHint')"
    />
  </SettingsSection>
</template>
