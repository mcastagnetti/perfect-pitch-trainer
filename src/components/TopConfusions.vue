<script setup lang="ts">
import { topConfusions } from '@/core/learning/confusions';
import { useNoteNames } from '@/composables/useNoteNames';
import { useSessionStore } from '@/stores/session';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

const TOP = 3;

const { t } = useI18n();
const { display, spoken } = useNoteNames();
const session = useSessionStore();

const items = computed(() =>
  topConfusions(session.answers, TOP).map((c) => ({
    key: `${c.heard}-${c.answered}`,
    heard: c.heard,
    answered: c.answered,
    text: t(
      'summary.confusions.item',
      { heard: display(c.heard), answered: display(c.answered), n: c.count },
      c.count,
    ),
    aria: t(
      'summary.confusions.item',
      { heard: spoken(c.heard), answered: spoken(c.answered), n: c.count },
      c.count,
    ),
  })),
);
</script>

<template>
  <section v-if="items.length > 0" class="confusions" aria-labelledby="top-confusions-title">
    <h2 id="top-confusions-title" class="confusions__title">{{ t('summary.confusions.title') }}</h2>
    <ol class="confusions__list">
      <li
        v-for="item in items"
        :key="item.key"
        class="confusions__item"
        data-test="top-confusion"
        :data-heard="item.heard"
        :data-answered="item.answered"
        :aria-label="item.aria"
      >
        <span
          class="confusions__swatch"
          :style="{ background: `var(--note-${item.heard})` }"
          aria-hidden="true"
        />
        {{ item.text }}
      </li>
    </ol>
  </section>
</template>

<style scoped>
.confusions {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding: var(--space-4);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-md);
  text-align: left;
}

.confusions__title {
  margin: 0;
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-bold);
}

.confusions__list {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}

.confusions__item {
  display: flex;
  align-items: center;
  gap: var(--space-3);
}

.confusions__swatch {
  flex: none;
  width: var(--space-3);
  height: var(--space-3);
  border-radius: var(--radius-pill);
}
</style>
