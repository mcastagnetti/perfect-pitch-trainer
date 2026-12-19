import type { GamificationState } from '@/core/gamification/state';
import type { AnswerRecord } from '@/core/learning/answer';
import type { Progress } from '@/core/learning/progress';
import type { SessionRecord } from '@/core/learning/session';
import type { Settings } from '@/core/settings';
import { openDB, type DBSchema, type IDBPDatabase, type IDBPTransaction } from 'idb';
import { SCHEMA_VERSION, type BackupData } from '@/core/backup/backup';
import {
  byAnsweredAt,
  byStartedAt,
  copyRecord,
  type Repositories,
  type SingletonRepository,
} from './repositories';

export const DB_NAME = 'chromatone';
export { SCHEMA_VERSION };

export interface ChromaToneDb extends DBSchema {
  settings: { key: 'settings'; value: Settings };
  progress: { key: 'progress'; value: Progress };
  gamification: { key: 'gamification'; value: GamificationState };
  answers: { key: string; value: AnswerRecord; indexes: { answeredAt: string; sessionId: string } };
  sessions: { key: string; value: SessionRecord; indexes: { day: string } };
}

type Database = IDBPDatabase<ChromaToneDb>;

/** One function per version, run in order on upgrade. Index i upgrades from version i to i + 1. */
const MIGRATIONS: ((db: Database) => void)[] = [
  (db) => {
    db.createObjectStore('settings');
    db.createObjectStore('progress');
    db.createObjectStore('gamification');
    const answers = db.createObjectStore('answers', { keyPath: 'id' });
    answers.createIndex('answeredAt', 'answeredAt');
    answers.createIndex('sessionId', 'sessionId');
    const sessions = db.createObjectStore('sessions', { keyPath: 'id' });
    sessions.createIndex('day', 'day');
  },
];

export function openChromaToneDb(name = DB_NAME): Promise<Database> {
  return openDB<ChromaToneDb>(name, SCHEMA_VERSION, {
    upgrade(db, oldVersion) {
      for (let version = oldVersion; version < SCHEMA_VERSION; version++) MIGRATIONS[version]!(db);
    },
  });
}

type SingletonStore = 'settings' | 'progress' | 'gamification';

function singleton<S extends SingletonStore>(
  db: Promise<Database>,
  store: S,
): SingletonRepository<ChromaToneDb[S]['value']> {
  return {
    get: async () => ((await (await db).get(store, store)) as ChromaToneDb[S]['value']) ?? null,
    save: async (value) => {
      const copy = copyRecord(value);
      await (await db).put(store, copy, store);
    },
  };
}

type ReplaceTransaction = IDBPTransaction<ChromaToneDb, (keyof BackupData)[], 'readwrite'>;

async function replaceSingleton<S extends SingletonStore>(
  tx: ReplaceTransaction,
  store: S,
  value: ChromaToneDb[S]['value'] | null,
): Promise<void> {
  if (value === null) await tx.objectStore(store).delete(store);
  else await tx.objectStore(store).put(value, store);
}

/**
 * How `replaceAllData` writes each store, inside one transaction over all of them. The mapped type
 * makes a new field of `BackupData` a compile error until its line is added here.
 */
const REPLACERS: {
  [K in keyof BackupData]: (tx: ReplaceTransaction, value: BackupData[K]) => Promise<void>;
} = {
  settings: (tx, value) => replaceSingleton(tx, 'settings', value),
  progress: (tx, value) => replaceSingleton(tx, 'progress', value),
  gamification: (tx, value) => replaceSingleton(tx, 'gamification', value),
  answers: async (tx, records) => {
    const store = tx.objectStore('answers');
    await store.clear();
    for (const record of records) await store.add(record);
  },
  sessions: async (tx, records) => {
    const store = tx.objectStore('sessions');
    await store.clear();
    for (const record of records) await store.put(record);
  },
};

const REPLACED_STORES = Object.keys(REPLACERS) as (keyof BackupData)[];

async function replaceAllData(db: Database, data: BackupData): Promise<void> {
  const tx = db.transaction(REPLACED_STORES, 'readwrite');
  // A failed request aborts the transaction by itself, rolling back every store; `done` then
  // rejects, which is reported by the throw below.
  const done = tx.done.catch(() => {});
  try {
    for (const key of REPLACED_STORES) {
      await (REPLACERS[key] as (tx: ReplaceTransaction, value: unknown) => Promise<void>)(
        tx,
        data[key],
      );
    }
  } catch (error) {
    await done;
    throw error;
  }
  await tx.done;
}

/**
 * Production repositories (spec 06). Synchronous: each call awaits the opening database, and calls
 * made in order still run in order. Writes copy their input before awaiting, so later mutations are not saved.
 */
export function createIndexedDbRepositories({ name = DB_NAME } = {}): Repositories {
  const db = openChromaToneDb(name);
  // Avoids an unhandled rejection when nothing has used the database yet; calls still reject.
  db.catch(() => {});

  return {
    settings: singleton(db, 'settings'),
    progress: singleton(db, 'progress'),
    gamification: singleton(db, 'gamification'),
    answers: {
      add: async (record) => {
        const copy = copyRecord(record);
        await (await db).add('answers', copy);
      },
      all: async () => (await db).getAllFromIndex('answers', 'answeredAt'),
      bySession: async (sessionId) => {
        const records = await (await db).getAllFromIndex('answers', 'sessionId', sessionId);
        return records.sort(byAnsweredAt);
      },
    },
    sessions: {
      save: async (record) => {
        const copy = copyRecord(record);
        await (await db).put('sessions', copy);
      },
      get: async (id) => (await (await db).get('sessions', id)) ?? null,
      all: async () => (await (await db).getAll('sessions')).sort(byStartedAt),
      byDay: async (day) =>
        (await (await db).getAllFromIndex('sessions', 'day', day)).sort(byStartedAt),
    },
    replaceAllData: async (data) => {
      const copy = copyRecord(data);
      await replaceAllData(await db, copy);
    },
  };
}
