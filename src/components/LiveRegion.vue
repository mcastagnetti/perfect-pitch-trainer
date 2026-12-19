<script setup lang="ts">
import { useAnnouncer } from '@/composables/useAnnouncer';

const { current } = useAnnouncer();
</script>

<template>
  <!-- Mounted once in App.vue. The keyed span makes a repeated message a new node, read again. -->
  <div
    class="visually-hidden"
    role="status"
    aria-live="polite"
    aria-atomic="true"
    data-test="live-region"
  >
    <span :key="current.id">{{ current.text }}</span>
  </div>
</template>
