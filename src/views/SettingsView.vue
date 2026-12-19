<script setup lang="ts">
import ScreenHeader from '@/components/ScreenHeader.vue';
import { SETTINGS_SECTIONS } from '@/components/settings/sections';
import { useI18n } from 'vue-i18n';

const { t } = useI18n();
</script>

<template>
  <main class="screen">
    <ScreenHeader :title="t('settings.title')" />
    <component :is="section.component" v-for="section in SETTINGS_SECTIONS" :key="section.id" />
    <RouterLink :to="{ name: 'about' }" class="settings__about" data-test="about-link">
      {{ t('settings.about') }}
      <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
        <path
          d="m9 5 7 7-7 7"
          fill="none"
          stroke="currentColor"
          stroke-width="2.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </RouterLink>
  </main>
</template>

<style scoped>
.settings__about {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: calc(var(--touch-target) + var(--space-3));
  padding: var(--space-2) var(--space-4);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
  color: var(--color-text);
  font-weight: var(--font-weight-bold);
  text-decoration: none;
}
</style>
