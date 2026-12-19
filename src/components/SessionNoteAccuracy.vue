<script setup lang="ts">
import NoteChip from '@/components/NoteChip.vue';
import { noteAccuracy } from '@/core/learning/note-stats';
import { sortChromatic } from '@/core/music/pitch';
import { useProgressStore } from '@/stores/progress';
import { useSessionStore } from '@/stores/session';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

const { t, locale } = useI18n();
const session = useSessionStore();
const progress = useProgressStore();

const percent = computed(() => new Intl.NumberFormat(locale.value, { style: 'percent' }));

const rows = computed(() => {
  const fragile = new Set(progress.fragile);
  return noteAccuracy(session.answers, sortChromatic(progress.pool)).map((stat) => {
    const ratio = stat.occurrences === 0 ? null : stat.correct / stat.occurrences;
    return {
      ...stat,
      ratio,
      label: ratio === null ? t('summary.notHeard') : percent.value.format(ratio),
      fragile: fragile.has(stat.pitchClass),
    };
  });
});
</script>

<template>
  <section class="note-accuracy" aria-labelledby="note-accuracy-title">
    <h2 id="note-accuracy-title" class="note-accuracy__title">{{ t('summary.perNote') }}</h2>
    <ul class="note-accuracy__list">
      <li
        v-for="row in rows"
        :key="row.pitchClass"
        class="note-accuracy__row"
        data-test="note-accuracy"
        :data-pitch-class="row.pitchClass"
      >
        <NoteChip :pitch-class="row.pitchClass" />
        <div
          class="note-accuracy__track"
          role="meter"
          :aria-label="t('summary.noteAccuracyLabel')"
          aria-valuemin="0"
          aria-valuemax="100"
          :aria-valuenow="row.ratio === null ? undefined : Math.round(row.ratio * 100)"
          :aria-valuetext="row.label"
        >
          <div
            class="note-accuracy__fill"
            :style="{
              background: `var(--note-${row.pitchClass})`,
              transform: `scaleX(${row.ratio ?? 0})`,
            }"
          />
        </div>
        <span class="note-accuracy__value">{{ row.label }}</span>
        <span v-if="row.fragile" class="note-accuracy__fragile" data-test="fragile">
          {{ t('summary.fragile') }}
        </span>
      </li>
    </ul>
    <p v-if="rows.some((r) => r.fragile)" class="note-accuracy__hint">
      {{ t('summary.fragileHint') }}
    </p>
  </section>
</template>

<style scoped>
.note-accuracy {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding: var(--space-4);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-md);
  text-align: left;
}

.note-accuracy__title {
  margin: 0;
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-bold);
}

.note-accuracy__list {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}

.note-accuracy__row {
  display: grid;
  grid-template-columns: auto 1fr minmax(3.5rem, auto);
  grid-template-areas: 'chip track value';
  align-items: center;
  column-gap: var(--space-3);
}

.note-accuracy__track {
  grid-area: track;
  height: var(--space-3);
  overflow: hidden;
  border-radius: var(--radius-pill);
  background: var(--color-border);
}

.note-accuracy__fill {
  height: 100%;
  transform-origin: left;
}

.note-accuracy__value {
  grid-area: value;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-bold);
  text-align: right;
}

.note-accuracy__fragile {
  grid-column: 2 / -1;
  justify-self: start;
  padding: 0 var(--space-2);
  border-radius: var(--radius-pill);
  background: var(--color-error);
  color: var(--color-on-primary);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-bold);
}

.note-accuracy__hint {
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}
</style>
