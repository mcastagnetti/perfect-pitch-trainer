<script setup lang="ts">
import { useProgressStore } from '@/stores/progress';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import ProgressWheel from './ProgressWheel.vue';

const { t } = useI18n();
const progress = useProgressStore();

/** "4 notes" or "2 voices, 6 notes" (spec 05, Home). */
const stageLabel = computed(() => {
  const { voices, poolSize } = progress.stage;
  return voices === 1
    ? t('wheel.stageSingle', { count: poolSize })
    : t('wheel.stagePoly', { voices, count: poolSize });
});
const masteredCount = computed(() => progress.mastered.length);
</script>

<template>
  <section class="home-progress" :aria-label="t('wheel.label')" data-test="home-progress">
    <ProgressWheel :rings="progress.wheel" :size="160" />
    <div class="home-progress__text">
      <span class="home-progress__caption">{{ t('wheel.stageLabel') }}</span>
      <p class="home-progress__stage" data-test="stage-label">{{ stageLabel }}</p>
      <p class="home-progress__mastered" data-test="mastered-count">
        {{ t('wheel.masteredCount', { n: masteredCount }, masteredCount) }}
      </p>
    </div>
  </section>
</template>

<style scoped>
.home-progress {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
  text-align: left;
}

.home-progress__text {
  display: flex;
  flex-direction: column;
  flex: 1;
  gap: var(--space-1);
  min-width: 0;
}

.home-progress__caption {
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-bold);
}

.home-progress__stage {
  margin: 0;
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-black);
}

.home-progress__mastered {
  margin: 0;
  color: var(--color-text-muted);
  font-weight: var(--font-weight-bold);
}
</style>
