<script setup lang="ts">
import { useId } from 'vue';

defineProps<{ title: string }>();
const titleId = useId();
</script>

<template>
  <section class="settings-section" :aria-labelledby="titleId">
    <h2 :id="titleId" class="settings-section__title">{{ title }}</h2>
    <div class="settings-section__rows">
      <slot />
    </div>
  </section>
</template>

<style scoped>
.settings-section__title {
  margin: 0 0 var(--space-2) var(--space-2);
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-black);
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.settings-section__rows {
  display: flex;
  flex-direction: column;
  border-radius: var(--radius-md);
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
}

.settings-section__rows > :deep(* + *) {
  border-top: 1px solid var(--color-border);
}
</style>
