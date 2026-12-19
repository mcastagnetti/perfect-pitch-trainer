<script setup lang="ts">
import { usePwaStore } from '@/stores/pwa';
import { useI18n } from 'vue-i18n';

const { t } = useI18n();
const pwa = usePwaStore();
</script>

<template>
  <div v-if="pwa.bannerVisible" class="update-banner" role="status">
    <p class="update-banner__text">{{ t('pwa.updateAvailable') }}</p>
    <button type="button" class="update-banner__later" @click="pwa.dismiss()">
      {{ t('pwa.later') }}
    </button>
    <button type="button" class="update-banner__reload" @click="pwa.applyUpdate()">
      {{ t('pwa.reload') }}
    </button>
  </div>
</template>

<style scoped>
.update-banner {
  position: fixed;
  top: calc(var(--space-3) + var(--safe-top));
  left: 50%;
  z-index: 10;
  display: flex;
  align-items: center;
  gap: var(--space-2);
  width: calc(
    min(var(--column-max-width), 100%) - var(--space-4) * 2 - var(--safe-left) - var(--safe-right)
  );
  padding: var(--space-2) var(--space-2) var(--space-2) var(--space-4);
  transform: translateX(-50%);
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-md);
}

.update-banner__text {
  flex: 1;
  margin: 0;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-bold);
}

.update-banner button {
  min-height: var(--touch-target);
  padding: 0 var(--space-4);
  border: 0;
  border-radius: var(--radius-pill);
  font-weight: var(--font-weight-bold);
  cursor: pointer;
}

.update-banner__later {
  background: transparent;
  color: var(--color-text-muted);
}

.update-banner__reload {
  background: var(--color-primary);
  color: var(--color-on-primary);
}
</style>
