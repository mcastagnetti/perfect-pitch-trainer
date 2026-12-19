<script setup lang="ts">
import { useNoteNames } from '@/composables/useNoteNames';
import { noteName } from '@/core/music/notation';
import type { Locale } from '@/core/settings';
import { SUPPORTED_LOCALES } from '@/i18n';
import { useSettingsStore } from '@/stores/settings';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import SettingChoice from './SettingChoice.vue';
import SettingToggle from './SettingToggle.vue';
import SettingsSection from './SettingsSection.vue';

const { t } = useI18n();
const settings = useSettingsStore();
const { spoken } = useNoteNames();

const languages = SUPPORTED_LOCALES.map((value) => ({
  value,
  label: t(`settings.languages.${value}`),
}));
const notations = computed(() => [
  { value: 'solfege' as const, label: t('settings.notations.solfege') },
  { value: 'letters' as const, label: t('settings.notations.letters') },
]);
// Examples use the chosen notation, so the choice previews what the buttons will show.
const blackKeys = computed(() =>
  (['sharps', 'both'] as const).map((value) => {
    const notation = { notation: settings.notation, blackKeys: value };
    return { value, label: noteName(1, notation), spoken: spoken(1, notation) };
  }),
);
</script>

<template>
  <SettingsSection :title="t('settings.display.title')">
    <SettingChoice
      data-test="language"
      :label="t('settings.display.language')"
      :model-value="settings.locale"
      :options="languages"
      @update:model-value="(locale: Locale) => settings.setLocale(locale)"
    />
    <SettingChoice
      v-model="settings.notation"
      data-test="notation"
      :label="t('settings.display.notation')"
      :options="notations"
    />
    <SettingChoice
      v-model="settings.blackKeys"
      data-test="black-keys"
      :label="t('settings.display.blackKeys')"
      :options="blackKeys"
    />
    <SettingToggle
      v-model="settings.coloredButtons"
      data-test="colored-buttons"
      :label="t('settings.display.coloredButtons')"
      :description="t('settings.display.coloredButtonsHint')"
    />
  </SettingsSection>
</template>
