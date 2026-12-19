<script setup lang="ts">
import UpdateBanner from '@/components/UpdateBanner.vue';
</script>

<template>
  <div class="app">
    <UpdateBanner />
    <RouterView />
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
</style>
