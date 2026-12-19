<script setup lang="ts">
import MascotFigure from '@/components/MascotFigure.vue';
import NoteChip from '@/components/NoteChip.vue';
import { INTRODUCTION_PLAYS } from '@/core/learning/level-up';
import type { PitchClass } from '@/core/music/pitch';
import { useI18n } from 'vue-i18n';

/** Unscored introduction of a new pool note, before the first question at its stage (spec 01). */
defineProps<{
  note: PitchClass;
  /** Plays started so far. */
  played: number;
  ready: boolean;
  listening: boolean;
  anchor?: string;
}>();
defineEmits<{ start: [] }>();

const { t } = useI18n();
</script>

<template>
  <section class="intro" data-test="introduction" aria-live="polite">
    <div class="intro__stage">
      <MascotFigure expression="happy" :listening="listening" :size="96" />
      <p class="intro__label">{{ t('introduction.title') }}</p>
      <NoteChip :pitch-class="note" size="lg" />
      <p class="intro__hint">{{ t('introduction.hint', { count: INTRODUCTION_PLAYS }) }}</p>
      <ol
        class="intro__plays"
        :aria-label="t('introduction.plays', { played, total: INTRODUCTION_PLAYS })"
      >
        <li
          v-for="index in INTRODUCTION_PLAYS"
          :key="index"
          class="intro__play"
          :class="{ 'intro__play--done': index <= played }"
          :style="index <= played ? { background: `var(--note-${note})` } : undefined"
        />
      </ol>
      <p v-if="anchor" class="intro__anchor" data-test="introduction-anchor">
        {{ t('introduction.anchor', { anchor }) }}
      </p>
    </div>
    <button
      type="button"
      class="intro__start"
      data-test="introduction-start"
      :disabled="!ready"
      @click="$emit('start')"
    >
      {{ t('introduction.start') }}
    </button>
  </section>
</template>

<style scoped>
.intro {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: var(--space-4);
}

.intro__stage {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-3);
  text-align: center;
}

.intro__label {
  margin: 0;
  color: var(--color-primary);
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-black);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.intro__hint {
  max-width: 20em;
  margin: 0;
  color: var(--color-text-muted);
  font-weight: var(--font-weight-bold);
}

.intro__plays {
  display: flex;
  gap: var(--space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}

.intro__play {
  width: 14px;
  height: 14px;
  border-radius: var(--radius-pill);
  background: var(--color-border);
  transition: background 160ms ease;
}

.intro__anchor {
  max-width: 20em;
  margin: 0;
  padding: var(--space-2) var(--space-4);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
}

.intro__start {
  min-height: var(--touch-target);
  border: none;
  border-radius: var(--radius-pill);
  background: var(--color-primary);
  box-shadow: var(--shadow-md);
  color: var(--color-on-primary);
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-black);
  cursor: pointer;
}

.intro__start:disabled {
  background: var(--color-border);
  box-shadow: none;
  color: var(--color-text-muted);
  cursor: default;
}
</style>
