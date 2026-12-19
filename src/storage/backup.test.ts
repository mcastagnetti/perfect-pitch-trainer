import 'fake-indexeddb/auto';
import { buildBackup, parseBackup, type BackupData } from '@/core/backup/backup';
import { initialGamificationState } from '@/core/gamification/state';
import { makeAnswer } from '@/core/learning/fixtures';
import { initialProgress } from '@/core/learning/progress';
import type { SessionRecord } from '@/core/learning/session';
import { defaultSettings } from '@/core/settings';
import { describe, expect, it } from 'vitest';
import { exportBackup, importBackup, resetAllData } from './backup';
import { createInMemoryRepositories } from './in-memory';
import { createIndexedDbRepositories } from './indexed-db';
import type { Repositories } from './repositories';

let dbCount = 0;

const implementations: [string, () => Repositories][] = [
  ['in memory', () => createInMemoryRepositories()],
  ['IndexedDB', () => createIndexedDbRepositories({ name: `backup-test-${++dbCount}` })],
];

const session = (id: string, day: string): SessionRecord => ({
  id,
  startedAt: `${day}T10:00:00.000Z`,
  endedAt: `${day}T10:05:00.000Z`,
  plannedLength: 20,
  answeredCount: 20,
  correctCount: 18,
  completed: true,
  day,
});

async function seed(repos: Repositories): Promise<BackupData> {
  const data: BackupData = {
    settings: { ...defaultSettings('fr'), volume: 0.3, anchors: { 0: 'Frère Jacques' } },
    progress: { ...initialProgress(), stage: { voices: 1, poolSize: 5 } },
    gamification: { ...initialGamificationState(), streak: 6, jokers: 1 },
    answers: [
      makeAnswer({ id: 'a1', answeredAt: '2026-01-01T10:00:00.000Z' }),
      makeAnswer({ id: 'a2', answeredAt: '2026-01-02T10:00:00.000Z' }),
    ],
    sessions: [session('s1', '2026-01-01'), session('s2', '2026-01-02')],
  };
  await repos.settings.save(data.settings!);
  await repos.progress.save(data.progress!);
  await repos.gamification.save(data.gamification!);
  for (const answer of data.answers) await repos.answers.add(answer);
  for (const record of data.sessions) await repos.sessions.save(record);
  return data;
}

const exportedAt = new Date('2026-03-02T09:30:00.000Z');

describe.each(implementations)('%s backup', (_, create) => {
  it('exports every store', async () => {
    const repos = create();
    const data = await seed(repos);
    expect(await exportBackup(repos, exportedAt)).toEqual(buildBackup(data, exportedAt));
  });

  it('exports an empty app, with null for stores never saved', async () => {
    const backup = await exportBackup(create(), exportedAt);
    expect(backup.data).toEqual({
      settings: null,
      progress: null,
      gamification: null,
      answers: [],
      sessions: [],
    });
  });

  it('exports a file that the import accepts as is', async () => {
    const repos = create();
    await seed(repos);
    const backup = await exportBackup(repos, exportedAt);
    expect(parseBackup(JSON.stringify(backup))).toEqual({ ok: true, backup });
  });

  it('imports by replacing everything, not merging', async () => {
    const source = create();
    await seed(source);
    const backup = await exportBackup(source, exportedAt);

    const target = create();
    await target.settings.save({ ...defaultSettings('en'), volume: 1 });
    await target.gamification.save({ ...initialGamificationState(), streak: 99 });
    await target.answers.add(makeAnswer({ id: 'local' }));
    await target.sessions.save(session('local-session', '2025-12-31'));

    await importBackup(target, backup);
    expect((await exportBackup(target, exportedAt)).data).toEqual(backup.data);
  });

  it('imports a store that was never saved as empty', async () => {
    const target = create();
    await seed(target);
    const empty = buildBackup(
      { settings: null, progress: null, gamification: null, answers: [], sessions: [] },
      exportedAt,
    );
    await importBackup(target, empty);
    expect((await exportBackup(target, exportedAt)).data).toEqual(empty.data);
  });

  it('leaves every store as it was when an import fails midway', async () => {
    const repos = create();
    const data = await seed(repos);
    const source = await seed(create());
    const broken = buildBackup(
      {
        ...source,
        settings: { ...defaultSettings('en'), volume: 1 },
        answers: [makeAnswer({ id: 'dup' }), makeAnswer({ id: 'dup' })],
      },
      exportedAt,
    );
    await expect(importBackup(repos, broken)).rejects.toThrow();
    expect((await exportBackup(repos, exportedAt)).data).toEqual(data);
  });

  it('resets everything', async () => {
    const repos = create();
    await seed(repos);
    await resetAllData(repos);
    expect((await exportBackup(repos, exportedAt)).data).toEqual({
      settings: null,
      progress: null,
      gamification: null,
      answers: [],
      sessions: [],
    });
  });
});
