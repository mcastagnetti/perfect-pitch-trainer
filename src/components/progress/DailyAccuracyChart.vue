<script setup lang="ts">
import { dailyAccuracy } from '@/core/learning/history-stats';
import { useProgressStore } from '@/stores/progress';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

const props = withDefaults(defineProps<{ today: string; days?: number }>(), { days: 30 });

// Level-up threshold (spec 01), drawn as a reference line.
const TARGET = 0.9;
const WIDTH = 320;
const HEIGHT = 140;
const LEFT = 34;
const TOP = 8;
const BOTTOM = 22;
const PLOT_HEIGHT = HEIGHT - TOP - BOTTOM;
const PLOT_WIDTH = WIDTH - LEFT - 4;

const { t, locale } = useI18n();
const progress = useProgressStore();

const percent = computed(() => new Intl.NumberFormat(locale.value, { style: 'percent' }));
const dateFormat = computed(
  () => new Intl.DateTimeFormat(locale.value, { day: 'numeric', month: 'short' }),
);

const series = computed(() => dailyAccuracy(progress.history, props.today, props.days));
const active = computed(() => series.value.filter((d) => d.answered > 0).length);

const slot = computed(() => PLOT_WIDTH / props.days);
const barWidth = computed(() => Math.max(2, slot.value - 3));

const bars = computed(() =>
  series.value.map((d, index) => {
    const [year = 0, month = 1, date = 1] = d.day.split('-').map(Number);
    const value =
      d.accuracy === null ? t('progress.daily.noAnswer') : percent.value.format(d.accuracy);
    const height = d.accuracy === null ? 0 : Math.max(2, d.accuracy * PLOT_HEIGHT);
    return {
      day: d.day,
      x: LEFT + index * slot.value + (slot.value - barWidth.value) / 2,
      y: TOP + PLOT_HEIGHT - height,
      height,
      empty: d.accuracy === null,
      label: t('progress.daily.day', {
        date: dateFormat.value.format(new Date(year, month - 1, date)),
        value,
      }),
    };
  }),
);

const targetY = TOP + PLOT_HEIGHT * (1 - TARGET);
const gridLines = [0, 0.5, 1].map((ratio) => ({
  y: TOP + PLOT_HEIGHT * (1 - ratio),
  label: percent.value.format(ratio),
}));
</script>

<template>
  <section class="daily" aria-labelledby="daily-title">
    <h2 id="daily-title" class="daily__title">{{ t('progress.daily.title') }}</h2>
    <svg
      class="daily__chart"
      :viewBox="`0 0 ${WIDTH} ${HEIGHT}`"
      role="img"
      :aria-label="t('progress.daily.aria', { days, active })"
      data-test="daily-chart"
    >
      <g class="daily__grid">
        <template v-for="line in gridLines" :key="line.y">
          <line :x1="LEFT" :x2="WIDTH - 4" :y1="line.y" :y2="line.y" />
          <text :x="LEFT - 6" :y="line.y + 4" text-anchor="end">{{ line.label }}</text>
        </template>
      </g>
      <line class="daily__target" :x1="LEFT" :x2="WIDTH - 4" :y1="targetY" :y2="targetY" />
      <g>
        <template v-for="bar in bars" :key="bar.day">
          <rect
            v-if="!bar.empty"
            class="daily__bar"
            data-test="daily-bar"
            :data-day="bar.day"
            :x="bar.x"
            :y="bar.y"
            :width="barWidth"
            :height="bar.height"
            rx="1.5"
          >
            <title>{{ bar.label }}</title>
          </rect>
          <rect
            v-else
            class="daily__none"
            :x="bar.x"
            :y="TOP + PLOT_HEIGHT - 1"
            :width="barWidth"
            height="1"
          >
            <title>{{ bar.label }}</title>
          </rect>
        </template>
      </g>
      <g class="daily__axis">
        <text :x="LEFT" :y="HEIGHT - 5" text-anchor="start">
          {{ t('progress.daily.start', { n: days - 1 }) }}
        </text>
        <text :x="WIDTH - 4" :y="HEIGHT - 5" text-anchor="end">
          {{ t('progress.daily.today') }}
        </text>
      </g>
    </svg>
    <p class="daily__legend">
      <svg viewBox="0 0 24 6" width="24" height="6" aria-hidden="true">
        <line x1="0" x2="24" y1="3" y2="3" class="daily__target" />
      </svg>
      {{ t('progress.daily.target') }}
    </p>
    <p v-if="active === 0" class="daily__empty" data-test="daily-empty">
      {{ t('progress.daily.noData', { days }) }}
    </p>
  </section>
</template>

<style scoped>
.daily {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-4);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-md);
}

.daily__title {
  margin: 0;
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-bold);
}

.daily__chart {
  width: 100%;
  height: auto;
}

.daily__grid line {
  stroke: var(--color-border);
  stroke-width: 1;
}

.daily__grid text,
.daily__axis text {
  fill: var(--color-text-muted);
  font-size: 10px;
  font-weight: var(--font-weight-bold);
}

.daily__bar {
  fill: var(--color-primary);
}

.daily__none {
  fill: var(--color-border);
}

.daily__target {
  stroke: var(--color-success);
  stroke-width: 1.5;
  stroke-dasharray: 4 3;
}

.daily__legend {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

.daily__empty {
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}
</style>
