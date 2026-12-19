<script setup lang="ts">
import type { MascotExpression } from '@/core/mascot/mascot';

// Decorative (aria-hidden): the adjacent message carries the meaning.

withDefaults(
  defineProps<{
    expression?: MascotExpression;
    /** Sound is playing: sound waves and a vibrating fork, whatever the expression. */
    listening?: boolean;
    /** Rendered width in px, the height follows the 8:9 viewBox. */
    size?: number;
  }>(),
  { expression: 'idle', listening: false, size: 120 },
);

const CONFETTI = [
  { x: 24, y: 28, color: 'var(--note-0)', shape: 'rect' },
  { x: 134, y: 22, color: 'var(--note-7)', shape: 'circle' },
  { x: 14, y: 88, color: 'var(--note-4)', shape: 'circle' },
  { x: 146, y: 78, color: 'var(--note-1)', shape: 'rect' },
  { x: 36, y: 6, color: 'var(--note-9)', shape: 'circle' },
  { x: 120, y: 4, color: 'var(--note-11)', shape: 'rect' },
] as const;
</script>

<template>
  <svg
    class="mascot"
    :class="[`mascot--${expression}`, { 'mascot--listening': listening }]"
    :data-expression="expression"
    :width="size"
    :height="(size * 9) / 8"
    viewBox="0 0 160 180"
    aria-hidden="true"
    focusable="false"
  >
    <ellipse class="mascot__shadow" cx="80" cy="174" rx="30" ry="5" />

    <g class="mascot__body">
      <g v-if="listening" class="mascot__waves" data-test="waves">
        <path class="mascot__wave mascot__wave--1" d="M34 34 Q26 46 34 58" />
        <path class="mascot__wave mascot__wave--2" d="M22 26 Q10 46 22 66" />
        <path class="mascot__wave mascot__wave--1" d="M126 34 Q134 46 126 58" />
        <path class="mascot__wave mascot__wave--2" d="M138 26 Q150 46 138 66" />
      </g>

      <g class="mascot__fork">
        <g class="mascot__prongs">
          <path class="mascot__metal" d="M58 14 V72 a22 22 0 0 0 44 0 V14" />
          <path class="mascot__shine" d="M52 24 V60" />
          <path class="mascot__shine" d="M96 24 V40" />
        </g>
        <rect class="mascot__fill" x="56" y="88" width="48" height="78" rx="24" />
        <ellipse class="mascot__plate" cx="80" cy="122" rx="20" ry="25" />

        <g class="mascot__face" data-test="face">
          <template v-if="expression === 'idle'">
            <g class="mascot__eyes">
              <circle class="mascot__ink" cx="71" cy="116" r="4.5" />
              <circle class="mascot__ink" cx="89" cy="116" r="4.5" />
              <circle class="mascot__glint" cx="72.6" cy="114.4" r="1.5" />
              <circle class="mascot__glint" cx="90.6" cy="114.4" r="1.5" />
            </g>
            <path class="mascot__line" d="M73 128 Q80 134 87 128" />
            <ellipse class="mascot__cheek" cx="64" cy="126" rx="4" ry="2.6" />
            <ellipse class="mascot__cheek" cx="96" cy="126" rx="4" ry="2.6" />
          </template>

          <template v-else-if="expression === 'happy'">
            <path class="mascot__line" d="M65 118 Q71 109 77 118" />
            <path class="mascot__line" d="M83 118 Q89 109 95 118" />
            <path class="mascot__ink" d="M70 125 Q80 141 90 125 Z" />
            <path class="mascot__tongue" d="M75 132.5 Q80 137 85 132.5 Q80 130 75 132.5 Z" />
            <ellipse class="mascot__cheek mascot__cheek--strong" cx="63" cy="126" rx="4.5" ry="3" />
            <ellipse class="mascot__cheek mascot__cheek--strong" cx="97" cy="126" rx="4.5" ry="3" />
          </template>

          <template v-else-if="expression === 'encouraging'">
            <path class="mascot__line mascot__line--thin" d="M64 107 L76 103" />
            <path class="mascot__line mascot__line--thin" d="M84 103 L96 107" />
            <circle class="mascot__ink" cx="71" cy="116" r="5" />
            <circle class="mascot__ink" cx="89" cy="116" r="5" />
            <circle class="mascot__glint" cx="72.8" cy="114.2" r="1.8" />
            <circle class="mascot__glint" cx="90.8" cy="114.2" r="1.8" />
            <path class="mascot__line" d="M74 130 Q80 133.5 86 130" />
            <ellipse class="mascot__cheek" cx="64" cy="126" rx="4" ry="2.6" />
            <ellipse class="mascot__cheek" cx="96" cy="126" rx="4" ry="2.6" />
          </template>

          <template v-else>
            <path
              class="mascot__ink"
              d="M71 108 L73.4 114 L79.5 116 L73.4 118 L71 124 L68.6 118 L62.5 116 L68.6 114 Z"
            />
            <path
              class="mascot__ink"
              d="M89 108 L91.4 114 L97.5 116 L91.4 118 L89 124 L86.6 118 L80.5 116 L86.6 114 Z"
            />
            <path class="mascot__ink" d="M68 126 H92 Q92 145 80 145 Q68 145 68 126 Z" />
            <path class="mascot__tongue" d="M73 140 Q80 134 87 140 Q80 145 73 140 Z" />
            <ellipse class="mascot__cheek mascot__cheek--strong" cx="63" cy="126" rx="4.5" ry="3" />
            <ellipse class="mascot__cheek mascot__cheek--strong" cx="97" cy="126" rx="4.5" ry="3" />
          </template>
        </g>
      </g>
    </g>

    <g v-if="expression === 'celebrating'" class="mascot__confetti" data-test="confetti">
      <template v-for="(piece, i) in CONFETTI" :key="i">
        <circle
          v-if="piece.shape === 'circle'"
          class="mascot__piece"
          :style="{ animationDelay: `${i * 120}ms` }"
          :cx="piece.x"
          :cy="piece.y"
          r="4"
          :fill="piece.color"
        />
        <rect
          v-else
          class="mascot__piece"
          :style="{ animationDelay: `${i * 120}ms` }"
          :x="piece.x - 4"
          :y="piece.y - 3"
          width="8"
          height="6"
          rx="1.5"
          :fill="piece.color"
        />
      </template>
    </g>
  </svg>
