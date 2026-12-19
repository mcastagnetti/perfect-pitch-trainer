import { buildBackup, type Backup, type BackupData } from '@/core/backup/backup';
import type { Repositories, SingletonRepository } from './repositories';

async function replaceSingleton<T>(repo: SingletonRepository<T>, value: T | null): Promise<void> {
  if (value === null) await repo.clear();
  else await repo.save(value);
}

/**
 * One entry per store in the backup. The mapped type makes adding a field to `BackupData` a compile error
 * until its line is added here: that is all a new store needs (plus its check in `core/backup/backup.ts`).
 */
const SECTIONS: {
  [K in keyof BackupData]: {
    read(repos: Repositories): Promise<BackupData[K]>;
    replace(repos: Repositories, value: BackupData[K]): Promise<void>;
    /** What the store holds after a reset. */
    empty: BackupData[K];
  };
} = {
  settings: {
    read: (r) => r.settings.get(),
    replace: (r, value) => replaceSingleton(r.settings, value),
    empty: null,
  },
  progress: {
    read: (r) => r.progress.get(),
    replace: (r, value) => replaceSingleton(r.progress, value),
    empty: null,
  },
  gamification: {
    read: (r) => r.gamification.get(),
    replace: (r, value) => replaceSingleton(r.gamification, value),
    empty: null,
  },
  answers: {
    read: (r) => r.answers.all(),
    replace: (r, value) => r.answers.replaceAll(value),
    empty: [],
  },
  sessions: {
    read: (r) => r.sessions.all(),
    replace: (r, value) => r.sessions.replaceAll(value),
    empty: [],
  },
};

const SECTION_KEYS = Object.keys(SECTIONS) as (keyof BackupData)[];

async function readSection<K extends keyof BackupData>(repos: Repositories, key: K) {
  return (await SECTIONS[key].read(repos)) as BackupData[K];
}

async function replaceSection<K extends keyof BackupData>(
  repos: Repositories,
  key: K,
  value: BackupData[K],
) {
  await (SECTIONS[key] as (typeof SECTIONS)[K]).replace(repos, value);
}

export async function exportBackup(repos: Repositories, now: Date): Promise<Backup> {
  const data: Partial<BackupData> = {};
  for (const key of SECTION_KEYS) Object.assign(data, { [key]: await readSection(repos, key) });
  return buildBackup(data as BackupData, now);
}

/**
 * Replaces every store with the backup's, one store at a time. The backup must come from `parseBackup`,
 * which already checked everything a store could reject.
 */
export async function importBackup(repos: Repositories, backup: Backup): Promise<void> {
  for (const key of SECTION_KEYS) await replaceSection(repos, key, backup.data[key]);
}

/** Deletes everything. */
export async function resetAllData(repos: Repositories): Promise<void> {
  for (const key of SECTION_KEYS) await replaceSection(repos, key, SECTIONS[key].empty);
}
