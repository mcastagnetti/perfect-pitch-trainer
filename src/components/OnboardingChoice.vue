<script setup lang="ts" generic="T extends string">
import { useId } from 'vue';

defineProps<{
  label: string;
  modelValue: T;
  options: { value: T; label: string }[];
  /** Prefix of each option's `data-test`: `<prefix>-<value>`. */
  testPrefix: string;
}>();
const emit = defineEmits<{ 'update:modelValue': [value: T] }>();

const name = useId();
const labelId = useId();
</script>

<template>
  <div class="choice">
    <span :id="labelId" class="choice__title">{{ label }}</span>
    <span class="choice__options" role="radiogroup" :aria-labelledby="labelId">
      <label
        v-for="option in options"
        :key="option.value"
        class="choice__option"
        :data-test="`${testPrefix}-${option.value}`"
      >
        <input
          type="radio"
          class="choice__input"
          :name="name"
          :value="option.value"
          :checked="modelValue === option.value"
          @change="emit('update:modelValue', option.value)"
        />
        <span class="choice__label">{{ option.label }}</span>
      </label>
    </span>
  </div>
</template>

<style scoped>
.choice {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.choice__title {
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-black);
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.choice__options {
  display: flex;
  gap: var(--space-2);
}

.choice__option {
  position: relative;
  display: flex;
  flex: 1;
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
  padding: var(--space-1) var(--space-3);
  border: 2px solid var(--color-border);
  border-radius: var(--radius-pill);
  background: var(--color-surface);
  font-weight: var(--font-weight-bold);
  text-align: center;
  transition:
    background-color 0.12s ease,
    transform 0.12s ease;
}

.choice__input:checked + .choice__label {
  border-color: var(--color-primary);
  background: var(--color-primary);
  color: var(--color-on-primary);
  transform: scale(1.03);
}

.choice__input:focus-visible + .choice__label {
  outline: 3px solid var(--color-focus);
  outline-offset: 2px;
}

@media (prefers-reduced-motion: reduce) {
  .choice__label {
    transition: background-color 0.12s ease;
  }
}
</style>
