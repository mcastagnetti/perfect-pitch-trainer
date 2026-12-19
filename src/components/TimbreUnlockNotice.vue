<script setup lang="ts">
import { useSessionStore } from '@/stores/session';
import { useI18n } from 'vue-i18n';

const { t } = useI18n();
const session = useSessionStore();
</script>

<template>
  <p
    v-for="timbre in session.timbreUnlocks"
    :key="timbre"
    class="timbre-unlock"
    data-test="timbre-unlock"
    role="status"
  >
    <span class="timbre-unlock__title">{{
      t('summary.timbreUnlocked', { timbre: t(`timbres.${timbre}`) })
    }}</span>
    <span class="timbre-unlock__hint">{{ t('summary.timbreUnlockedHint') }}</span>
  </p>
</template>

<style scoped>
.timbre-unlock {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  margin: 0;
  padding: var(--space-3) var(--space-4);
  border: 2px solid var(--color-primary);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
}

.timbre-unlock__title {
  color: var(--color-primary);
  font-weight: var(--font-weight-black);
}

.timbre-unlock__hint {
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}
</style>
