import type { GamificationState } from '@/core/gamification/state';
import type { AnswerRecord } from '@/core/learning/answer';
import type { Progress } from '@/core/learning/progress';
import type { SessionRecord } from '@/core/learning/session';
import type { Settings } from '@/core/settings';

/** A store holding one record. `get` resolves to null until the first `save`. */
export interface SingletonRepository<T> {
  get(): Promise<T | null>;
  save(value: T): Promise<void>;
  /** Back to the never-saved state. */
  clear(): Promise<void>;
}

export type SettingsRepository = SingletonRepository<Settings>;
export type ProgressRepository = SingletonRepository<Progress>;
export type GamificationRepository = SingletonRepository<GamificationState>;

/** Append-only: the source of truth for statistics. */
export interface AnswerRepository {
  /** Rejects if a record with the same id exists. */
  add(record: AnswerRecord): Promise<void>;
  /** Oldest first (by `answeredAt`). */
  all(): Promise<AnswerRecord[]>;
  /** Oldest first. */
  bySession(sessionId: string): Promise<AnswerRecord[]>;
  /** Import and reset only. All or nothing: rejects, leaving the old records, on a duplicate id. */
  replaceAll(records: readonly AnswerRecord[]): Promise<void>;
}

export interface SessionRepository {
  /** Inserts or replaces by id. */
  save(record: SessionRecord): Promise<void>;
  get(id: string): Promise<SessionRecord | null>;
  /** Oldest first (by `startedAt`). */
  all(): Promise<SessionRecord[]>;
  /** Oldest first. `day` is YYYY-MM-DD. */
  byDay(day: string): Promise<SessionRecord[]>;
  /** Import and reset only. All or nothing. */
  replaceAll(records: readonly SessionRecord[]): Promise<void>;
}

/**
 * The only way the app reads or writes data (spec 06). Stores receive it through `AppServices`.
 * Records are plain JSON data: implementations store and return copies.
 */
export interface Repositories {
  settings: SettingsRepository;
  progress: ProgressRepository;
  answers: AnswerRepository;
  sessions: SessionRepository;
  gamification: GamificationRepository;
}

/** Deep copy of JSON data. Also strips Vue proxies, which IndexedDB cannot clone. */
export function copyRecord<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export function byAnsweredAt(a: AnswerRecord, b: AnswerRecord): number {
  return a.answeredAt < b.answeredAt ? -1 : a.answeredAt > b.answeredAt ? 1 : 0;
}

export function byStartedAt(a: SessionRecord, b: SessionRecord): number {
  return a.startedAt < b.startedAt ? -1 : a.startedAt > b.startedAt ? 1 : 0;
}