</template>

<style scoped>
.mascot {
  display: block;
  flex: none;
  overflow: visible;
}

.mascot__shadow {
  fill: var(--color-text);
  opacity: 0.1;
}

.mascot__metal {
  fill: none;
  stroke: var(--color-primary);
  stroke-width: 22;
  stroke-linecap: round;
}

.mascot__shine {
  fill: none;
  stroke: #fff;
  stroke-width: 4;
  stroke-linecap: round;
  opacity: 0.35;
}

.mascot__fill {
  fill: var(--color-primary);
}

.mascot__plate {
  fill: #f5f4ff;
}

.mascot__ink {
  fill: var(--color-text);
}

.mascot__glint {
  fill: #fff;
}

.mascot__tongue {
  fill: #ff8fa3;
}

.mascot__line {
  fill: none;
  stroke: var(--color-text);
  stroke-width: 3.2;
  stroke-linecap: round;
}

.mascot__line--thin {
  stroke-width: 2.6;
}

.mascot__cheek {
  fill: #ffa3b5;
  opacity: 0.55;
}

.mascot__cheek--strong {
  opacity: 0.9;
}

.mascot__wave {
  fill: none;
  stroke: var(--color-primary);
  stroke-width: 4;
  stroke-linecap: round;
}

.mascot__piece {
  transform-box: fill-box;
  transform-origin: center;
}

