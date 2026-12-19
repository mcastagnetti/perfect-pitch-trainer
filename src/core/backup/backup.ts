import { localDay } from '../gamification/days';
import type { GamificationState } from '../gamification/state';
import type { AnswerRecord } from '../learning/answer';
import { initialProgress, type Progress } from '../learning/progress';
import type { SessionRecord } from '../learning/session';
import type { Stage } from '../learning/stage';
import type { Settings } from '../settings';
import {
  ShapeError,
  checkAnswers,
  checkGamification,
  checkProgress,
  checkSessions,
  checkSettings,
  nullable,
} from './validate';

export const APP_NAME = 'chromatone';

/**
 * Version of the stored data, shared by the IndexedDB schema and the backup file (spec 06).
 * Bumping it needs a migration in `storage/indexed-db.ts` AND one in `BACKUP_MIGRATIONS` below.
 */
export const SCHEMA_VERSION = 1;

/**
 * Everything the app stores. A singleton that was never saved is `null`.
 * A new store is added here, in `DATA_CHECKS` below, in `storage/backup.ts` and in `REPLACERS`
 * (`storage/indexed-db.ts`).
 */
export interface BackupData {
  settings: Settings | null;
  progress: Progress | null;
  gamification: GamificationState | null;
  answers: AnswerRecord[];
  sessions: SessionRecord[];
}

/** The file of spec 06. */
export interface Backup {
  app: typeof APP_NAME;
  schemaVersion: number;
  /** ISO date time. */
  exportedAt: string;
  data: BackupData;
}

type RawData = Record<string, unknown>;

/**
 * Index i turns the `data` of schema version i + 1 into that of version i + 2. Applied in order to files
 * older than `SCHEMA_VERSION`, before validation, so validation only knows the current shape.
 */
export const BACKUP_MIGRATIONS: ((data: RawData) => RawData)[] = [];

const DATA_CHECKS: { [K in keyof BackupData]: (value: unknown, path: string) => BackupData[K] } = {
  settings: nullable(checkSettings),
  progress: nullable(checkProgress),
  gamification: nullable(checkGamification),
  answers: checkAnswers,
  sessions: checkSessions,
};

export type BackupError =
  | { code: 'notJson' }
  | { code: 'notChromatone' }
  | { code: 'invalidVersion' }
  | { code: 'newer'; version: number; supported: number }
  | { code: 'invalidShape'; path: string };

export type ParseResult = { ok: true; backup: Backup } | { ok: false; error: BackupError };

export interface ParseOptions {
  /** Defaults to the app's; overridable so tests can exercise migrations. */
  schemaVersion?: number;
  migrations?: readonly ((data: RawData) => RawData)[];
}

export function buildBackup(data: BackupData, exportedAt: Date): Backup {
  return {
    app: APP_NAME,
    schemaVersion: SCHEMA_VERSION,
    exportedAt: exportedAt.toISOString(),
    data,
  };
}

export function backupFilename(date: Date): string {
  return `${APP_NAME}-backup-${localDay(date)}.json`;
}

/**
 * Checks app name, schema version and shape, and migrates older files to the current version.
 * The result's `backup.schemaVersion` is always the current one.
 */
export function parseBackup(text: string, options: ParseOptions = {}): ParseResult {
  const { schemaVersion = SCHEMA_VERSION, migrations = BACKUP_MIGRATIONS } = options;
  let file: unknown;
  try {
    file = JSON.parse(text);
  } catch {
    return { ok: false, error: { code: 'notJson' } };
  }
  if (typeof file !== 'object' || file === null || Array.isArray(file)) {
    return { ok: false, error: { code: 'notChromatone' } };
  }
  const raw = file as Record<string, unknown>;
  if (raw.app !== APP_NAME) return { ok: false, error: { code: 'notChromatone' } };

  const version = raw.schemaVersion;
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) {
    return { ok: false, error: { code: 'invalidVersion' } };
  }
  if (version > schemaVersion) {
    return { ok: false, error: { code: 'newer', version, supported: schemaVersion } };
  }

  try {
    const exportedAt = raw.exportedAt;
    if (typeof exportedAt !== 'string' || Number.isNaN(Date.parse(exportedAt))) {
      throw new ShapeError('exportedAt');
    }
    if (typeof raw.data !== 'object' || raw.data === null || Array.isArray(raw.data)) {
      throw new ShapeError('data');
    }
    let data = raw.data as RawData;
    for (let from = version; from < schemaVersion; from++) data = migrations[from - 1]!(data);

    const checked = {} as Record<string, unknown>;
    for (const [key, check] of Object.entries(DATA_CHECKS)) {
      checked[key] = check(data[key], `data.${key}`);
    }
    // Keep the original objects: unknown fields pass through.
    return {
      ok: true,
      backup: {
        app: APP_NAME,
        schemaVersion,
        exportedAt: exportedAt as string,
        data: checked as unknown as BackupData,
      },
    };
  } catch (error) {
    if (error instanceof ShapeError)
      return { ok: false, error: { code: 'invalidShape', path: error.path } };
    throw error;
  }
}

export interface BackupSummary {
  sessions: number;
  answers: number;
  stage: Stage;
  exportedAt: string;
}

/** What the import confirmation shows: what the file would bring back. */
export function summarizeBackup(backup: Backup): BackupSummary {
  return {
    sessions: backup.data.sessions.length,
    answers: backup.data.answers.length,
    stage: (backup.data.progress ?? initialProgress()).stage,
    exportedAt: backup.exportedAt,
  };
}
