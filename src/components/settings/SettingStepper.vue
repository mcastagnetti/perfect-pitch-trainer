<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import SettingRow from './SettingRow.vue';

const props = defineProps<{
  label: string;
  description?: string;
  modelValue: number;
  min: number;
  max: number;
  step: number;
}>();
const emit = defineEmits<{ 'update:modelValue': [value: number] }>();

const { t } = useI18n();

function move(direction: 1 | -1): void {
  const next = props.modelValue + direction * props.step;
  emit('update:modelValue', Math.min(props.max, Math.max(props.min, next)));
}
</script>

<template>
  <SettingRow :label="label" :description="description">
    <template #default="{ labelId }">
      <span class="stepper" role="group" :aria-labelledby="labelId">
        <button
          type="button"
          class="stepper__button"
          data-test="decrease"
          :aria-label="t('settings.decrease')"
          :disabled="modelValue <= min"
          @click="move(-1)"
        >
          −
        </button>
        <output class="stepper__value" aria-live="polite">{{ modelValue }}</output>
        <button
          type="button"
          class="stepper__button"
          data-test="increase"
          :aria-label="t('settings.increase')"
          :disabled="modelValue >= max"
          @click="move(1)"
        >
          +
        </button>
      </span>
    </template>
  </SettingRow>
</template>

<style scoped>
.stepper {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
}

.stepper__button {
  width: var(--touch-target);
  height: var(--touch-target);
  border: 2px solid var(--color-border);
  border-radius: var(--radius-pill);
  background: var(--color-surface);
  color: var(--color-primary);
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-black);
  cursor: pointer;
}

.stepper__button:disabled {
  color: var(--color-text-muted);
  cursor: default;
  opacity: 0.5;
}

.stepper__value {
  min-width: 2ch;
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-black);
  text-align: center;
}
</style>
