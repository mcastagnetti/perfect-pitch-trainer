import { makeAnswer } from '@/core/learning/fixtures';
import { initialProgress } from '@/core/learning/progress';
import { createInMemoryRepositories } from '@/storage/in-memory';
import { createTestPinia } from '@/testing/pinia';
import { createTestServices } from '@/testing/services';
import { flushPromises } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { loadPersistedStores } from './load';
import { useProgressStore } from './progress';

async function boot(repositories = createInMemoryRepositories()) {
  const { pinia } = createTestPinia(createTestServices({ repositories }));
  await loadPersistedStores(pinia);
  return { progress: useProgressStore(), repositories };
}

describe('progress store persistence', () => {
  it('starts at stage (1, 2) with the default order and no history', async () => {
    const { progress } = await boot();
    expect(progress.stage).toEqual({ voices: 1, poolSize: 2 });
    expect(progress.pool).toEqual([0, 6]);
    expect(progress.history).toEqual([]);
  });

  it('loads the saved level and the answer history, oldest first', async () => {
    const older = makeAnswer({ id: 'a', answeredAt: '2026-01-01T10:00:00.000Z' });
    const newer = makeAnswer({ id: 'b', answeredAt: '2026-01-02T10:00:00.000Z' });
    const { progress } = await boot(
      createInMemoryRepositories({
        progress: { ...initialProgress(), stage: { voices: 1, poolSize: 4 }, pendingLevelUp: true },
        answers: [newer, older],
      }),
    );
    expect(progress.pool).toEqual([0, 6, 9, 3]);
    expect(progress.pendingLevelUp).toBe(true);
    expect(progress.history).toEqual([older, newer]);
  });

  it('keeps recorded answers and level changes across a reload', async () => {
    const first = await boot();
    const answer = makeAnswer({ id: 'a' });
    first.progress.recordAnswer(answer);
    first.progress.stage = { voices: 1, poolSize: 3 };
    first.progress.stageHistory.push({
      stage: { voices: 1, poolSize: 3 },
      reachedAt: '2026-01-02',
    });
    await flushPromises();

    const { progress } = await boot(first.repositories);
    expect(progress.history).toEqual([answer]);
    expect(progress.pool).toEqual([0, 6, 9]);
    expect(progress.stageHistory).toEqual([
      { stage: { voices: 1, poolSize: 3 }, reachedAt: '2026-01-02' },
    ]);
  });
});

describe('progress store starting pair', () => {
  it('reorders the pool and keeps the choice across a reload', async () => {
    const first = await boot();
    expect(first.progress.setStartingPair([2, 9])).toBe(true);
    expect(first.progress.pool).toEqual([2, 9]);
    await flushPromises();
    const { progress } = await boot(first.repositories);
    expect(progress.pool).toEqual([2, 9]);
    expect(progress.noteOrder).toEqual([2, 9, 0, 6, 3, 4, 10, 7, 1, 11, 5, 8]);
  });

  it('refuses once a note was added', async () => {
    const { progress } = await boot(
      createInMemoryRepositories({
        progress: { ...initialProgress(), stage: { voices: 1, poolSize: 3 } },
      }),
    );
    expect(progress.setStartingPair([2, 9])).toBe(false);
    expect(progress.pool).toEqual([0, 6, 9]);
  });
});
