<script setup lang="ts">
import ScreenHeader from '@/components/ScreenHeader.vue';
import { useI18n } from 'vue-i18n';
import { useRoute } from 'vue-router';

const { t } = useI18n();
const route = useRoute();
</script>

<template>
  <main class="screen">
    <ScreenHeader :title="t(route.meta.titleKey ?? 'nav.home')" />
    <p class="placeholder__text">{{ t('placeholder.comingSoon') }}</p>
  </main>
</template>

<style scoped>
.placeholder__text {
  margin: 0;
  color: var(--color-text-muted);
}
</style>
