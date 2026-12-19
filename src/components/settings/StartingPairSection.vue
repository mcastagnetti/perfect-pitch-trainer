<script setup lang="ts">
import StartingPairPicker from '@/components/StartingPairPicker.vue';
import { useNoteNames } from '@/composables/useNoteNames';
import {
  canChangeStartingPair,
  startingPairOf,
  type StartingPair,
} from '@/core/learning/note-order';
import { useProgressStore } from '@/stores/progress';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import SettingRow from './SettingRow.vue';
import SettingsSection from './SettingsSection.vue';

const { t } = useI18n();
const progress = useProgressStore();
const { display, spoken } = useNoteNames();

const pair = computed(() => startingPairOf(progress.noteOrder));
const locked = computed(() => !canChangeStartingPair(progress.stage));
</script>

<template>
  <SettingsSection :title="t('settings.startingPair.title')">
    <SettingRow
      data-test="starting-pair"
      :label="
        t('settings.startingPair.label', { first: display(pair[0]), second: display(pair[1]) })
      "
      :spoken-label="
        t('settings.startingPair.label', { first: spoken(pair[0]), second: spoken(pair[1]) })
      "
      :description="t('settings.startingPair.hint')"
      stacked
    >
      <template #default>
        <span class="starting-pair__control">
          <StartingPairPicker
            :model-value="pair"
            :disabled="locked"
            @update:model-value="(next: StartingPair) => progress.setStartingPair(next)"
          />
          <span v-if="locked" class="starting-pair__locked" data-test="starting-pair-locked">
            {{ t('settings.startingPair.locked') }}
          </span>
        </span>
      </template>
    </SettingRow>
  </SettingsSection>
</template>

<style scoped>
.starting-pair__control {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: var(--space-2);
}

.starting-pair__locked {
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}
</style>
