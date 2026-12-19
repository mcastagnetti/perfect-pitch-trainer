<script setup lang="ts">
/** Text with a screen reader version: `text` is shown, `spoken` is read instead (note names). */
defineProps<{ text: string; spoken: string }>();
</script>

<template>
  <span>
    <span aria-hidden="true">{{ text }}</span>
    <span class="visually-hidden">{{ spoken }}</span>
  </span>
</template>
