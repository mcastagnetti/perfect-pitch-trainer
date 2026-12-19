<script setup lang="ts">
import type { SegmentState } from '@/core/learning/wheel';
import { useI18n } from 'vue-i18n';

const { t } = useI18n();
const STATES: SegmentState[] = ['out', 'pool', 'mastered', 'fragile'];
</script>

<template>
  <ul class="wheel-legend" data-test="wheel-legend">
    <li v-for="state in STATES" :key="state" class="wheel-legend__item" :data-state="state">
      <svg
        class="wheel-legend__swatch"
        :class="`wheel-legend__swatch--${state}`"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <rect x="2" y="5" width="20" height="14" rx="5" />
        <circle v-if="state === 'fragile'" cx="18" cy="6" r="4.5" />
      </svg>
      {{ t(`wheel.legend.${state}`) }}
    </li>
  </ul>
</template>

<style scoped>
.wheel-legend {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2) var(--space-4);
  margin: 0;
  padding: 0;
  list-style: none;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-bold);
}

.wheel-legend__item {
  display: flex;
  align-items: center;
  gap: var(--space-1);
}

.wheel-legend__swatch {
  width: 24px;
  height: 24px;
}

.wheel-legend__swatch--out rect {
  fill: var(--color-border);
}

/* Sample note color: the real segments use their own note color. */
.wheel-legend__swatch--pool rect {
  fill: var(--color-surface);
  stroke: var(--color-primary);
  stroke-width: 2;
}

.wheel-legend__swatch--mastered rect,
.wheel-legend__swatch--fragile rect {
  fill: var(--color-primary);
}

.wheel-legend__swatch circle {
  fill: var(--color-warning);
  stroke: var(--color-surface);
  stroke-width: 1.5;
}
</style>
