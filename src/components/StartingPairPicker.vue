<script setup lang="ts">
import { useNoteNames } from '@/composables/useNoteNames';
import type { StartingPair } from '@/core/learning/note-order';
import { PITCH_CLASSES, type PitchClass } from '@/core/music/pitch';

const props = defineProps<{ modelValue: StartingPair; disabled?: boolean }>();
const emit = defineEmits<{ 'update:modelValue': [pair: [PitchClass, PitchClass]] }>();

const { display, spoken } = useNoteNames();

/** A third note replaces the one picked first, so the pair always has two notes. */
function pick(pitchClass: PitchClass): void {
  if (props.disabled || props.modelValue.includes(pitchClass)) return;
  emit('update:modelValue', [props.modelValue[1], pitchClass]);
}
</script>

<template>
  <div class="pair-picker" role="group">
    <button
      v-for="pc in PITCH_CLASSES"
      :key="pc"
      type="button"
      class="pair-picker__note"
      :data-pitch-class="pc"
      :aria-pressed="modelValue.includes(pc)"
      :aria-label="spoken(pc)"
      :disabled="disabled"
      @click="pick(pc)"
    >
      {{ display(pc) }}
    </button>
  </div>
</template>

<style scoped>
.pair-picker {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: var(--space-2);
}

.pair-picker__note {
  min-height: var(--touch-target);
  border: 2px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  color: var(--color-text);
  font-weight: var(--font-weight-black);
  cursor: pointer;
  transition:
    transform 0.12s ease,
    background-color 0.12s ease;
}

.pair-picker__note[aria-pressed='true'] {
  border-color: var(--color-primary);
  background: var(--color-primary);
  color: var(--color-on-primary);
  transform: scale(1.04);
}

.pair-picker__note:disabled {
  cursor: default;
  opacity: 0.55;
}

.pair-picker__note[aria-pressed='true']:disabled {
  opacity: 0.85;
}

@media (prefers-reduced-motion: reduce) {
  .pair-picker__note {
    transition: background-color 0.12s ease;
  }
}
</style>
