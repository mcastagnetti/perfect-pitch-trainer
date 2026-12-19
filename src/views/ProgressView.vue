<script setup lang="ts">
import ScreenHeader from '@/components/ScreenHeader.vue';
import ConfusionMatrix from '@/components/progress/ConfusionMatrix.vue';
import DailyAccuracyChart from '@/components/progress/DailyAccuracyChart.vue';
import NotePeriodAccuracy from '@/components/progress/NotePeriodAccuracy.vue';
import StageHistory from '@/components/progress/StageHistory.vue';
import ProgressWheel from '@/components/wheel/ProgressWheel.vue';
import WheelLegend from '@/components/wheel/WheelLegend.vue';
import { useStageLabel } from '@/composables/useStageLabel';
import { localDay } from '@/core/gamification/days';
import { useServices } from '@/services';
import { useProgressStore } from '@/stores/progress';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

const { t } = useI18n();
const { clock } = useServices();
const progress = useProgressStore();
const stageLabel = useStageLabel();

// Read once on entering the screen: it is rebuilt on every visit.
const today = localDay(new Date(clock()));
const hasAnswers = computed(() => progress.history.length > 0);
</script>

<template>
  <main class="screen progress">
    <ScreenHeader :title="t('nav.progress')" />
    <section
      class="progress__wheel"
      :aria-label="t('progress.wheel')"
      data-test="progress-wheel-card"
    >
      <ProgressWheel :rings="progress.wheel" :size="240" />
      <p class="progress__stage" data-test="stage-label">{{ stageLabel(progress.stage) }}</p>
      <WheelLegend />
    </section>
    <p v-if="!hasAnswers" class="progress__empty" data-test="progress-empty">
      {{ t('progress.empty') }}
    </p>
    <template v-else>
      <NotePeriodAccuracy :today="today" />
      <DailyAccuracyChart :today="today" />
      <ConfusionMatrix />
    </template>
    <StageHistory />
  </main>
</template>

<style scoped>
.progress__wheel {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-5) var(--space-4) var(--space-4);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-md);
}

.progress__stage {
  margin: 0;
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-black);
}

.progress__empty {
  margin: 0;
  color: var(--color-text-muted);
  text-align: center;
}
</style>
