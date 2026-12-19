<script setup lang="ts">
import { useStageLabel } from '@/composables/useStageLabel';
import { useProgressStore } from '@/stores/progress';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

const { t, locale } = useI18n();
const progress = useProgressStore();
const stageLabel = useStageLabel();

const dateFormat = computed(() => new Intl.DateTimeFormat(locale.value, { dateStyle: 'long' }));

/** Newest first. The starting stage is not a level-up, so it has no entry. */
const entries = computed(() =>
  [...progress.stageHistory].reverse().map((entry) => {
    const date = dateFormat.value.format(new Date(entry.reachedAt));
    const label = stageLabel(entry.stage);
    return {
      key: entry.reachedAt,
      date,
      label,
      aria: t('progress.history.entry', { stage: label, date }),
    };
  }),
);
</script>

<template>
  <section class="history" aria-labelledby="history-title">
    <h2 id="history-title" class="history__title">{{ t('progress.history.title') }}</h2>
    <p v-if="entries.length === 0" class="history__empty" data-test="history-empty">
      {{ t('progress.history.empty') }}
    </p>
    <ol v-else class="history__list">
      <li
        v-for="entry in entries"
        :key="entry.key"
        class="history__entry"
        data-test="history-entry"
        :aria-label="entry.aria"
      >
        <span class="history__stage">{{ entry.label }}</span>
        <time class="history__date" :datetime="entry.key">{{ entry.date }}</time>
      </li>
    </ol>
  </section>
</template>

<style scoped>
.history {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding: var(--space-4);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-md);
}

.history__title {
  margin: 0;
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-bold);
}

.history__empty {
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

.history__list {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}

.history__entry {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-1) var(--space-3);
  padding-bottom: var(--space-2);
  border-bottom: 1px solid var(--color-border);
}

.history__stage {
  font-weight: var(--font-weight-black);
}

.history__date {
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}
</style>
