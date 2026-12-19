<script setup lang="ts">
import { useSettingsStore } from '@/stores/settings';
import { useI18n } from 'vue-i18n';
import SettingStepper from './SettingStepper.vue';
import SettingsSection from './SettingsSection.vue';

const { t } = useI18n();
const settings = useSettingsStore();
</script>

<template>
  <SettingsSection :title="t('settings.practice.title')">
    <SettingStepper
      v-model="settings.sessionLength"
      data-test="session-length"
      :label="t('settings.practice.sessionLength')"
      :description="t('settings.practice.sessionLengthHint')"
      :min="10"
      :max="40"
      :step="5"
    />
    <SettingStepper
      v-model="settings.dailyGoal"
      data-test="daily-goal"
      :label="t('settings.practice.dailyGoal')"
      :description="t('settings.practice.dailyGoalHint')"
      :min="1"
      :max="10"
      :step="1"
    />
  </SettingsSection>
</template>
