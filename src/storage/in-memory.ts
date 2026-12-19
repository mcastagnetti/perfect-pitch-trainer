import type { GamificationState } from '@/core/gamification/state';
import type { AnswerRecord } from '@/core/learning/answer';
import type { Progress } from '@/core/learning/progress';
import type { SessionRecord } from '@/core/learning/session';
import type { Settings } from '@/core/settings';
import {
  byAnsweredAt,
  byStartedAt,
  copyRecord,
  type Repositories,
  type SingletonRepository,
} from './repositories';

export interface InMemorySeed {
  settings?: Settings;
  progress?: Progress;
  gamification?: GamificationState;
  answers?: AnswerRecord[];
  sessions?: SessionRecord[];
}

function singleton<T>(initial: T | undefined): SingletonRepository<T> {
  let stored: T | null = initial === undefined ? null : copyRecord(initial);
  return {
    get: async () => (stored === null ? null : copyRecord(stored)),
    save: async (value) => {
      stored = copyRecord(value);
    },
    clear: async () => {
      stored = null;
    },
  };
}

/** Same behavior as IndexedDB, kept in a plain object. For tests. */
export function createInMemoryRepositories(seed: InMemorySeed = {}): Repositories {
  let answers = new Map((seed.answers ?? []).map((r) => [r.id, copyRecord(r)]));
  let sessions = new Map((seed.sessions ?? []).map((r) => [r.id, copyRecord(r)]));

  const sortedAnswers = () => [...answers.values()].sort(byAnsweredAt).map(copyRecord);
  const sortedSessions = () => [...sessions.values()].sort(byStartedAt).map(copyRecord);

  return {
    settings: singleton(seed.settings),
    progress: singleton(seed.progress),
    gamification: singleton(seed.gamification),
    answers: {
      add: async (record) => {
        if (answers.has(record.id)) throw new Error(`Answer ${record.id} already exists`);
        answers.set(record.id, copyRecord(record));
      },
      all: async () => sortedAnswers(),
      bySession: async (sessionId) => sortedAnswers().filter((r) => r.sessionId === sessionId),
      replaceAll: async (records) => {
        const next = new Map(records.map((r) => [r.id, copyRecord(r)]));
        if (next.size !== records.length) throw new Error('Duplicate answer id');
        answers = next;
      },
    },
    sessions: {
      save: async (record) => {
        sessions.set(record.id, copyRecord(record));
      },
      get: async (id) => {
        const record = sessions.get(id);
        return record ? copyRecord(record) : null;
      },
      all: async () => sortedSessions(),
      byDay: async (day) => sortedSessions().filter((r) => r.day === day),
      replaceAll: async (records) => {
        sessions = new Map(records.map((r) => [r.id, copyRecord(r)]));
      },
    },
  };
}
