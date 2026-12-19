<script setup lang="ts">
import MascotBubble from '@/components/MascotBubble.vue';
import NoteChip from '@/components/NoteChip.vue';
import { useModalFocus } from '@/composables/useModalFocus';
import { useMascot } from '@/composables/useMascot';
import { useNoteNames } from '@/composables/useNoteNames';
import type { Voices } from '@/core/learning/stage';
import type { PitchClass } from '@/core/music/pitch';
import { expressionFor } from '@/core/mascot/mascot';
import { onBeforeUnmount, onMounted, ref, useId } from 'vue';
import { useI18n } from 'vue-i18n';

/** Level-up proposal on top of the summary (spec 05): a new note, or the next voice count. */
const props = defineProps<{ note: PitchClass | null; voices: Voices }>();
const emit = defineEmits<{ accept: []; decline: [] }>();

const { t } = useI18n();
const { display, spoken } = useNoteNames();
const titleId = useId();
const acceptButton = ref<HTMLButtonElement | null>(null);
const panel = ref<HTMLElement | null>(null);
useModalFocus(panel);
const mascot = useMascot();

function onKeydown(event: KeyboardEvent): void {
  if (event.key !== 'Escape') return;
  event.preventDefault();
  emit('decline');
}

onMounted(() => {
  // The level-up messages talk about a new note, so the voice change gets the figure only.
  if (props.note !== null) mascot.react('levelUp');
  acceptButton.value?.focus();
  window.addEventListener('keydown', onKeydown);
});
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown));
</script>

<template>
  <div class="level-up">
    <div
      ref="panel"
      class="level-up__panel"
      role="dialog"
      aria-modal="true"
      :aria-labelledby="titleId"
      data-test="level-up"
    >
      <MascotBubble
        :expression="expressionFor('levelUp')"
        :message="mascot.message.value"
        :size="88"
      />
      <h2 :id="titleId" class="level-up__title">
        {{ note === null ? t('levelUp.voicesTitle', { voices }) : t('levelUp.noteTitle') }}
      </h2>
      <NoteChip v-if="note !== null" :pitch-class="note" size="lg" />
      <p class="level-up__message">
        {{ note === null ? t('levelUp.voicesMessage', { voices }) : t('levelUp.noteMessage') }}
      </p>
      <div class="level-up__actions">
        <button
          ref="acceptButton"
          type="button"
          class="level-up__button level-up__button--primary"
          data-test="level-up-accept"
          :aria-label="note === null ? undefined : t('levelUp.add', { note: spoken(note) })"
          @click="emit('accept')"
        >
          {{ note === null ? t('levelUp.startVoices') : t('levelUp.add', { note: display(note) }) }}
        </button>
        <button
          type="button"
          class="level-up__button"
          data-test="level-up-decline"
          @click="emit('decline')"
        >
          {{ t('levelUp.keepPracticing') }}
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.level-up {
  position: fixed;
  inset: 0;
  z-index: 10;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  padding: var(--space-4);
  padding-bottom: calc(var(--space-5) + var(--safe-bottom));
  background: rgb(31 36 48 / 45%);
}

.level-up__panel {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-3);
  width: 100%;
  max-width: var(--column-max-width);
  max-height: 100%;
  overflow-y: auto;
  padding: var(--space-5) var(--space-4) var(--space-4);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-md);
  text-align: center;
}

.level-up__title {
  margin: 0;
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-black);
}

.level-up__message {
  margin: 0;
  color: var(--color-text-muted);
}

.level-up__actions {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  align-self: stretch;
  margin-top: var(--space-2);
}

.level-up__button {
  min-height: var(--touch-target);
  border: 2px solid var(--color-border);
  border-radius: var(--radius-pill);
  background: transparent;
  color: var(--color-text);
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-bold);
  cursor: pointer;
}

.level-up__button--primary {
  border-color: transparent;
  background: var(--color-primary);
  box-shadow: var(--shadow-md);
  color: var(--color-on-primary);
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-black);
}
</style>
