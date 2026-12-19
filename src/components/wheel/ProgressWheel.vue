<script setup lang="ts">
import { useNoteNames } from '@/composables/useNoteNames';
import type { SegmentState, WheelRing } from '@/core/learning/wheel';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import {
  LABEL_RADIUS,
  polar,
  RING_RADII,
  segmentCenterAngle,
  segmentPath,
  type Point,
} from './geometry';

const props = withDefaults(
  defineProps<{
    /** From `progressWheel()`: outer ring (1 voice) first. */
    rings: readonly WheelRing[];
    /** Width and height in px. */
    size?: number;
    /** Note names around the wheel, so color is never the only carrier. */
    labels?: boolean;
  }>(),
  { size: 200, labels: true },
);

const { t } = useI18n();
const { display, spoken } = useNoteNames();

interface DrawnSegment {
  key: string;
  voices: number;
  pitchClass: number;
  state: SegmentState;
  path: string;
  dot: Point | null;
}

const segments = computed<DrawnSegment[]>(() =>
  props.rings.flatMap((ring, ringIndex) => {
    const { inner, outer } = RING_RADII[ringIndex]!;
    return ring.segments.map((segment, index) => ({
      key: `${ring.voices}-${segment.pitchClass}`,
      voices: ring.voices,
      pitchClass: segment.pitchClass,
      state: segment.state,
      path: segmentPath(index, inner, outer),
      dot: segment.state === 'fragile' ? polar(outer - 4.5, segmentCenterAngle(index)) : null,
    }));
  }),
);

const labelPositions = computed(() =>
  (props.rings[0]?.segments ?? []).map((segment, index) => ({
    pitchClass: segment.pitchClass,
    state: segment.state,
    ...polar(LABEL_RADIUS, segmentCenterAngle(index)),
  })),
);

const summary = computed(() => {
  const current = [...props.rings].reverse().find((ring) => ring.reached) ?? props.rings[0];
  if (!current) return '';
  const names = (state: SegmentState[]) => {
    const list = current.segments
      .filter((s) => state.includes(s.state))
      .map((s) => spoken(s.pitchClass) || String(s.pitchClass));
    return list.length ? list.join(', ') : t('wheel.none');
  };
  return t('wheel.aria', {
    voices: t('wheel.voices', { n: current.voices }, current.voices),
    mastered: names(['mastered']),
    training: names(['pool']),
    fragile: names(['fragile']),
  });
});
</script>

<template>
  <svg
    class="progress-wheel"
    viewBox="0 0 200 200"
    role="img"
    :aria-label="summary"
    :width="size"
    :height="size"
    data-test="progress-wheel"
  >
    <g
      v-for="segment in segments"
      :key="segment.key"
      class="progress-wheel__segment"
      :class="`progress-wheel__segment--${segment.state}`"
      :style="{ '--segment-color': `var(--note-${segment.pitchClass})` }"
      data-test="wheel-segment"
      :data-voices="segment.voices"
      :data-pitch-class="segment.pitchClass"
      :data-state="segment.state"
    >
      <path :d="segment.path" />
      <circle
        v-if="segment.dot"
        class="progress-wheel__warning"
        :cx="segment.dot.x"
        :cy="segment.dot.y"
        r="4"
      />
    </g>
    <g v-if="labels" aria-hidden="true">
      <text
        v-for="label in labelPositions"
        :key="label.pitchClass"
        class="progress-wheel__label"
        :class="{ 'progress-wheel__label--out': label.state === 'out' }"
        :x="label.x"
        :y="label.y"
        text-anchor="middle"
        dominant-baseline="central"
      >
        {{ display(label.pitchClass) }}
      </text>
    </g>
  </svg>
</template>

<style scoped>
.progress-wheel {
  display: block;
  flex-shrink: 0;
  /* Wide labels (Ré♯) at 3 and 9 o'clock reach past the viewBox. */
  overflow: visible;
}

.progress-wheel__segment path {
  stroke-linejoin: round;
}

/* Not in pool: light grey, no outline. */
.progress-wheel__segment--out path {
  fill: var(--color-border);
}

/* In pool, not mastered: colored outline on the surface color. */
.progress-wheel__segment--pool path {
  fill: var(--color-surface);
  stroke: var(--segment-color);
  stroke-width: 2.5;
}

/* Mastered and fragile: filled with the note color. */
.progress-wheel__segment--mastered path,
.progress-wheel__segment--fragile path {
  fill: var(--segment-color);
}

.progress-wheel__warning {
  fill: var(--color-warning);
  stroke: var(--color-surface);
  stroke-width: 1.5;
}

.progress-wheel__label {
  fill: var(--color-text);
  font-family: var(--font-family);
  font-size: 13px;
  font-weight: var(--font-weight-black);
}

.progress-wheel__label--out {
  fill: var(--color-text-muted);
  font-weight: var(--font-weight-bold);
}
</style>
