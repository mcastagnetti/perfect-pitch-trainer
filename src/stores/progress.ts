import type { AnswerRecord } from '@/core/learning/answer';
import { fragileNotes } from '@/core/learning/note-stats';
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
    // Nothing saved means the first level, which a reload after a reset relies on.
    Object.assign(state, saved ?? initialProgress());
    history.value = answers;
  }

  function recordAnswer(record: AnswerRecord): void {
    history.value = [...history.value, record];
    repositories.answers.add(record).catch(reportStorageError);
  }

  return { ...toRefs(state), history, pool, fragile, load, recordAnswer };
});
