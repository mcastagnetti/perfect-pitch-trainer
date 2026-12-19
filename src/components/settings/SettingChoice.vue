<script setup lang="ts" generic="T extends string">
import SpokenText from '@/components/SpokenText.vue';
import { useId } from 'vue';
import SettingRow from './SettingRow.vue';

defineProps<{
  label: string;
  description?: string;
  modelValue: T;
  options: { value: T; label: string; spoken?: string }[];
}>();
const emit = defineEmits<{ 'update:modelValue': [value: T] }>();

const name = useId();
</script>

<template>
  <SettingRow :label="label" :description="description" stacked>
    <template #default="{ labelId }">
      <span class="choice" role="radiogroup" :aria-labelledby="labelId">
        <label v-for="option in options" :key="option.value" class="choice__option">
          <input
            type="radio"
            class="choice__input"
            :name="name"
            :value="option.value"
            :checked="modelValue === option.value"
            @change="emit('update:modelValue', option.value)"
          />
          <span class="choice__label">
            <SpokenText v-if="option.spoken" :text="option.label" :spoken="option.spoken" />
            <template v-else>{{ option.label }}</template>
          </span>
        </label>
      </span>
    </template>
  </SettingRow>
</template>

<style scoped>
.choice {
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  gap: var(--space-2);
}

/* Wraps past 3 options at 375 px (timbre choice). */
.choice__option {
  position: relative;
  display: flex;
  flex: 1 1 5.5rem;
}

.choice__input {
  position: absolute;
  inset: 0;
  margin: 0;
  opacity: 0;
  cursor: pointer;
}

.choice__label {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  min-height: var(--touch-target);
  padding: var(--space-1) var(--space-2);
  border: 2px solid var(--color-border);
  border-radius: var(--radius-md);
  font-weight: var(--font-weight-bold);
  text-align: center;
}

.choice__input:checked + .choice__label {
  border-color: var(--color-primary);
  background: var(--color-primary);
  color: var(--color-on-primary);
}

.choice__input:focus-visible + .choice__label {
  outline: 3px solid var(--color-focus);
  outline-offset: 2px;
}
</style>
