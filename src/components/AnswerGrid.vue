<script setup lang="ts">
import { sortChromatic, type PitchClass } from '@/core/music/pitch';
import { useNoteNames } from '@/composables/useNoteNames';
import { useSettingsStore } from '@/stores/settings';
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';

export type NoteMark = 'correct' | 'wrong' | 'missed';

const props = withDefaults(
  defineProps<{
    /** The pool in note order: shortcut keys follow this order, buttons are shown chromatically. */
    notes: PitchClass[];
    /** Notes to find. Above 1, taps toggle notes and Validate answers with exactly that many. */
    voices?: number;
    /** Shows "N notes" and Validate under a multi-select grid. */
    actions?: boolean;
    disabled?: boolean;
    marks?: Partial<Record<PitchClass, NoteMark>>;
  }>(),
  { voices: 1, actions: true, disabled: false, marks: () => ({}) },
);

const emit = defineEmits<{ answer: [pitchClasses: PitchClass[]] }>();

const SHORTCUT_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '='] as const;

const { t } = useI18n();
const { display, spoken } = useNoteNames();
const settings = useSettingsStore();
const selected = ref<PitchClass[]>([]);

const multiSelect = computed(() => props.voices > 1);
const canValidate = computed(
  () => multiSelect.value && !props.disabled && selected.value.length === props.voices,
);

const buttons = computed(() =>
  sortChromatic(props.notes).map((pc) => {
    const mark = props.marks[pc];
    return {
      pc,
      name: display(pc),
      label: mark ? t(`session.marks.${mark}`, { note: spoken(pc) }) : spoken(pc),
      shortcut: SHORTCUT_KEYS[props.notes.indexOf(pc)],
      mark,
      pressed: multiSelect.value ? selected.value.includes(pc) : undefined,
    };
  }),
);

// 2 side by side, 3 in a row, 2 x 2, then 3 columns up to 3 x 4.
const columns = computed(() => (props.notes.length === 3 || props.notes.length > 4 ? 3 : 2));

function choose(pc: PitchClass): void {
  if (props.disabled) return;
  if (!multiSelect.value) {
    emit('answer', [pc]);
    return;
  }
  selected.value = selected.value.includes(pc)
    ? selected.value.filter((p) => p !== pc)
    : [...selected.value, pc];
}

function validate(): void {
  if (!canValidate.value) return;
  const answer = sortChromatic(selected.value);
  selected.value = [];
  emit('answer', answer);
}

function onKeydown(event: KeyboardEvent): void {
  if (props.disabled || event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.key === 'Enter') {
    if (!canValidate.value) return;
    // The session view also listens to Enter (Continue): it skips handled events.
    event.preventDefault();
    validate();
    return;
  }
  const index = (SHORTCUT_KEYS as readonly string[]).indexOf(event.key);
  const pc = props.notes[index];
  if (index < 0 || pc === undefined) return;
  event.preventDefault();
  choose(pc);
}

onMounted(() => window.addEventListener('keydown', onKeydown));
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown));
</script>

<template>
  <div class="answer-grid" role="group" :style="{ '--columns': columns }">
    <button
      v-for="button in buttons"
      :key="button.pc"
      type="button"
      class="answer-grid__note"
      :class="[
        settings.coloredButtons && 'answer-grid__note--colored',
        button.pressed && 'answer-grid__note--selected',
        button.mark && `answer-grid__note--${button.mark}`,
      ]"
      :style="
        settings.coloredButtons
          ? { '--note-bg': `var(--note-${button.pc})`, '--note-fg': `var(--note-${button.pc}-ink)` }
          : undefined
      "
      :data-pitch-class="button.pc"
      :aria-label="button.label"
      :aria-keyshortcuts="button.shortcut"
      :aria-pressed="button.pressed"
      :disabled="disabled"
      @click="choose(button.pc)"
    >
      <span class="answer-grid__name">{{ button.name }}</span>
      <span class="answer-grid__shortcut" aria-hidden="true">{{ button.shortcut }}</span>
    </button>
    <div v-if="multiSelect && actions" class="answer-grid__actions">
      <span class="answer-grid__chord-size" data-test="chord-size">{{
        t('session.chordSize', { n: voices })
      }}</span>
      <button
        type="button"
        class="answer-grid__validate"
        data-test="validate"
        :disabled="!canValidate"
        @click="validate"
      >
        {{ t('session.validate') }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.answer-grid {
  display: grid;
  grid-template-columns: repeat(var(--columns), minmax(0, 1fr));
  gap: var(--space-3);
}

.answer-grid__note {
  position: relative;
  min-width: var(--touch-target);
  min-height: calc(var(--touch-target) * 1.5);
  padding: var(--space-2);
  border: 2px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
  color: var(--color-text);
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-black);
  cursor: pointer;
  transition:
    transform 120ms ease,
    background-color 160ms ease,
    border-color 160ms ease;
}

.answer-grid__note:active:not(:disabled) {
  transform: scale(0.96);
}

.answer-grid__note:disabled {
  cursor: default;
}

.answer-grid__note--colored {
  border-color: var(--note-bg);
  background: var(--note-bg);
  color: var(--note-fg);
}

.answer-grid__note--correct {
  border-color: var(--color-success);
  background: var(--color-success);
  color: var(--color-on-primary);
  animation: flash 400ms ease-out;
}

.answer-grid__note--wrong {
  border-color: var(--color-error);
  background: var(--color-error);
  color: var(--color-on-primary);
}

.answer-grid__note--selected {
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px var(--color-primary);
  transform: translateY(-2px);
}

.answer-grid__note--missed {
  border-color: var(--color-success);
  border-style: dashed;
  background: var(--color-surface);
  color: var(--color-success);
}

.answer-grid__actions {
  display: flex;
  grid-column: 1 / -1;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
}

.answer-grid__chord-size {
  color: var(--color-text-muted);
  font-weight: var(--font-weight-bold);
}

.answer-grid__validate {
  flex: 1;
  max-width: 60%;
  min-height: var(--touch-target);
  border: none;
  border-radius: var(--radius-pill);
  background: var(--color-primary);
  box-shadow: var(--shadow-md);
  color: var(--color-on-primary);
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-black);
  cursor: pointer;
}

.answer-grid__validate:disabled {
  background: var(--color-border);
  box-shadow: none;
  color: var(--color-text-muted);
  cursor: default;
}

.answer-grid__shortcut {
  display: none;
  position: absolute;
  top: var(--space-1);
  right: var(--space-2);
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-regular);
}

@media (hover: hover) and (pointer: fine) {
  .answer-grid__shortcut {
    display: block;
  }
}

.answer-grid__note--colored .answer-grid__shortcut,
.answer-grid__note--correct .answer-grid__shortcut,
.answer-grid__note--missed .answer-grid__shortcut,
.answer-grid__note--wrong .answer-grid__shortcut {
  color: inherit;
}

@keyframes flash {
  from {
    transform: scale(1.06);
    box-shadow: 0 0 0 8px rgb(31 157 85 / 30%);
  }
}

@keyframes flash-fade {
  from {
    opacity: 0.5;
  }
}

@media (prefers-reduced-motion: reduce) {
  .answer-grid__note {
    transition:
      background-color 160ms ease,
      border-color 160ms ease;
  }

  .answer-grid__note:active:not(:disabled) {
    transform: none;
  }

  .answer-grid__note--correct {
    animation: flash-fade 400ms ease-out;
  }
}
</style>
