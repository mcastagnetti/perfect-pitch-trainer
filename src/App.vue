<script setup lang="ts"></script>

<template>
  <div class="app">
    <RouterView />
  </div>
</template>

<style scoped>
.app {
  max-width: var(--column-max-width);
  min-height: 100dvh;
  margin: 0 auto;
}
</style>
