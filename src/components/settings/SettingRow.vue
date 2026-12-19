<script setup lang="ts">
import SpokenText from '@/components/SpokenText.vue';
import { useId } from 'vue';

withDefaults(
  defineProps<{
    label: string;
    /** Screen reader version of `label` (note names). */
    spokenLabel?: string;
    description?: string;
    /** Control under the text instead of beside it (long controls). */
    stacked?: boolean;
    tag?: 'div' | 'label';
  }>(),
  { spokenLabel: undefined, description: undefined, stacked: false, tag: 'div' },
);

const labelId = useId();
const descriptionId = useId();
</script>

<template>
  <component :is="tag" class="setting-row" :class="{ 'setting-row--stacked': stacked }">
    <span class="setting-row__text">
      <span :id="labelId" class="setting-row__label">
        <SpokenText v-if="spokenLabel" :text="label" :spoken="spokenLabel" />
        <template v-else>{{ label }}</template>
      </span>
      <span v-if="description" :id="descriptionId" class="setting-row__description">
        {{ description }}
      </span>
    </span>
    <span class="setting-row__control">
      <slot :label-id="labelId" :description-id="description ? descriptionId : undefined" />
    </span>
  </component>
</template>

<style scoped>
.setting-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  min-height: calc(var(--touch-target) + var(--space-3));
  padding: var(--space-2) var(--space-4);
}

.setting-row--stacked {
  flex-direction: column;
  align-items: stretch;
  padding-block: var(--space-3);
}

.setting-row__text {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.setting-row__label {
  font-weight: var(--font-weight-bold);
}

.setting-row__description {
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

.setting-row__control {
  display: flex;
  flex-shrink: 0;
  align-items: center;
}

.setting-row--stacked .setting-row__control {
  flex-shrink: 1;
}
</style>
