import { makeAnswer } from '../learning/fixtures';
import { initialProgress } from '../learning/progress';
import type { SessionRecord } from '../learning/session';
import { defaultSettings } from '../settings';
import { initialGamificationState } from '../gamification/state';
import { describe, expect, it } from 'vitest';
import {
  BACKUP_MIGRATIONS,
  SCHEMA_VERSION,
  backupFilename,
  buildBackup,
  parseBackup,
  summarizeBackup,
  type BackupData,
} from './backup';

const session: SessionRecord = {
  id: 's1',
  startedAt: '2026-01-01T10:00:00.000Z',
  endedAt: '2026-01-01T10:05:00.000Z',
  plannedLength: 20,
  answeredCount: 20,
  correctCount: 15,
  completed: true,
  day: '2026-01-01',
};

function sampleData(): BackupData {
  return {
    settings: defaultSettings('en'),
    progress: { ...initialProgress(), stage: { voices: 2, poolSize: 5 } },
    gamification: initialGamificationState(),
    answers: [makeAnswer({ id: 'a1' }), makeAnswer({ id: 'a2' })],
    sessions: [session],
  };
}

const exportedAt = new Date('2026-03-02T09:30:00.000Z');
const text = (value: unknown) => JSON.stringify(value);

describe('backup file', () => {
  it('has the shape of spec 06', () => {
    const backup = buildBackup(sampleData(), exportedAt);
    expect(Object.keys(backup)).toEqual(['app', 'schemaVersion', 'exportedAt', 'data']);
    expect(backup.app).toBe('chromatone');
    expect(backup.schemaVersion).toBe(1);
    expect(backup.exportedAt).toBe('2026-03-02T09:30:00.000Z');
    expect(Object.keys(backup.data)).toEqual([
      'settings',
      'progress',
      'gamification',
      'answers',
      'sessions',
    ]);
  });

  it('is named after the local day', () => {
    expect(backupFilename(new Date(2026, 2, 2, 23, 59))).toBe('chromatone-backup-2026-03-02.json');
  });

  it('round trips through parseBackup', () => {
    const backup = buildBackup(sampleData(), exportedAt);
    expect(parseBackup(text(backup))).toEqual({ ok: true, backup });
  });

  it('accepts stores that were never saved (null)', () => {
    const data = { ...sampleData(), settings: null, progress: null, gamification: null };
    const result = parseBackup(text(buildBackup(data, exportedAt)));
    expect(result.ok).toBe(true);
  });

  it('keeps fields it does not know, so a later ticket can add some without a migration', () => {
    const backup = buildBackup(sampleData(), exportedAt);
    const extended = {
      ...backup,
      data: { ...backup.data, progress: { ...backup.data.progress, extra: 1 } },
    };
    const result = parseBackup(text(extended));
    expect(result.ok && result.backup.data.progress).toMatchObject({ extra: 1 });
  });
});

