<script setup lang="ts">
import { MAX_JOKERS } from '@/core/gamification/streak';
import { useGamificationStore } from '@/stores/gamification';
import { onBeforeUnmount } from 'vue';
import { useI18n } from 'vue-i18n';
import GamificationIcon from './GamificationIcon.vue';
import GoalRing from './GoalRing.vue';
import StreakNotice from './StreakNotice.vue';

const { t } = useI18n();
const gamification = useGamificationStore();

// The notice explains what happened since the last visit: shown on this visit only.
onBeforeUnmount(() => gamification.dismissNotice());
</script>

<template>
  <section class="home-streak" :aria-label="t('streak.label')">
    <StreakNotice v-if="gamification.notice" :notice="gamification.notice" />
    <div class="home-streak__stats">
      <div class="home-streak__stat" data-test="streak">
        <GamificationIcon name="flame" :muted="gamification.streak === 0" :size="32" />
        <span class="home-streak__value">{{
          t('streak.days', { n: gamification.streak }, gamification.streak)
        }}</span>
        <span class="home-streak__label">{{ t('streak.label') }}</span>
      </div>
      <div class="home-streak__stat">
        <GoalRing :done="gamification.completedToday" :goal="gamification.dailyGoal" :size="64" />
        <span class="home-streak__label">{{ t('goal.label') }}</span>
      </div>
      <div
        class="home-streak__stat"
        role="img"
        data-test="jokers"
        :aria-label="
          t('streak.jokersHeld', { n: gamification.jokers, max: MAX_JOKERS }, gamification.jokers)
        "
      >
        <span class="home-streak__jokers">
          <GamificationIcon
            v-for="slot in MAX_JOKERS"
            :key="slot"
            name="joker"
            :muted="slot > gamification.jokers"
            :size="28"
          />
        </span>
        <span class="home-streak__label" aria-hidden="true">{{ t('streak.jokers') }}</span>
      </div>
    </div>
  </section>
</template>

<style scoped>
.home-streak {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.home-streak__stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: var(--space-2);
  padding: var(--space-3);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
}

.home-streak__stat {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  gap: var(--space-1);
}

.home-streak__value {
  font-weight: var(--font-weight-black);
}

.home-streak__label {
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-bold);
}

.home-streak__jokers {
  display: flex;
  gap: var(--space-1);
  min-height: 40px;
  align-items: center;
}
</style>
