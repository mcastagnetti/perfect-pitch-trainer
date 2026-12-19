<script setup lang="ts">
import BottomNav from '@/components/BottomNav.vue';
import LiveRegion from '@/components/LiveRegion.vue';
import UpdateBanner from '@/components/UpdateBanner.vue';
import { useLocaleSync } from '@/composables/useLocaleSync';
import { useSessionVisibility } from '@/composables/useSessionVisibility';
import { useAudioStore } from '@/stores/audio';
import { computed } from 'vue';
import { useRoute } from 'vue-router';

useLocaleSync();
useSessionVisibility();
// Keeps the volume setting applied to the engine on every screen, not only after Home.
useAudioStore();

const route = useRoute();
const navVisible = computed(() => !route.meta.hideNav);
</script>

<template>
  <div class="app" :class="{ 'app--with-nav': navVisible }">
    <LiveRegion />
    <UpdateBanner />
    <RouterView />
    <BottomNav v-if="navVisible" />
  </div>
</template>

<style scoped>
.app {
  max-width: var(--column-max-width);
  min-height: 100dvh;
  margin: 0 auto;
  /* Landscape notches in standalone mode. */
  padding-inline: max(var(--safe-left), 0px) max(var(--safe-right), 0px);
}

.app--with-nav {
  --bottom-nav-height: calc(var(--bottom-nav-base) + var(--safe-bottom));
  padding-bottom: var(--bottom-nav-height);
}
</style>
