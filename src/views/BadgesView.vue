<script setup lang="ts">
import BadgeIcon from '@/components/badges/BadgeIcon.vue';
import ScreenHeader from '@/components/ScreenHeader.vue';
import { BADGES } from '@/core/gamification/badges';
import { useGamificationStore } from '@/stores/gamification';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

const { t, locale } = useI18n();
const gamification = useGamificationStore();

const earnedAt = computed(() => new Map(gamification.badges.map((b) => [b.id, b.earnedAt])));
const earnedCount = computed(() => BADGES.filter((b) => earnedAt.value.has(b.id)).length);
/** Earned badges first (most recent first), then the locked ones in catalog order. */
const items = computed(() => {
  const earned = BADGES.filter((b) => earnedAt.value.has(b.id)).sort((a, b) =>
    earnedAt.value.get(b.id)! < earnedAt.value.get(a.id)! ? -1 : 1,
  );
  return [...earned, ...BADGES.filter((b) => !earnedAt.value.has(b.id))];
});

function date(iso: string): string {
  return new Intl.DateTimeFormat(locale.value, { dateStyle: 'medium' }).format(new Date(iso));
}
</script>

<template>
  <main class="screen">
    <ScreenHeader :title="t('badges.title')" />
    <p class="badges__progress" data-test="badges-progress">
      {{ t('badges.progress', { earned: earnedCount, total: BADGES.length }) }}
    </p>
    <ul class="badges__grid" :aria-label="t('badges.listAria')">
      <li
        v-for="{ id } in items"
        :key="id"
        class="badge"
        :class="{ 'badge--earned': earnedAt.has(id) }"
        data-test="badge"
        :data-badge="id"
        :data-earned="earnedAt.has(id)"
      >
        <BadgeIcon :id="id" :earned="earnedAt.has(id)" :size="72" />
        <span class="badge__name">{{ t(`badges.items.${id}.name`) }}</span>
        <span v-if="earnedAt.has(id)" class="badge__detail" data-test="badge-date">
          <span class="visually-hidden">{{ t('badges.earned') }}: </span
          >{{ t('badges.earnedOn', { date: date(earnedAt.get(id)!) }) }}
        </span>
        <span v-else class="badge__detail" data-test="badge-condition">
          <span class="visually-hidden">{{ t('badges.locked') }}: </span
          >{{ t(`badges.items.${id}.condition`) }}
        </span>
      </li>
    </ul>
  </main>
</template>

<style scoped>
.badges__progress {
  margin: calc(var(--space-3) * -1) 0 0;
  color: var(--color-text-muted);
  font-weight: var(--font-weight-bold);
}

.badges__grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-3);
  margin: 0;
  padding: 0;
  list-style: none;
}

.badge {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-4) var(--space-3);
  border: 2px dashed var(--color-border);
  border-radius: var(--radius-lg);
  background: transparent;
  text-align: center;
}

.badge--earned {
  border: 2px solid transparent;
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
}

.badge__name {
  font-weight: var(--font-weight-black);
  overflow-wrap: anywhere;
}

.badge__detail {
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  overflow-wrap: anywhere;
}

.badge:not(.badge--earned) .badge__name {
  color: var(--color-text-muted);
}

.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
</style>
