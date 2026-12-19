<script setup lang="ts">
import { PITCH_CLASSES, type PitchClass } from '@/core/music/pitch';
import { useNoteNames } from '@/composables/useNoteNames';
import { useSettingsStore } from '@/stores/settings';
import { useI18n } from 'vue-i18n';
import SettingRow from './SettingRow.vue';
import SettingsSection from './SettingsSection.vue';

const { t } = useI18n();
const settings = useSettingsStore();
const { display, spoken } = useNoteNames();

// An empty anchor is removed so it counts for nothing (badge `anchors-3`).
function update(pitchClass: PitchClass, value: string): void {
  const text = value.trim();
  if (text) settings.anchors[pitchClass] = text;
  else delete settings.anchors[pitchClass];
}
</script>

<template>
  <SettingsSection :title="t('settings.anchors.title')">
    <SettingRow
      v-for="pc in PITCH_CLASSES"
      :key="pc"
      data-test="anchor"
      :data-pitch-class="pc"
      :label="display(pc)"
      :spoken-label="spoken(pc)"
      stacked
      tag="label"
    >
      <input
        type="text"
        class="anchor-input"
        maxlength="80"
        :placeholder="t('settings.anchors.placeholder')"
        :value="settings.anchors[pc] ?? ''"
        @change="update(pc, ($event.target as HTMLInputElement).value)"
      />
    </SettingRow>
  </SettingsSection>
</template>

<style scoped>
.anchor-input {
  flex: 1;
  min-width: 0;
  min-height: var(--touch-target);
  padding: 0 var(--space-3);
  border: 2px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-bg);
  color: var(--color-text);
  font: inherit;
}

.anchor-input:focus-visible {
  outline: 3px solid var(--color-focus);
  outline-offset: 2px;
}
</style>
