<script setup lang="ts">
import type { StreakNotice } from '@/core/gamification/streak';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

const props = defineProps<{ notice: StreakNotice }>();
const { t } = useI18n();

const text = computed(() =>
  props.notice.kind === 'jokerSaved'
    ? t('streak.jokerSaved', { streak: props.notice.streak }, props.notice.jokersSpent)
    : t('streak.lost', { streak: props.notice.streak }),
);
</script>

<template>
  <p class="streak-notice" role="status" data-test="streak-notice">{{ text }}</p>
</template>

<style scoped>
.streak-notice {
  margin: 0;
  padding: var(--space-2) var(--space-4);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
  font-weight: var(--font-weight-bold);
}
</style>
