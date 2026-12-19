<script setup lang="ts">
import { BADGES, type BadgeGroup, type BadgeId } from '@/core/gamification/badges';
import { computed } from 'vue';

const props = withDefaults(defineProps<{ id: BadgeId; earned: boolean; size?: number }>(), {
  size: 72,
});

/** Medal color per badge family; locked badges drop to grey. */
const HUES: Record<BadgeGroup, { hue: string; ink: string }> = {
  start: { hue: 'var(--color-primary)', ink: 'var(--color-on-primary)' },
  notes: { hue: 'var(--note-4)', ink: 'var(--note-4-ink)' },
  chords: { hue: 'var(--note-9)', ink: 'var(--note-9-ink)' },
  // The day count is text: dark ink keeps 4.5:1 on the orange.
  habit: { hue: 'var(--color-streak)', ink: 'var(--color-text)' },
  sound: { hue: 'var(--note-7)', ink: 'var(--note-7-ink)' },
  memory: { hue: 'var(--note-10)', ink: 'var(--note-10-ink)' },
};

type Glyph =
  | { kind: 'flag' }
  | { kind: 'star' }
  | { kind: 'dots'; count: number }
  | { kind: 'stack'; count: number; ring: boolean }
  | { kind: 'flame'; days: number }
  | { kind: 'goal' }
  | { kind: 'wave'; shape: 'triangle' | 'sawtooth' | 'sine' }
  | { kind: 'anchor' }
  | { kind: 'rise' };

const GLYPHS: Record<BadgeId, Glyph> = {
  'first-session': { kind: 'flag' },
  'first-perfect': { kind: 'star' },
  'note-3': { kind: 'dots', count: 3 },
  'note-6': { kind: 'dots', count: 6 },
  'note-9': { kind: 'dots', count: 9 },
  'note-12': { kind: 'dots', count: 12 },
  'poly-2': { kind: 'stack', count: 2, ring: false },
  'poly-2-full': { kind: 'stack', count: 2, ring: true },
  'poly-3': { kind: 'stack', count: 3, ring: false },
  'poly-3-full': { kind: 'stack', count: 3, ring: true },
  'streak-7': { kind: 'flame', days: 7 },
  'streak-30': { kind: 'flame', days: 30 },
  'streak-100': { kind: 'flame', days: 100 },
  'goal-7': { kind: 'goal' },
  'timbre-triangle': { kind: 'wave', shape: 'triangle' },
  'timbre-sawtooth': { kind: 'wave', shape: 'sawtooth' },
  'timbre-sine': { kind: 'wave', shape: 'sine' },
  'anchors-3': { kind: 'anchor' },
  comeback: { kind: 'rise' },
};

const WAVES = {
  triangle: 'M-16 6 L-8 -8 L0 6 L8 -8 L16 6',
  sawtooth: 'M-16 6 L-8 -8 L-8 6 L0 -8 L0 6 L8 -8 L8 6 L16 -8',
  sine: 'M-16 0 C-12 -14 -4 -14 0 0 S12 14 16 0',
} as const;

const STAR =
  'M0 -15 L4.4 -5 L15 -4.2 L7 3.2 L9.3 13.8 L0 8.3 L-9.3 13.8 L-7 3.2 L-15 -4.2 L-4.4 -5 Z';
const FLAME =
  'M0 -16c2 6 10 11 10 21a10 10 0 0 1-20 0c0-4.6 2.4-7.8 4.8-10.2.6 3 2 5.2 4.2 6.2C-1 -3 -.7 -10 0 -16z';

const glyph = computed(() => GLYPHS[props.id]);
const colors = computed(() => HUES[BADGES.find((b) => b.id === props.id)?.group ?? 'start']);

/** Points of the `count` dots around a ring of radius 13. */
const dots = computed(() => {
  const g = glyph.value;
  if (g.kind !== 'dots') return [];
  return Array.from({ length: g.count }, (_, i) => {
    const angle = (i / g.count) * Math.PI * 2 - Math.PI / 2;
    return { x: Math.cos(angle) * 13, y: Math.sin(angle) * 13 };
  });
});
</script>

<template>
  <svg
    class="badge-icon"
    :class="{ 'badge-icon--earned': earned }"
    :style="{ '--badge-hue': colors.hue, '--badge-ink': colors.ink }"
    viewBox="-24 -24 48 48"
    :width="size"
    :height="size"
    aria-hidden="true"
    data-test="badge-icon"
  >
    <circle class="badge-icon__medal" r="22" />
    <circle class="badge-icon__rim" r="18.5" />
    <g class="badge-icon__glyph">
      <path v-if="glyph.kind === 'flag'" d="M-8 14 V-14 M-8 -13 H10 L5 -6 L10 1 H-8" />
      <path v-else-if="glyph.kind === 'star'" :d="STAR" />
      <template v-else-if="glyph.kind === 'dots'">
        <circle v-for="(dot, i) in dots" :key="i" :cx="dot.x" :cy="dot.y" r="2.6" class="fill" />
      </template>
      <template v-else-if="glyph.kind === 'stack'">
        <circle
          v-for="i in glyph.count"
          :key="i"
          cx="0"
          :cy="(i - 1 - (glyph.count - 1) / 2) * 11"
          r="4"
          class="fill"
        />
        <circle v-if="glyph.ring" r="15" />
      </template>
      <template v-else-if="glyph.kind === 'flame'">
        <path :d="FLAME" transform="translate(0 -5) scale(.62)" />
        <text class="badge-icon__text" y="14.5" text-anchor="middle">{{ glyph.days }}</text>
      </template>
      <template v-else-if="glyph.kind === 'goal'">
        <circle r="13" />
        <path d="M-6 0 L-2 5 L7 -5" />
      </template>
      <path v-else-if="glyph.kind === 'wave'" :d="WAVES[glyph.shape]" />
      <template v-else-if="glyph.kind === 'anchor'">
        <circle cy="-11" r="3.5" />
        <path d="M0 -7.5 V13 M-6 -2 H6 M-13 3 C-12 11 -6 14 0 14 C6 14 12 11 13 3" />
      </template>
      <path v-else d="M-13 10 L-3 0 L3 6 L13 -9 M5 -10 H14 V-1" />
    </g>
  </svg>
</template>

<style scoped>
.badge-icon {
  flex: none;
}

.badge-icon__medal {
  fill: var(--color-border);
}

.badge-icon__rim {
  fill: var(--color-surface);
  stroke: var(--color-surface);
  stroke-width: 1;
  opacity: 0.55;
}

.badge-icon__glyph {
  fill: none;
  stroke: var(--color-text-muted);
  stroke-width: 2.4;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.badge-icon__glyph .fill {
  fill: var(--color-text-muted);
  stroke: none;
}

.badge-icon__text {
  fill: var(--color-text-muted);
  stroke: none;
  font-family: var(--font-family);
  font-size: 11px;
  font-weight: var(--font-weight-black);
}

.badge-icon--earned .badge-icon__medal {
  fill: var(--badge-hue);
}

.badge-icon--earned .badge-icon__rim {
  fill: var(--badge-hue);
  stroke: var(--color-surface);
  opacity: 1;
}

.badge-icon--earned .badge-icon__glyph {
  stroke: var(--badge-ink);
}

.badge-icon--earned .badge-icon__glyph .fill,
.badge-icon--earned .badge-icon__text {
  fill: var(--badge-ink);
}
</style>
