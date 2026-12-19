<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

const props = withDefaults(defineProps<{ done: number; goal: number; size?: number }>(), {
  size: 72,
});

const { t } = useI18n();
const RADIUS = 42;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

const reached = computed(() => props.done >= props.goal);
const dashOffset = computed(
  () => CIRCUMFERENCE * (1 - Math.min(props.done / Math.max(props.goal, 1), 1)),
);
</script>

<template>
  <div
    class="goal-ring"
    :class="{ 'goal-ring--reached': reached }"
    role="img"
    :aria-label="t('goal.aria', { done, goal })"
    data-test="goal-ring"
    :style="{ width: `${size}px`, height: `${size}px` }"
  >
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <circle class="goal-ring__track" cx="50" cy="50" :r="RADIUS" />
      <circle
        class="goal-ring__fill"
        cx="50"
        cy="50"
        :r="RADIUS"
        :stroke-dasharray="CIRCUMFERENCE"
        :stroke-dashoffset="dashOffset"
      />
    </svg>
    <span class="goal-ring__text" aria-hidden="true">{{ t('goal.progress', { done, goal }) }}</span>
  </div>
</template>

<style scoped>
.goal-ring {
  position: relative;
  display: grid;
  flex-shrink: 0;
  place-items: center;
}

.goal-ring svg {
  position: absolute;
  inset: 0;
  transform: rotate(-90deg);
}

.goal-ring__track,
.goal-ring__fill {
  fill: none;
  stroke-width: 10;
}

.goal-ring__track {
  stroke: var(--color-border);
}

.goal-ring__fill {
  stroke: var(--color-primary);
  stroke-linecap: round;
  transition: stroke-dashoffset 0.6s ease-out;
}

.goal-ring--reached .goal-ring__fill {
  stroke: var(--color-success);
}

.goal-ring__text {
  font-weight: var(--font-weight-black);
}

@media (prefers-reduced-motion: reduce) {
  .goal-ring__fill {
    transition: none;
  }
}
</style>
