<script setup lang="ts">
import BadgeIcon from '@/components/badges/BadgeIcon.vue';
import { useAnnouncer } from '@/composables/useAnnouncer';
import { useSessionStore } from '@/stores/session';
import { watch } from 'vue';
import { useI18n } from 'vue-i18n';

const { t } = useI18n();
const session = useSessionStore();
const { announce } = useAnnouncer();

// Badges earned with the summary are part of its announcement (useSessionAnnouncements); this
// covers the ones earned later, when a level-up is accepted.
watch(
  () => session.badgesEarned.length,
  (count, before) => {
    if (count > before) announce(titles(session.badgesEarned.slice(before)));
  },
);

function titles(ids: readonly string[]): string {
  return ids
    .map((id) => t('badges.summaryTitle', { name: t(`badges.items.${id}.name`) }))
    .join('. ');
}
</script>

<template>
  <ul v-if="session.badgesEarned.length > 0" class="summary-badges" data-test="summary-badges">
    <li
      v-for="id in session.badgesEarned"
      :key="id"
      class="summary-badges__item"
      data-test="badge-earned"
      :data-badge="id"
    >
      <BadgeIcon :id="id" earned :size="56" />
      <span class="summary-badges__text">
        <span class="summary-badges__title">{{
          t('badges.summaryTitle', { name: t(`badges.items.${id}.name`) })
        }}</span>
        <span class="summary-badges__condition">{{ t(`badges.items.${id}.condition`) }}</span>
      </span>
    </li>
  </ul>
</template>

<style scoped>
.summary-badges {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  margin: 0;
  padding: 0;
  list-style: none;
}

.summary-badges__item {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-4);
  border: 2px solid var(--color-primary);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
  text-align: left;
  animation: badge-pop 400ms ease-out;
}

.summary-badges__text {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

.summary-badges__title {
  color: var(--color-primary);
  font-weight: var(--font-weight-black);
}

.summary-badges__condition {
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

@keyframes badge-pop {
  from {
    opacity: 0;
    transform: scale(0.92);
  }
}

@keyframes badge-fade {
  from {
    opacity: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .summary-badges__item {
    animation-name: badge-fade;
  }
}
</style>
