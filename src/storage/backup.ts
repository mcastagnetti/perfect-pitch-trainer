import { buildBackup, type Backup, type BackupData } from '@/core/backup/backup';
import type { Repositories } from './repositories';

/**
 * One entry per store in the backup. The mapped type makes adding a field to `BackupData` a compile error
 * until its line is added here and in each `replaceAllData` (`REPLACERS` in `indexed-db.ts`; the in-memory
 * state follows `BackupData`), plus its check in `core/backup/backup.ts`.
 */
const SECTIONS: {
  [K in keyof BackupData]: {
    read(repos: Repositories): Promise<BackupData[K]>;
    /** What the store holds after a reset. */
    empty: BackupData[K];
  };
} = {
  settings: { read: (r) => r.settings.get(), empty: null },
  progress: { read: (r) => r.progress.get(), empty: null },
  gamification: { read: (r) => r.gamification.get(), empty: null },
  answers: { read: (r) => r.answers.all(), empty: [] },
  sessions: { read: (r) => r.sessions.all(), empty: [] },
};

const SECTION_KEYS = Object.keys(SECTIONS) as (keyof BackupData)[];

async function readSection<K extends keyof BackupData>(repos: Repositories, key: K) {
  return (await SECTIONS[key].read(repos)) as BackupData[K];
}

export async function exportBackup(repos: Repositories, now: Date): Promise<Backup> {
  const data: Partial<BackupData> = {};
  for (const key of SECTION_KEYS) Object.assign(data, { [key]: await readSection(repos, key) });
  return buildBackup(data as BackupData, now);
}

/**
 * Replaces every store with the backup's, all or nothing. The backup must come from `parseBackup`,
 * which already checked the shape of every record.
 */
export async function importBackup(repos: Repositories, backup: Backup): Promise<void> {
  await repos.replaceAllData(backup.data);
}

/** Deletes everything, all or nothing. */
export async function resetAllData(repos: Repositories): Promise<void> {
  const empty: Partial<BackupData> = {};
  for (const key of SECTION_KEYS) Object.assign(empty, { [key]: SECTIONS[key].empty });
  await repos.replaceAllData(empty as BackupData);
}
