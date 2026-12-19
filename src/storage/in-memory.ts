import type { BackupData } from '@/core/backup/backup';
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

/** Single records as in `BackupData`; collections keyed by id. */
type State = Omit<BackupData, 'answers' | 'sessions'> & {
  answers: Map<string, AnswerRecord>;
  sessions: Map<string, SessionRecord>;
};

type SingletonKey = 'settings' | 'progress' | 'gamification';

/** Copies `data` into a new state, or throws without touching anything. */
function toState(data: BackupData): State {
  const copy = copyRecord(data);
  const answers = new Map(copy.answers.map((r) => [r.id, r]));
  if (answers.size !== copy.answers.length) throw new Error('Duplicate answer id');
  return { ...copy, answers, sessions: new Map(copy.sessions.map((r) => [r.id, r])) };
}

function singleton<K extends SingletonKey>(
  state: State,
  key: K,
): SingletonRepository<NonNullable<State[K]>> {
  return {
    get: async () => {
      const stored = state[key];
      return stored === null ? null : (copyRecord(stored) as NonNullable<State[K]>);
    },
    save: async (value) => {
      state[key] = copyRecord(value);
    },
  };
}

/** Same behavior as IndexedDB, kept in a plain object. For tests. */
export function createInMemoryRepositories(seed: InMemorySeed = {}): Repositories {
  const state = toState({
    settings: seed.settings ?? null,
    progress: seed.progress ?? null,
    gamification: seed.gamification ?? null,
    answers: seed.answers ?? [],
    sessions: seed.sessions ?? [],
  });

  const sortedAnswers = () => [...state.answers.values()].sort(byAnsweredAt).map(copyRecord);
  const sortedSessions = () => [...state.sessions.values()].sort(byStartedAt).map(copyRecord);

  return {
    settings: singleton(state, 'settings'),
    progress: singleton(state, 'progress'),
    gamification: singleton(state, 'gamification'),
    answers: {
      add: async (record) => {
        if (state.answers.has(record.id)) throw new Error(`Answer ${record.id} already exists`);
        state.answers.set(record.id, copyRecord(record));
      },
      all: async () => sortedAnswers(),
      bySession: async (sessionId) => sortedAnswers().filter((r) => r.sessionId === sessionId),
    },
    sessions: {
      save: async (record) => {
        state.sessions.set(record.id, copyRecord(record));
      },
      get: async (id) => {
        const record = state.sessions.get(id);
        return record ? copyRecord(record) : null;
      },
      all: async () => sortedSessions(),
      byDay: async (day) => sortedSessions().filter((r) => r.day === day),
    },
    replaceAllData: async (data) => {
      Object.assign(state, toState(data));
    },
  };
}
