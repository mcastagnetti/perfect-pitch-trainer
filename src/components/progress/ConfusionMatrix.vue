<script setup lang="ts">
import { useNoteNames } from '@/composables/useNoteNames';
import { confusionMatrix } from '@/core/learning/confusions';
import { useProgressStore } from '@/stores/progress';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

const { t } = useI18n();
const { display, spoken } = useNoteNames();
const progress = useProgressStore();

const matrix = computed(() => confusionMatrix(progress.history, progress.stage, progress.pool));

const rows = computed(() =>
  matrix.value.notes.map((heard, r) => ({
    heard,
    cells: matrix.value.notes.map((answered, c) => {
      const count = matrix.value.counts[r]?.[c] ?? 0;
      return {
        answered,
        count,
        diagonal: r === c,
        intensity: matrix.value.max === 0 ? 0 : count / matrix.value.max,
        label:
          count > 0
            ? t(
                'progress.confusions.cell',
                { heard: spoken(heard), answered: spoken(answered), n: count },
                count,
              )
            : undefined,
      };
    }),
  })),
);
</script>

<template>
  <section class="confusions" aria-labelledby="confusions-title">
    <h2 id="confusions-title" class="confusions__title">{{ t('progress.confusions.title') }}</h2>
    <p class="confusions__hint">{{ t('progress.confusions.hint') }}</p>
    <p v-if="matrix.total === 0" class="confusions__empty" data-test="confusions-empty">
      {{ t('progress.confusions.empty') }}
    </p>
    <div v-else class="confusions__scroll">
      <table class="confusions__table" data-test="confusion-matrix">
        <thead>
          <tr>
            <th class="confusions__corner" scope="col">
              <span class="confusions__sr">
                {{ t('progress.confusions.heard') }} / {{ t('progress.confusions.answered') }}
              </span>
            </th>
            <th
              v-for="note in matrix.notes"
              :key="note"
              scope="col"
              class="confusions__head"
              :style="{ borderBottomColor: `var(--note-${note})` }"
              :aria-label="`${t('progress.confusions.answered')} ${spoken(note)}`"
            >
              {{ display(note) }}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in rows" :key="row.heard">
            <th
              scope="row"
              class="confusions__head confusions__head--row"
              :style="{ borderRightColor: `var(--note-${row.heard})` }"
              :aria-label="`${t('progress.confusions.heard')} ${spoken(row.heard)}`"
            >
              {{ display(row.heard) }}
            </th>
            <td
              v-for="cell in row.cells"
              :key="cell.answered"
              class="confusions__cell"
              :class="{ 'confusions__cell--diagonal': cell.diagonal }"
              :style="{ '--intensity': cell.intensity }"
              :aria-label="cell.label"
              :data-count="cell.count"
              :data-heard="row.heard"
              :data-answered="cell.answered"
            >
              <template v-if="cell.count > 0">{{ cell.count }}</template>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <p class="confusions__axes" aria-hidden="true">
      {{ t('progress.confusions.heard') }} ↓ · {{ t('progress.confusions.answered') }} →
    </p>
  </section>
</template>

<style scoped>
.confusions {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-4);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-md);
}

.confusions__title {
  margin: 0;
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-bold);
}

.confusions__hint,
.confusions__empty,
.confusions__axes {
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

.confusions__scroll {
  overflow-x: auto;
}

.confusions__table {
  width: 100%;
  border-collapse: separate;
  border-spacing: 2px;
  table-layout: fixed;
  font-size: 0.6875rem;
  text-align: center;
}

.confusions__head {
  padding: 2px 0;
  border: 0 solid transparent;
  border-bottom-width: 3px;
  font-weight: var(--font-weight-black);
  white-space: nowrap;
}

.confusions__head--row {
  border-bottom-width: 0;
  border-right-width: 3px;
  padding: 0 2px;
}

.confusions__cell {
  height: 1.5rem;
  border-radius: var(--radius-sm);
  background: color-mix(in srgb, var(--color-error) calc(var(--intensity) * 75%), var(--color-bg));
  font-weight: var(--font-weight-black);
}

.confusions__cell--diagonal {
  background: var(--color-border);
  opacity: 0.5;
}

/* Dark text stays above AA on every intensity of the light red mix. */
.confusions__cell[data-count]:not([data-count='0']) {
  color: var(--color-text);
}

.confusions__sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
</style>
