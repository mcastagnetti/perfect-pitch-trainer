<script setup lang="ts">
import type { PitchClass } from '@/core/music/pitch';
import { useNoteNames } from '@/composables/useNoteNames';

withDefaults(defineProps<{ pitchClass: PitchClass; size?: 'md' | 'lg' }>(), { size: 'md' });

const { display, spoken } = useNoteNames();
</script>

<template>
  <span
    class="note-chip"
    :class="`note-chip--${size}`"
    :style="{ background: `var(--note-${pitchClass})`, color: `var(--note-${pitchClass}-ink)` }"
    role="img"
    :aria-label="spoken(pitchClass)"
  >
    {{ display(pitchClass) }}
  </span>
</template>

<style scoped>
.note-chip {
  display: inline-grid;
  place-items: center;
  min-width: 3.5rem;
  padding: var(--space-1) var(--space-3);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-sm);
  font-weight: var(--font-weight-black);
}

.note-chip--lg {
  min-width: 6rem;
  padding: var(--space-3) var(--space-5);
  border-radius: var(--radius-lg);
  font-size: var(--font-size-2xl);
}
</style>
