<script setup lang="ts">
import { useI18n } from 'vue-i18n';

const { t } = useI18n();
</script>

<template>
  <main class="home">
    <h1 class="home__title">{{ t('home.title') }}</h1>
    <p class="home__tagline">{{ t('home.tagline') }}</p>
    <p class="home__soon">{{ t('home.comingSoon') }}</p>
  </main>
</template>

<style scoped>
.home {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  justify-content: center;
  min-height: 100dvh;
  padding: var(--space-5) var(--space-4);
  padding-top: calc(var(--space-5) + var(--safe-top));
  padding-bottom: calc(var(--space-5) + var(--safe-bottom));
  text-align: center;
}

.home__title {
  margin: 0;
  color: var(--color-primary);
  font-size: var(--font-size-2xl);
  font-weight: var(--font-weight-black);
}

.home__tagline {
  margin: 0;
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-bold);
}

.home__soon {
  margin: 0;
  color: var(--color-text-muted);
}
</style>
