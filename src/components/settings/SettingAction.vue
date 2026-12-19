<script setup lang="ts">
import { useId } from 'vue';
import SettingRow from './SettingRow.vue';

defineProps<{ label: string; description?: string; buttonLabel: string; danger?: boolean }>();
const emit = defineEmits<{ click: [] }>();

// The name starts with the visible text: "Choose" then the row label.
const buttonId = useId();
</script>

<template>
  <SettingRow :label="label" :description="description">
    <template #default="{ labelId, descriptionId }">
      <button
        :id="buttonId"
        type="button"
        class="action"
        :class="{ 'action--danger': danger }"
        :aria-labelledby="`${buttonId} ${labelId}`"
        :aria-describedby="descriptionId"
        @click="emit('click')"
      >
        {{ buttonLabel }}
      </button>
    </template>
  </SettingRow>
</template>

<style scoped>
.action {
  min-width: 112px;
  min-height: var(--touch-target);
  padding: 0 var(--space-4);
  border: 2px solid var(--color-border);
  border-radius: var(--radius-pill);
  background: transparent;
  color: var(--color-text);
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-bold);
  cursor: pointer;
}

.action--danger {
  border-color: var(--color-error);
  color: var(--color-error);
}
</style>
