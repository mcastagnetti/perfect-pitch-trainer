<script setup lang="ts">
import SettingRow from './SettingRow.vue';

defineProps<{ label: string; modelValue: number; min: number; max: number; step: number }>();
const emit = defineEmits<{ 'update:modelValue': [value: number] }>();
</script>

<template>
  <SettingRow :label="label" stacked>
    <template #default="{ labelId }">
      <span class="slider">
        <input
          type="range"
          class="slider__input"
          :min="min"
          :max="max"
          :step="step"
          :value="modelValue"
          :aria-labelledby="labelId"
          @input="emit('update:modelValue', Number(($event.target as HTMLInputElement).value))"
        />
        <output class="slider__value">{{ modelValue }}%</output>
      </span>
    </template>
  </SettingRow>
</template>

<style scoped>
.slider {
  display: flex;
  flex: 1;
  align-items: center;
  gap: var(--space-3);
}

.slider__input {
  flex: 1;
  min-height: var(--touch-target);
  accent-color: var(--color-primary);
}

.slider__value {
  min-width: 4ch;
  font-weight: var(--font-weight-black);
  text-align: right;
}
</style>
