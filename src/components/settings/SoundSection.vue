<script setup lang="ts">
import { useSettingsStore } from '@/stores/settings';
import type { EarCleanerMode } from '@/core/settings';
import { useI18n } from 'vue-i18n';
import SettingChoice from './SettingChoice.vue';
import SettingSlider from './SettingSlider.vue';
import SettingToggle from './SettingToggle.vue';
import SettingsSection from './SettingsSection.vue';

const { t } = useI18n();
const settings = useSettingsStore();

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
