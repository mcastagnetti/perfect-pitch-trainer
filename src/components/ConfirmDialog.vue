<script setup lang="ts">
import { useModalFocus } from '@/composables/useModalFocus';
import { onBeforeUnmount, onMounted, ref, useId } from 'vue';

defineProps<{
  title: string;
  message?: string;
  confirmLabel: string;
  cancelLabel: string;
}>();
const emit = defineEmits<{ confirm: []; cancel: [] }>();

const titleId = useId();
const cancelButton = ref<HTMLButtonElement | null>(null);
const panel = ref<HTMLElement | null>(null);
useModalFocus(panel);

function onKeydown(event: KeyboardEvent): void {
  if (event.key !== 'Escape') return;
  event.preventDefault();
  emit('cancel');
}

onMounted(() => {
  // The safe choice gets focus, so Enter or a stray tap does not confirm.
  cancelButton.value?.focus();
  window.addEventListener('keydown', onKeydown);
});
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown));
</script>

<template>
  <div class="confirm" @click.self="emit('cancel')">
    <div
      ref="panel"
      class="confirm__panel"
      role="alertdialog"
      aria-modal="true"
      :aria-labelledby="titleId"
    >
      <h2 :id="titleId" class="confirm__title">{{ title }}</h2>
      <p v-if="message" class="confirm__message">{{ message }}</p>
      <div class="confirm__actions">
        <button
          ref="cancelButton"
          type="button"
          class="confirm__button confirm__button--primary"
          data-test="confirm-cancel"
          @click="emit('cancel')"
        >
          {{ cancelLabel }}
        </button>
        <button
          type="button"
          class="confirm__button"
          data-test="confirm-accept"
          @click="emit('confirm')"
        >
          {{ confirmLabel }}
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.confirm {
  position: fixed;
  inset: 0;
  /* Above the bottom navigation (10). */
  z-index: 20;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  padding: var(--space-4);
  padding-bottom: calc(var(--space-5) + var(--safe-bottom));
  background: rgb(31 36 48 / 45%);
}

.confirm__panel {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  width: 100%;
  max-width: var(--column-max-width);
  padding: var(--space-5) var(--space-4) var(--space-4);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-md);
  text-align: center;
}

.confirm__title {
  margin: 0;
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-black);
}

.confirm__message {
  margin: 0;
  color: var(--color-text-muted);
}

.confirm__actions {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  margin-top: var(--space-2);
}

.confirm__button {
  min-height: var(--touch-target);
  border: 2px solid var(--color-border);
  border-radius: var(--radius-pill);
  background: transparent;
  color: var(--color-text);
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-bold);
  cursor: pointer;
}

.confirm__button--primary {
  border-color: transparent;
  background: var(--color-primary);
  color: var(--color-on-primary);
  font-weight: var(--font-weight-black);
}
</style>
