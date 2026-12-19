<script setup lang="ts">
import type { MascotExpression } from '@/core/mascot/mascot';
import MascotFigure from './MascotFigure.vue';

withDefaults(
  defineProps<{
    expression?: MascotExpression;
    /** Speech bubble text, no bubble when empty. */
    message?: string;
    listening?: boolean;
    size?: number;
  }>(),
  { expression: 'idle', message: '', listening: false, size: 120 },
);
</script>

<template>
  <div class="mascot-bubble">
    <MascotFigure :expression="expression" :listening="listening" :size="size" />
    <p v-if="message" :key="message" class="mascot-bubble__text" data-test="mascot-message">
      {{ message }}
    </p>
  </div>
</template>

<style scoped>
.mascot-bubble {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-3);
}

.mascot-bubble__text {
  position: relative;
  max-width: 17em;
  margin: 0;
  padding: var(--space-2) var(--space-4);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
  font-weight: var(--font-weight-bold);
  text-align: center;
  animation: bubble-in 200ms ease-out;
}

.mascot-bubble__text::before {
  position: absolute;
  top: -6px;
  left: 50%;
  width: 12px;
  height: 12px;
  border-radius: 3px 0 0 0;
  background: var(--color-surface);
  content: '';
  transform: translateX(-50%) rotate(45deg);
}

@keyframes bubble-in {
  from {
    opacity: 0;
    transform: translateY(4px);
  }
}

@keyframes bubble-fade {
  from {
    opacity: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .mascot-bubble__text {
    animation-name: bubble-fade;
  }
}
</style>
