<script setup lang="ts">
import { useAudioStore } from '@/stores/audio';
import { useI18n } from 'vue-i18n';

const { t } = useI18n();
const audio = useAudioStore();
</script>

<template>
  <p v-if="audio.fallback" class="audio-fallback" role="status" data-test="audio-fallback">
    {{ t('audio.fallback') }}
  </p>
</template>

<style scoped>
.audio-fallback {
  margin: 0;
  padding: var(--space-2) var(--space-3);
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  font-size: var(--font-size-sm);
  text-align: center;
}
</style>