.mascot__body,
.mascot__prongs {
  transform-box: fill-box;
  transform-origin: 50% 100%;
}

.mascot__eyes {
  transform-box: fill-box;
  transform-origin: center;
}

/* Calm: slow float and an occasional blink. */
.mascot--idle .mascot__body {
  animation: mascot-float 3.2s ease-in-out infinite;
}

.mascot--idle .mascot__eyes {
  animation: mascot-blink 4.5s infinite;
}

/* Happy: a quick double bounce. */
.mascot--happy .mascot__body {
  animation: mascot-bounce 700ms ease-out 2;
}

/* Encouraging: a soft side to side wiggle, no jumping. */
.mascot--encouraging .mascot__body {
  animation: mascot-wiggle 900ms ease-in-out 2;
}

/* Celebrating: jumps, the prongs ring, confetti twinkles. */
.mascot--celebrating .mascot__body {
  animation: mascot-jump 650ms ease-out 3;
}

.mascot--celebrating .mascot__prongs {
  animation: mascot-ring 120ms linear 12;
}

.mascot--celebrating .mascot__piece {
  animation: mascot-twinkle 1.1s ease-in-out infinite;
}

/* Listening overrides the expression motion: tilt, vibrate and pulse waves. */
.mascot--listening .mascot__body {
  animation: mascot-tilt 2.4s ease-in-out infinite;
}

.mascot--listening .mascot__prongs {
  animation: mascot-ring 90ms linear infinite;
}

.mascot--listening .mascot__eyes {
  animation: none;
}

.mascot__wave--1 {
  animation: mascot-wave 900ms ease-out infinite;
}

.mascot__wave--2 {
  animation: mascot-wave 900ms ease-out 300ms infinite;
}

@keyframes mascot-float {
  50% {
    transform: translateY(-4px);
  }
}

@keyframes mascot-blink {
  0%,
  92%,
  100% {
    transform: scaleY(1);
  }
  96% {
    transform: scaleY(0.1);
  }
}

@keyframes mascot-bounce {
  0%,
  100% {
    transform: translateY(0) scale(1, 1);
  }
  35% {
    transform: translateY(-14px) scale(0.97, 1.04);
  }
  70% {
    transform: translateY(0) scale(1.04, 0.95);
  }
}

@keyframes mascot-wiggle {
  0%,
  100% {
    transform: rotate(0);
  }
  25% {
    transform: rotate(-4deg);
  }
  75% {
    transform: rotate(4deg);
  }
}

@keyframes mascot-jump {
  0%,
  100% {
    transform: translateY(0) rotate(0);
  }
  50% {
    transform: translateY(-22px) rotate(-5deg);
  }
}

@keyframes mascot-ring {
  25% {
    transform: scaleX(1.025);
  }
  75% {
    transform: scaleX(0.975);
  }
}

@keyframes mascot-twinkle {
  0%,
  100% {
    opacity: 1;
    transform: scale(1) translateY(0);
  }
  50% {
    opacity: 0.55;
    transform: scale(0.7) translateY(-4px);
  }
}

@keyframes mascot-tilt {
  0%,
  100% {
    transform: rotate(-3deg);
  }
  50% {
    transform: rotate(3deg);
  }
}

@keyframes mascot-wave {
  0% {
    opacity: 0;
  }
  40% {
    opacity: 1;
  }
  100% {
    opacity: 0;
  }
}

@keyframes mascot-fade {
  50% {
    opacity: 0.55;
  }
}

/* Reduced motion: the body stays still; confetti and sound waves only fade. */
@media (prefers-reduced-motion: reduce) {
  .mascot__body,
  .mascot__prongs,
  .mascot__eyes {
    animation: none !important;
  }

  .mascot--celebrating .mascot__piece {
    animation: mascot-fade 1.6s ease-in-out 2;
  }
}
</style>
