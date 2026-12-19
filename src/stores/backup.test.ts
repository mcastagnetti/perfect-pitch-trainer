import { initialGamificationState } from '@/core/gamification/state';
import { makeAnswer } from '@/core/learning/fixtures';
import { initialProgress } from '@/core/learning/progress';
import { defaultSettings } from '@/core/settings';
import { createInMemoryRepositories } from '@/storage/in-memory';
import { createTestPinia } from '@/testing/pinia';
import { createTestServices } from '@/testing/services';
import { flushPromises } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useBackupStore } from './backup';
import { loadPersistedStores } from './load';
import { useGamificationStore } from './gamification';
import { useProgressStore } from './progress';
import { useSettingsStore } from './settings';

async function boot(seed: Parameters<typeof createInMemoryRepositories>[0] = {}) {
  const repositories = createInMemoryRepositories(seed);
  const { pinia } = createTestPinia(createTestServices({ repositories }));
  await loadPersistedStores(pinia);
  return {
    repositories,
    backup: useBackupStore(),
    settings: useSettingsStore(),
    progress: useProgressStore(),
    gamification: useGamificationStore(),
  };
}

const level3 = { ...initialProgress(), stage: { voices: 1 as const, poolSize: 3 } };

describe('backup store', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 2, 2, 12, 0));
  });
  afterEach(() => vi.useRealTimers());

  it('exports a named file with the current data, including unsaved-yet settings changes', async () => {
    const { backup, settings } = await boot({
      progress: level3,
      answers: [makeAnswer({ id: 'a1' })],
    });
    settings.volume = 0.2;
    await flushPromises();
    const file = await backup.exportData();
    expect(file.filename).toBe('chromatone-backup-2026-03-02.json');
    const parsed = JSON.parse(file.text);
    expect(parsed.app).toBe('chromatone');
    expect(parsed.data.settings.volume).toBe(0.2);
    expect(parsed.data.progress.stage.poolSize).toBe(3);
    expect(parsed.data.answers).toHaveLength(1);
  });

  it('inspects a file without changing anything', async () => {
    const source = await boot({ progress: level3, answers: [makeAnswer({ id: 'a1' })] });
    const { text } = await source.backup.exportData();
    const { backup, progress } = await boot();
    const inspected = backup.inspect(text);
    expect(inspected).toMatchObject({
      ok: true,
      summary: { sessions: 0, answers: 1, stage: { voices: 1, poolSize: 3 } },
    });
    expect(progress.stage.poolSize).toBe(2);
    expect(backup.inspect('{}')).toMatchObject({ ok: false, error: { code: 'notChromatone' } });
  });

  it('import replaces the data and the stores show it at once', async () => {
    const source = await boot({
      settings: { ...defaultSettings('fr'), sessionLength: 30 },
      progress: level3,
      gamification: { ...initialGamificationState(), streak: 5 },
      answers: [makeAnswer({ id: 'imported' })],
    });
    const { text } = await source.backup.exportData();

    const { backup, settings, progress, gamification, repositories } = await boot({
      settings: { ...defaultSettings('en'), sessionLength: 10 },
      answers: [makeAnswer({ id: 'local-1' }), makeAnswer({ id: 'local-2' })],
    });
    const inspected = backup.inspect(text);
    if (!inspected.ok) throw new Error('expected a valid file');
    await backup.importData(inspected.backup);

    expect(settings.sessionLength).toBe(30);
    expect(settings.locale).toBe('fr');
    expect(progress.pool).toEqual([0, 6, 9]);
    expect(progress.history.map((r) => r.id)).toEqual(['imported']);
    expect((await repositories.answers.all()).map((r) => r.id)).toEqual(['imported']);
    expect(await repositories.gamification.get()).toMatchObject({ streak: 5 });
    expect(gamification.streak).toBe(5);
  });

  it('reset wipes the data and the stores go back to their defaults', async () => {
    const { backup, settings, progress, gamification, repositories } = await boot({
      settings: { ...defaultSettings('en'), sessionLength: 40 },
      progress: level3,
      gamification: { ...initialGamificationState(), streak: 7 },
      answers: [makeAnswer({ id: 'a1' })],
    });
    await backup.reset();
    await flushPromises();

    expect(settings.sessionLength).toBe(20);
    expect(progress.stage).toEqual({ voices: 1, poolSize: 2 });
    expect(progress.history).toEqual([]);
    expect(gamification.streak).toBe(0);
    expect(await repositories.answers.all()).toEqual([]);
    expect(await repositories.progress.get()).toEqual(initialProgress());
  });
});
