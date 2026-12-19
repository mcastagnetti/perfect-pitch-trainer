<script setup lang="ts">
withDefaults(defineProps<{ name: 'flame' | 'joker'; muted?: boolean; size?: number }>(), {
  muted: false,
  size: 24,
});

const PATHS = {
  flame:
    'M12 2c1 3.5 5 6 5 11a5 5 0 0 1-10 0c0-2.3 1.2-3.9 2.4-5.1.3 1.5 1 2.6 2.1 3.1C11 8.6 11.3 5 12 2z',
  joker: 'M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.5 6.6 19.5l1.2-6-4.5-4.2 6.1-.7z',
} as const;
</script>

<template>
  <svg
    class="gamification-icon"
    :class="[`gamification-icon--${name}`, { 'gamification-icon--muted': muted }]"
    viewBox="0 0 24 24"
    :width="size"
    :height="size"
    aria-hidden="true"
  >
    <path :d="PATHS[name]" stroke-linejoin="round" stroke-width="1.5" />
  </svg>
</template>

<style scoped>
.gamification-icon--flame {
  fill: var(--color-streak);
  stroke: var(--color-streak);
}

.gamification-icon--joker {
  fill: var(--color-joker);
  stroke: var(--color-joker);
}

.gamification-icon--muted {
  fill: none;
  stroke: var(--color-border);
}
</style>