describe('parseBackup refusals', () => {
  const valid = () => buildBackup(sampleData(), exportedAt);

  it.each([
    ['not JSON', 'nope {', 'notJson'],
    ['a JSON array', '[]', 'notChromatone'],
    ['another app', text({ ...valid(), app: 'other' }), 'notChromatone'],
    ['a missing app name', text({ schemaVersion: 1, exportedAt: 'x', data: {} }), 'notChromatone'],
    ['a missing version', text({ ...valid(), schemaVersion: undefined }), 'invalidVersion'],
    ['a version of 0', text({ ...valid(), schemaVersion: 0 }), 'invalidVersion'],
    ['a fractional version', text({ ...valid(), schemaVersion: 1.5 }), 'invalidVersion'],
    ['a text version', text({ ...valid(), schemaVersion: '1' }), 'invalidVersion'],
  ])('refuses %s', (_, input, code) => {
    expect(parseBackup(input)).toMatchObject({ ok: false, error: { code } });
  });

  it('refuses a newer schema version and says which', () => {
    const result = parseBackup(text({ ...valid(), schemaVersion: SCHEMA_VERSION + 1 }));
    expect(result).toEqual({
      ok: false,
      error: { code: 'newer', version: SCHEMA_VERSION + 1, supported: SCHEMA_VERSION },
    });
  });

  it('refuses a bad export date', () => {
    expect(parseBackup(text({ ...valid(), exportedAt: 'yesterday' }))).toMatchObject({
      ok: false,
      error: { code: 'invalidShape', path: 'exportedAt' },
    });
  });

  const mutate = (change: (data: Record<string, unknown>) => void) => {
    const backup = JSON.parse(text(valid())) as { data: Record<string, unknown> };
    change(backup.data);
    return text(backup);
  };

  it.each([
    ['a missing store', (d: Record<string, unknown>) => delete d.sessions, 'data.sessions'],
    [
      'answers that are not a list',
      (d: Record<string, unknown>) => (d.answers = {}),
      'data.answers',
    ],
    [
      'an answer with a bad pitch class',
      (d: Record<string, unknown>) => ((d.answers as { target: number[] }[])[1]!.target = [12]),
      'data.answers[1].target[0]',
    ],
    [
      'an answer without a correct flag',
      (d: Record<string, unknown>) => delete (d.answers as Record<string, unknown>[])[0]!.correct,
      'data.answers[0].correct',
    ],
    [
      'an answer with an unknown timbre',
      (d: Record<string, unknown>) =>
        ((d.answers as Record<string, unknown>[])[0]!.timbre = 'banjo'),
      'data.answers[0].timbre',
    ],
    [
      'a duplicate answer id',
      (d: Record<string, unknown>) => ((d.answers as { id: string }[])[1]!.id = 'a1'),
      'data.answers[1].id',
    ],
    [
      'a session without a day',
      (d: Record<string, unknown>) => delete (d.sessions as Record<string, unknown>[])[0]!.day,
      'data.sessions[0].day',
    ],
    [
      'a progress with a short note order',
      (d: Record<string, unknown>) => ((d.progress as { noteOrder: number[] }).noteOrder = [0, 1]),
      'data.progress.noteOrder',
    ],
    [
      'a progress with a repeated note',
      (d: Record<string, unknown>) =>
        ((d.progress as { noteOrder: number[] }).noteOrder = [0, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]),
      'data.progress.noteOrder',
    ],
    [
      'a stage with three voices and a pool of 1',
      (d: Record<string, unknown>) =>
        ((d.progress as { stage: unknown }).stage = { voices: 4, poolSize: 3 }),
      'data.progress.stage.voices',
    ],
    [
      'a streak that is not a number',
      (d: Record<string, unknown>) => ((d.gamification as { streak: unknown }).streak = 'many'),
      'data.gamification.streak',
    ],
    [
      'settings with a volume out of range',
      (d: Record<string, unknown>) => ((d.settings as { volume: number }).volume = 3),
      'data.settings.volume',
    ],
    [
      'settings with an unknown language',
      (d: Record<string, unknown>) => ((d.settings as { locale: string }).locale = 'de'),
      'data.settings.locale',
    ],
  ])('refuses %s', (_, change, path) => {
    expect(parseBackup(mutate(change))).toMatchObject({
      ok: false,
      error: { code: 'invalidShape', path },
    });
  });
});

describe('migrations', () => {
  it('has one migration per schema version above 1', () => {
    expect(BACKUP_MIGRATIONS).toHaveLength(SCHEMA_VERSION - 1);
  });

  it('upgrades an older file one version at a time before validating it', () => {
    const old = {
      app: 'chromatone',
      schemaVersion: 1,
      exportedAt: exportedAt.toISOString(),
      data: {
        ...buildBackup(sampleData(), exportedAt).data,
        sessions: undefined,
        rounds: [session],
      },
    };
    // Hypothetical version 2 renamed `rounds` to `sessions`.
    const rename = (data: Record<string, unknown>) => {
      const { rounds, ...rest } = data;
      return { ...rest, sessions: rounds };
    };
    const result = parseBackup(text(old), { schemaVersion: 2, migrations: [rename] });
    expect(result).toMatchObject({ ok: true, backup: { schemaVersion: 2 } });
    expect(result.ok && result.backup.data.sessions).toEqual([session]);
  });

  it('runs only the migrations above the file version, in order', () => {
    const calls: number[] = [];
    const step = (n: number) => (data: Record<string, unknown>) => {
      calls.push(n);
      return data;
    };
    const backup = { ...buildBackup(sampleData(), exportedAt), schemaVersion: 2 };
    const result = parseBackup(text(backup), {
      schemaVersion: 4,
      migrations: [step(2), step(3), step(4)],
    });
    expect(calls).toEqual([3, 4]);
    expect(result).toMatchObject({ ok: true, backup: { schemaVersion: 4 } });
  });

  it('refuses a file whose migrated data is still invalid', () => {
    const backup = { ...buildBackup(sampleData(), exportedAt), schemaVersion: 1 };
    const result = parseBackup(text(backup), {
      schemaVersion: 2,
      migrations: [(data) => ({ ...data, answers: 'broken' })],
    });
    expect(result).toMatchObject({ ok: false, error: { code: 'invalidShape' } });
  });
});

describe('summarizeBackup', () => {
  it('counts what a restore would bring back', () => {
    const backup = buildBackup(sampleData(), exportedAt);
    expect(summarizeBackup(backup)).toEqual({
      sessions: 1,
      answers: 2,
      stage: { voices: 2, poolSize: 5 },
      exportedAt: '2026-03-02T09:30:00.000Z',
    });
  });

  it('falls back to the first stage when progress was never saved', () => {
    const backup = buildBackup({ ...sampleData(), progress: null }, exportedAt);
    expect(summarizeBackup(backup).stage).toEqual({ voices: 1, poolSize: 2 });
  });
});
