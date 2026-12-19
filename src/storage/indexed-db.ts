import type { GamificationState } from '@/core/gamification/state';
import type { AnswerRecord } from '@/core/learning/answer';
import type { Progress } from '@/core/learning/progress';
import type { SessionRecord } from '@/core/learning/session';
import type { Settings } from '@/core/settings';
import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import { SCHEMA_VERSION } from '@/core/backup/backup';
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
    clear: async () => {
      await (await db).delete(store, store);
    },
  };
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
      replaceAll: async (records) => {
        const copies = records.map(copyRecord);
        const tx = (await db).transaction('answers', 'readwrite');
        // A failed add aborts the transaction by itself; `done` then rejects, which is reported by the throw below.
        const done = tx.done.catch(() => {});
        try {
          await tx.store.clear();
          for (const record of copies) await tx.store.add(record);
        } catch (error) {
          await done;
          throw error;
        }
        await tx.done;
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
      replaceAll: async (records) => {
        const copies = records.map(copyRecord);
        const tx = (await db).transaction('sessions', 'readwrite');
        await tx.store.clear();
        for (const record of copies) await tx.store.put(record);
        await tx.done;
      },
    },
  };
}
