<script setup lang="ts">
import NoteChip from '@/components/NoteChip.vue';
import { useNoteNames } from '@/composables/useNoteNames';
import { periodNoteAccuracy } from '@/core/learning/history-stats';
import { sortChromatic } from '@/core/music/pitch';
import { useProgressStore } from '@/stores/progress';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

const props = defineProps<{ today: string }>();

const PERIODS = [7, 30] as const;

const { t, locale } = useI18n();
const { spoken } = useNoteNames();
const progress = useProgressStore();

const percent = computed(() => new Intl.NumberFormat(locale.value, { style: 'percent' }));

const rows = computed(() => {
  const notes = sortChromatic(progress.pool);
  const byPeriod = PERIODS.map((days) =>
    periodNoteAccuracy(progress.history, progress.stage, notes, props.today, days),
  );
  return notes.map((pitchClass, index) => ({
    pitchClass,
    periods: PERIODS.map((days, p) => {
      const stat = byPeriod[p]?.[index];
      const ratio = !stat || stat.occurrences === 0 ? null : stat.correct / stat.occurrences;
      const label = ratio === null ? t('progress.perNote.none') : percent.value.format(ratio);
      return {
        days,
        ratio,
        label,
        aria: t('progress.perNote.aria', {
          note: spoken(pitchClass),
          period: t(`progress.perNote.last${days}`),
          value: label,
        }),
      };
    }),
  }));
});
</script>

<template>
  <section class="period-accuracy" aria-labelledby="period-accuracy-title">
    <h2 id="period-accuracy-title" class="period-accuracy__title">
      {{ t('progress.perNote.title') }}
    </h2>
    <p class="period-accuracy__hint">{{ t('progress.perNote.hint') }}</p>
    <ul class="period-accuracy__list">
      <li
        v-for="row in rows"
        :key="row.pitchClass"
        class="period-accuracy__row"
        data-test="period-accuracy"
        :data-pitch-class="row.pitchClass"
      >
        <NoteChip :pitch-class="row.pitchClass" />
        <div class="period-accuracy__periods">
          <div v-for="period in row.periods" :key="period.days" class="period-accuracy__period">
            <span class="period-accuracy__period-label">
              {{ t(`progress.perNote.last${period.days}`) }}
            </span>
            <div
              class="period-accuracy__track"
              role="meter"
              :aria-label="period.aria"
              aria-valuemin="0"
              aria-valuemax="100"
              :aria-valuenow="period.ratio === null ? undefined : Math.round(period.ratio * 100)"
              :aria-valuetext="period.label"
            >
              <div
                class="period-accuracy__fill"
                :style="{
                  background: `var(--note-${row.pitchClass})`,
                  transform: `scaleX(${period.ratio ?? 0})`,
                }"
              />
            </div>
            <span class="period-accuracy__value" :data-test="`value-${period.days}`">
              {{ period.label }}
            </span>
          </div>
        </div>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.period-accuracy {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding: var(--space-4);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-md);
}

.period-accuracy__title {
  margin: 0;
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-bold);
}

.period-accuracy__hint {
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

.period-accuracy__list {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  margin: 0;
  padding: 0;
  list-style: none;
}

.period-accuracy__row {
  display: grid;
  grid-template-columns: auto 1fr;
  align-items: center;
  column-gap: var(--space-3);
}

.period-accuracy__periods {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

.period-accuracy__period {
  display: grid;
  grid-template-columns: 4.5rem 1fr minmax(4.5rem, auto);
  align-items: center;
  column-gap: var(--space-2);
  font-size: var(--font-size-sm);
}

.period-accuracy__period-label {
  color: var(--color-text-muted);
}

.period-accuracy__track {
  height: var(--space-2);
  overflow: hidden;
  border-radius: var(--radius-pill);
  background: var(--color-border);
}

.period-accuracy__fill {
  height: 100%;
  transform-origin: left;
}

.period-accuracy__value {
  font-weight: var(--font-weight-bold);
  text-align: right;
}
</style>
