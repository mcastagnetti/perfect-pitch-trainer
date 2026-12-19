<script setup lang="ts">
import { useGamificationStore } from '@/stores/gamification';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import GamificationIcon from './GamificationIcon.vue';
import GoalRing from './GoalRing.vue';
import StreakNotice from './StreakNotice.vue';

const { t } = useI18n();
const gamification = useGamificationStore();
const outcome = computed(() => gamification.lastSession);
</script>

<template>
  <section v-if="outcome" class="summary-streak" data-test="summary-streak">
    <StreakNotice v-if="outcome.notice" :notice="outcome.notice" />
    <div class="summary-streak__row">
      <div class="summary-streak__goal">
        <GoalRing :done="outcome.completed" :goal="outcome.goal" :size="56" />
        <span class="summary-streak__label">{{
          outcome.goalJustReached ? t('goal.reached') : t('goal.label')
        }}</span>
      </div>
      <div class="summary-streak__streak" data-test="streak">
        <GamificationIcon name="flame" :size="28" />
        <span class="summary-streak__value">{{
          t('streak.days', { n: outcome.streak }, outcome.streak)
        }}</span>
        <span v-if="outcome.streakIncreased" class="summary-streak__increase">{{
          t('streak.increased')
        }}</span>
      </div>
    </div>
    <p v-if="outcome.jokerEarned" class="summary-streak__joker">
      <GamificationIcon name="joker" :size="20" />
      {{ t('streak.jokerEarned') }}
    </p>
  </section>
</template>

<style scoped>
.summary-streak {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.summary-streak__row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--space-3);
}

.summary-streak__goal,
.summary-streak__streak {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-1);
  padding: var(--space-3);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
}

.summary-streak__label {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-bold);
}

.summary-streak__value {
  font-weight: var(--font-weight-black);
}

.summary-streak__increase {
  color: var(--color-success);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-bold);
}

.summary-streak__joker {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  margin: 0;
  font-weight: var(--font-weight-bold);
}
</style>
