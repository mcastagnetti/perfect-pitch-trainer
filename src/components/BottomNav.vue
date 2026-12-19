<script setup lang="ts">
import { useI18n } from 'vue-i18n';

const { t } = useI18n();

const ITEMS = [
  { name: 'home', key: 'home', icon: 'M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z' },
  { name: 'progress', key: 'progress', icon: 'M5 20V12M12 20V5M19 20v-5' },
  {
    name: 'badges',
    key: 'badges',
    icon: 'M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.3-4.1 5.9-.9z',
  },
  {
    name: 'settings',
    key: 'settings',
    icon: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4v6M9 14v6',
  },
] as const;
</script>

<template>
  <nav class="bottom-nav" :aria-label="t('nav.label')">
    <RouterLink
      v-for="item in ITEMS"
      :key="item.name"
      :to="{ name: item.name }"
      class="bottom-nav__item"
    >
      <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
        <path
          :d="item.icon"
          fill="none"
          stroke="currentColor"
          stroke-width="2.2"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
      <span>{{ t(`nav.${item.key}`) }}</span>
    </RouterLink>
  </nav>
</template>

<style scoped>
.bottom-nav {
  position: fixed;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 10;
  display: flex;
  max-width: var(--column-max-width);
  margin: 0 auto;
  padding-bottom: var(--safe-bottom);
  border-top: 1px solid var(--color-border);
  background: var(--color-surface);
}

.bottom-nav__item {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  min-height: var(--bottom-nav-base);
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-bold);
  text-decoration: none;
}

.bottom-nav__item.router-link-active {
  color: var(--color-primary);
}
</style>
