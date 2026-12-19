import type { AnswerRecord } from '@/core/learning/answer';
import {
  DEFAULT_NOTE_ORDER,
  INITIAL_STAGE,
  pool as poolOf,
  type Stage,
} from '@/core/learning/stage';
import type { PitchClass } from '@/core/music/pitch';
import { defineStore } from 'pinia';
import { computed, ref, shallowRef } from 'vue';

/** The user's level and answer history. In memory for now: #3 loads and saves it through repositories. */
export const useProgressStore = defineStore('progress', () => {
  const noteOrder = ref<PitchClass[]>([...DEFAULT_NOTE_ORDER]);
  const stage = ref<Stage>({ ...INITIAL_STAGE });
  /** Oldest first. Replaced, never mutated in place. */
  const history = shallowRef<readonly AnswerRecord[]>([]);

  /** Note order, newest note last. */
  const pool = computed(() => poolOf(noteOrder.value, stage.value));

  function recordAnswer(record: AnswerRecord): void {
    history.value = [...history.value, record];
  }

  return { noteOrder, stage, history, pool, recordAnswer };
});
