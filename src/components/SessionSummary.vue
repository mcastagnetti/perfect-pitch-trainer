<script setup lang="ts">
import MascotBubble from '@/components/MascotBubble.vue';
import SessionNoteAccuracy from '@/components/SessionNoteAccuracy.vue';
import SummaryBadges from '@/components/badges/SummaryBadges.vue';
import TopConfusions from '@/components/TopConfusions.vue';
import TimbreUnlockNotice from '@/components/TimbreUnlockNotice.vue';
import SummaryStreak from '@/components/gamification/SummaryStreak.vue';
import { useMascot } from '@/composables/useMascot';
import { summarySituation, type MascotSituation } from '@/core/mascot/mascot';
import type { Score } from '@/core/learning/answer';
import { useGamificationStore } from '@/stores/gamification';
import { useSessionStore } from '@/stores/session';
import { computed, onMounted, watch } from 'vue';
import { useI18n } from 'vue-i18n';

const props = defineProps<{ score: Score }>();
defineEmits<{ again: []; home: [] }>();

const { t, locale } = useI18n();

const mascot = useMascot();
const gamification = useGamificationStore();
const session = useSessionStore();
onMounted(() => mascot.react(situation()));
// Accepting the level-up can earn badges after the summary is shown.
watch(
  () => session.badgesEarned.length,
  (count, before) => {
    if (count > before) mascot.react('badge');
  },
);

/** Celebrations (spec 04) take over from the accuracy reaction, level-up first. */
function situation(): MascotSituation {
  if (session.levelUp) return 'levelUp';
  if (session.badgesEarned.length > 0) return 'badge';
  const outcome = gamification.lastSession;
  if (outcome?.goalJustReached) return 'dailyGoal';
  if (outcome?.notice?.kind === 'jokerSaved') return 'jokerSaved';
  return summarySituation(props.score.accuracy);
}

const accuracy = computed(() =>
  new Intl.NumberFormat(locale.value, { style: 'percent' }).format(props.score.accuracy),
);
</script>

<template>
  <section class="summary" aria-labelledby="summary-title">
    <h1 id="summary-title" class="summary__title">{{ t('summary.title') }}</h1>
    <MascotBubble
      :expression="mascot.expression.value"
      :message="mascot.message.value"
      :size="104"
    />
    <div class="summary__score">
      <span class="summary__accuracy" data-test="accuracy">{{ accuracy }}</span>
      <span class="summary__label">{{ t('summary.accuracy') }}</span>
      <span class="summary__detail">{{
        t('summary.detail', { correct: score.correct, answered: score.answered })
      }}</span>
    </div>
    <TimbreUnlockNotice />
    <SummaryBadges />
    <SessionNoteAccuracy />
    <TopConfusions />
    <SummaryStreak />
    <div class="summary__actions">
      <button
        type="button"
        class="summary__button summary__button--primary"
        @click="$emit('again')"
      >
        {{ t('summary.again') }}
      </button>
      <button type="button" class="summary__button" @click="$emit('home')">
        {{ t('summary.home') }}
      </button>
    </div>
  </section>
</template>

<style scoped>
.summary {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: var(--space-5);
  justify-content: space-between;
  text-align: center;
}

.summary__title {
  margin: var(--space-4) 0 0;
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-black);
}

.summary__score {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-1);
  padding: var(--space-5);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-md);
}

.summary__accuracy {
  color: var(--color-primary);
  font-size: 3.5rem;
  font-weight: var(--font-weight-black);
  line-height: 1.1;
}

.summary__label {
  font-weight: var(--font-weight-bold);
}

.summary__detail {
  color: var(--color-text-muted);
}

.summary__actions {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.summary__button {
  min-height: var(--touch-target);
  border: 2px solid var(--color-border);
  border-radius: var(--radius-pill);
  background: var(--color-surface);
  color: var(--color-text);
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-black);
  cursor: pointer;
}

.summary__button--primary {
  border-color: var(--color-primary);
  background: var(--color-primary);
  box-shadow: var(--shadow-md);
  color: var(--color-on-primary);
}
</style>
