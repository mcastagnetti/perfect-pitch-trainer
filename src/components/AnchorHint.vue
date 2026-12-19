<script setup lang="ts">
import type { PitchClass } from '@/core/music/pitch';
import { useSettingsStore } from '@/stores/settings';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

const props = defineProps<{ pitchClass: PitchClass }>();
const { t } = useI18n();
const settings = useSettingsStore();
const anchor = computed(() => settings.anchors[props.pitchClass]);
</script>

<template>
  <p v-if="anchor" class="anchor-hint" data-test="anchor-hint" :data-pitch-class="pitchClass">
    {{ t('introduction.anchor', { anchor }) }}
  </p>
</template>

<style scoped>
.anchor-hint {
  max-width: 28ch;
  margin: 0;
  color: var(--color-text-muted);
  font-style: italic;
  overflow-wrap: anywhere;
}
</style>
