import 'fake-indexeddb/auto';
import { initialGamificationState } from '@/core/gamification/state';
import { makeAnswer } from '@/core/learning/fixtures';
import { initialProgress } from '@/core/learning/progress';
import type { SessionRecord } from '@/core/learning/session';
import { defaultSettings } from '@/core/settings';
import { describe, expect, it } from 'vitest';
import { createInMemoryRepositories } from './in-memory';
import { createIndexedDbRepositories } from './indexed-db';
import type { Repositories } from './repositories';

let dbCount = 0;

const implementations: [string, () => Repositories][] = [
  ['in memory', () => createInMemoryRepositories()],
  ['IndexedDB', () => createIndexedDbRepositories({ name: `test-${++dbCount}` })],
];

function makeSession(overrides: Partial<SessionRecord> = {}): SessionRecord {
  return {
    id: 'session-1',
    startedAt: '2026-01-01T10:00:00.000Z',
    endedAt: null,
    plannedLength: 20,
    answeredCount: 0,
    correctCount: 0,
    completed: false,
    day: '2026-01-01',
    ...overrides,
  };
}

describe.each(implementations)('%s repositories', (_, create) => {
  it('start empty', async () => {
    const repos = create();
    expect(await repos.settings.get()).toBeNull();
    expect(await repos.progress.get()).toBeNull();
    expect(await repos.gamification.get()).toBeNull();
    expect(await repos.answers.all()).toEqual([]);
    expect(await repos.sessions.all()).toEqual([]);
  });

  it('save and read back the single records', async () => {
    const repos = create();
    const settings = { ...defaultSettings('fr'), anchors: { 0: 'Frère Jacques' } };
    const progress = {
      ...initialProgress(),
      stage: { voices: 1 as const, poolSize: 3 },
      stageHistory: [{ stage: { voices: 1 as const, poolSize: 3 }, reachedAt: '2026-01-02' }],
    };
    const gamification = { ...initialGamificationState(), streak: 4 };
    await repos.settings.save(settings);
    await repos.progress.save(progress);
    await repos.gamification.save(gamification);
    await repos.settings.save({ ...settings, volume: 0.5 });

    expect(await repos.settings.get()).toEqual({ ...settings, volume: 0.5 });
    expect(await repos.progress.get()).toEqual(progress);
    expect(await repos.gamification.get()).toEqual(gamification);
  });

  it('returns copies, never the stored object', async () => {
    const repos = create();
    const progress = initialProgress();
    await repos.progress.save(progress);
    progress.stage.poolSize = 5;
    const read = await repos.progress.get();
    read!.noteOrder.pop();
    expect(await repos.progress.get()).toEqual(initialProgress());
  });

  it('lists answers oldest first, and by session', async () => {
    const repos = create();
    const late = makeAnswer({ id: 'a', sessionId: 's1', answeredAt: '2026-01-02T10:00:00.000Z' });
    const early = makeAnswer({ id: 'b', sessionId: 's2', answeredAt: '2026-01-01T10:00:00.000Z' });
    const middle = makeAnswer({ id: 'c', sessionId: 's1', answeredAt: '2026-01-01T12:00:00.000Z' });
    for (const record of [late, early, middle]) await repos.answers.add(record);

    expect(await repos.answers.all()).toEqual([early, middle, late]);
    expect(await repos.answers.bySession('s1')).toEqual([middle, late]);
  });

  it('refuses to overwrite an answer (append-only)', async () => {
    const repos = create();
    await repos.answers.add(makeAnswer({ id: 'a' }));
    await expect(repos.answers.add(makeAnswer({ id: 'a', correct: false }))).rejects.toThrow();
    expect(await repos.answers.all()).toHaveLength(1);
  });

  it('saves, updates and queries sessions', async () => {
    const repos = create();
    const first = makeSession({
      id: 's1',
      startedAt: '2026-01-02T08:00:00.000Z',
      day: '2026-01-02',
    });
    const second = makeSession({
      id: 's0',
      startedAt: '2026-01-02T09:00:00.000Z',
      day: '2026-01-02',
    });
    const older = makeSession({
      id: 's2',
      startedAt: '2026-01-01T09:00:00.000Z',
      day: '2026-01-01',
    });
    for (const record of [first, second, older]) await repos.sessions.save(record);
    const ended = { ...first, answeredCount: 20, completed: true, endedAt: '2026-01-02T08:05:00Z' };
    await repos.sessions.save(ended);

    expect(await repos.sessions.get('s1')).toEqual(ended);
    expect(await repos.sessions.get('missing')).toBeNull();
    expect(await repos.sessions.all()).toEqual([older, ended, second]);
    expect(await repos.sessions.byDay('2026-01-02')).toEqual([ended, second]);
  });
  it('clears a single record', async () => {
    const repos = create();
    await repos.settings.save(defaultSettings('en'));
    await repos.progress.save(initialProgress());
    await repos.gamification.save(initialGamificationState());
    await repos.settings.clear();
    await repos.progress.clear();
    await repos.gamification.clear();
    expect(await repos.settings.get()).toBeNull();
    expect(await repos.progress.get()).toBeNull();
    expect(await repos.gamification.get()).toBeNull();
  });

  it('replaces all answers, and can empty them', async () => {
    const repos = create();
    await repos.answers.add(makeAnswer({ id: 'old' }));
    const replacement = [
      makeAnswer({ id: 'b', answeredAt: '2026-02-01T10:00:00.000Z' }),
      makeAnswer({ id: 'a', answeredAt: '2026-01-01T10:00:00.000Z' }),
    ];
    await repos.answers.replaceAll(replacement);
    expect((await repos.answers.all()).map((r) => r.id)).toEqual(['a', 'b']);
    await repos.answers.replaceAll([]);
    expect(await repos.answers.all()).toEqual([]);
  });

  it('replaces all sessions, and can empty them', async () => {
    const repos = create();
    await repos.sessions.save(makeSession({ id: 'old' }));
    await repos.sessions.replaceAll([makeSession({ id: 'new', day: '2026-01-05' })]);
    expect((await repos.sessions.all()).map((r) => r.id)).toEqual(['new']);
    expect(await repos.sessions.byDay('2026-01-05')).toHaveLength(1);
    await repos.sessions.replaceAll([]);
    expect(await repos.sessions.all()).toEqual([]);
  });

  it('keeps the old answers when a replacement fails', async () => {
    const repos = create();
    await repos.answers.add(makeAnswer({ id: 'keep' }));
    const duplicates = [makeAnswer({ id: 'x' }), makeAnswer({ id: 'x' })];
    await expect(repos.answers.replaceAll(duplicates)).rejects.toThrow();
    expect((await repos.answers.all()).map((r) => r.id)).toEqual(['keep']);
  });
});
