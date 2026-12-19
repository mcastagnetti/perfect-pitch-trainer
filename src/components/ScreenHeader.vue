<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router';

defineProps<{ title: string; backTo?: RouteLocationRaw; backLabel?: string }>();
</script>

<template>
  <header class="screen-header">
    <RouterLink v-if="backTo" :to="backTo" class="screen-header__back" data-test="back">
      <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
        <path
          d="m15 5-7 7 7 7"
          fill="none"
          stroke="currentColor"
          stroke-width="2.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
      <span class="screen-header__back-label">{{ backLabel }}</span>
    </RouterLink>
    <h1 class="screen-header__title">{{ title }}</h1>
  </header>
</template>

<style scoped>
.screen-header {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-2);
}

.screen-header__back {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  min-height: var(--touch-target);
  margin-left: calc(var(--space-2) * -1);
  padding: 0 var(--space-2);
  color: var(--color-primary);
  font-weight: var(--font-weight-bold);
  text-decoration: none;
}

.screen-header__title {
  margin: 0;
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-black);
}
</style>
