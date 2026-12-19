import type { AnswerRecord } from '@/core/learning/answer';
import { fragileNotes } from '@/core/learning/note-stats';
import { canChangeStartingPair, noteOrderFor, type StartingPair } from '@/core/learning/note-order';
import { initialProgress, type Progress } from '@/core/learning/progress';
import { pool as poolOf } from '@/core/learning/stage';
import { useServices } from '@/services';
import { defineStore } from 'pinia';
import { computed, reactive, shallowRef, toRefs, watch } from 'vue';
import { reportStorageError } from './storage-errors';

/** The user's level (the `Progress` record, saved on change) and answer history (the `answers` store). */
export const useProgressStore = defineStore('progress', () => {
  const { repositories } = useServices();
  const state = reactive<Progress>(initialProgress());
  /** Oldest first. Replaced, never mutated in place. */
  const history = shallowRef<readonly AnswerRecord[]>([]);

  /** Note order, newest note last. */
  const pool = computed(() => poolOf(state.noteOrder, state.stage));
  /** Fragile pool notes, chromatic order (spec 01, Regression). */
  const fragile = computed(() => {
    const inPool = new Set(pool.value);
    return fragileNotes(state.stage, history.value).filter((pc) => inPool.has(pc));
  });

  watch(state, () => repositories.progress.save(state).catch(reportStorageError), { deep: true });

  async function load(): Promise<void> {
    const [saved, answers] = await Promise.all([
      repositories.progress.get(),
      repositories.answers.all(),
    ]);
    if (saved) Object.assign(state, saved);
    history.value = answers;
  }

  function recordAnswer(record: AnswerRecord): void {
    history.value = [...history.value, record];
    repositories.answers.add(record).catch(reportStorageError);
  }

  /** Spec 01: allowed while at stage (1, 2). Returns false when refused. */
  function setStartingPair(pair: StartingPair): boolean {
    if (!canChangeStartingPair(state.stage)) return false;
    state.noteOrder = noteOrderFor(pair);
    return true;
  }

  return { ...toRefs(state), history, pool, fragile, load, recordAnswer, setStartingPair };
});
