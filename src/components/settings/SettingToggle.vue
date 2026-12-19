<script setup lang="ts">
import SettingRow from './SettingRow.vue';

defineProps<{ label: string; description?: string; modelValue: boolean }>();
const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>();
</script>

<template>
  <SettingRow tag="label" :label="label" :description="description">
    <template #default="{ labelId, descriptionId }">
      <input
        type="checkbox"
        role="switch"
        class="toggle"
        :checked="modelValue"
        :aria-labelledby="labelId"
        :aria-describedby="descriptionId"
        @change="emit('update:modelValue', ($event.target as HTMLInputElement).checked)"
      />
    </template>
  </SettingRow>
</template>

<style scoped>
.toggle {
  position: relative;
  flex-shrink: 0;
  width: 52px;
  height: 32px;
  margin: 0;
  border-radius: var(--radius-pill);
  background: var(--color-border);
  cursor: pointer;
  transition: background-color 160ms ease;
  appearance: none;
}

.toggle::after {
  content: '';
  position: absolute;
  top: 3px;
  left: 3px;
  width: 26px;
  height: 26px;
  border-radius: 50%;
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
  transition: transform 160ms ease;
}

.toggle:checked {
  background: var(--color-primary);
}

.toggle:checked::after {
  transform: translateX(20px);
}

@media (prefers-reduced-motion: reduce) {
  .toggle::after {
    transition: none;
  }
}
</style>
