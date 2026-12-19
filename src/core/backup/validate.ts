import type { GamificationState } from '../gamification/state';
import type { AnswerRecord } from '../learning/answer';
import type { Progress } from '../learning/progress';
import type { SessionRecord } from '../learning/session';
import type { Settings } from '../settings';
import { PITCH_CLASS_COUNT } from '../music/note-colors';
import { TIMBRES } from '../music/timbre';

/** Thrown by the checks below with the path of the first bad value (`data.answers[3].target`). */
export class ShapeError extends Error {
  constructor(readonly path: string) {
    super(`Invalid value at ${path}`);
  }
}

type Json = Record<string, unknown>;

function fail(path: string): never {
  throw new ShapeError(path);
}

function isObject(value: unknown): value is Json {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function object(value: unknown, path: string): Json {
  return isObject(value) ? value : fail(path);
}

function array(value: unknown, path: string): unknown[] {
  return Array.isArray(value) ? value : fail(path);
}

function string(value: unknown, path: string): string {
  return typeof value === 'string' ? value : fail(path);
}

function boolean(value: unknown, path: string): boolean {
  return typeof value === 'boolean' ? value : fail(path);
}

function number(value: unknown, path: string, min = -Infinity, max = Infinity): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max
    ? value
    : fail(path);
}

function integer(value: unknown, path: string, min = -Infinity, max = Infinity): number {
  return Number.isInteger(value) ? number(value, path, min, max) : fail(path);
}

function oneOf<T extends string>(value: unknown, options: readonly T[], path: string): T {
  return options.includes(value as T) ? (value as T) : fail(path);
}

function isoDate(value: unknown, path: string): string {
  return typeof value === 'string' && value !== '' && !Number.isNaN(Date.parse(value))
    ? value
    : fail(path);
}

function localDayString(value: unknown, path: string): string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : fail(path);
}

function pitchClass(value: unknown, path: string): number {
  return integer(value, path, 0, PITCH_CLASS_COUNT - 1);
}

function pitchClasses(value: unknown, path: string, min: number, max: number): void {
  const items = array(value, path);
  if (items.length < min || items.length > max) fail(path);
  items.forEach((item, i) => pitchClass(item, `${path}[${i}]`));
}

function stage(value: unknown, path: string): void {
  const record = object(value, path);
  const voices = integer(record.voices, `${path}.voices`, 1, 3);
  integer(record.poolSize, `${path}.poolSize`, voices === 1 ? 2 : 4, PITCH_CLASS_COUNT);
}

/** Runs `check` when the field is present: settings added later are not required in older files. */
function optional(
  record: Json,
  key: string,
  check: (value: unknown, path: string) => unknown,
  path: string,
) {
  if (record[key] !== undefined) check(record[key], `${path}.${key}`);
}

/**
 * Settings: only the language is required. The settings store fills missing fields with defaults on load,
 * so a file written before a setting existed still restores cleanly.
 */
export function checkSettings(value: unknown, path: string): Settings {
  const s = object(value, path);
  oneOf(s.locale, ['fr', 'en'], `${path}.locale`);
  optional(s, 'notation', (v, p) => oneOf(v, ['solfege', 'letters'], p), path);
  optional(s, 'blackKeys', (v, p) => oneOf(v, ['sharps', 'both'], p), path);
  optional(s, 'sessionLength', (v, p) => integer(v, p, 10, 40), path);
  optional(s, 'dailyGoal', (v, p) => integer(v, p, 1, 10), path);
  optional(
    s,
    'timbreMode',
    (v, p) => {
      const mode = object(v, p);
      if (oneOf(mode.kind, ['progressive', 'forced'], `${p}.kind`) === 'forced') {
        oneOf(mode.timbre, TIMBRES, `${p}.timbre`);
      }
    },
    path,
  );
  optional(s, 'earCleaner', (v, p) => oneOf(v, ['notes', 'noise', 'off'], p), path);
  for (const key of ['coloredButtons', 'feedbackSounds', 'haptics', 'onboardingDone']) {
    optional(s, key, boolean, path);
  }
  optional(s, 'volume', (v, p) => number(v, p, 0, 1), path);
  optional(
    s,
    'anchors',
    (v, p) => {
      for (const [key, anchor] of Object.entries(object(v, p))) {
        pitchClass(Number(key), `${p}.${key}`);
        string(anchor, `${p}.${key}`);
      }
    },
    path,
  );
  return s as unknown as Settings;
}

export function checkProgress(value: unknown, path: string): Progress {
  const p = object(value, path);
  const order = array(p.noteOrder, `${path}.noteOrder`);
  pitchClasses(order, `${path}.noteOrder`, PITCH_CLASS_COUNT, PITCH_CLASS_COUNT);
  if (new Set(order).size !== PITCH_CLASS_COUNT) fail(`${path}.noteOrder`);
  stage(p.stage, `${path}.stage`);
  array(p.stageHistory, `${path}.stageHistory`).forEach((entry, i) => {
    const at = `${path}.stageHistory[${i}]`;
    const item = object(entry, at);
    stage(item.stage, `${at}.stage`);
    isoDate(item.reachedAt, `${at}.reachedAt`);
  });
  boolean(p.pendingLevelUp, `${path}.pendingLevelUp`);
  return p as unknown as Progress;
}

export function checkGamification(value: unknown, path: string): GamificationState {
  const g = object(value, path);
  integer(g.streak, `${path}.streak`, 0);
  if (g.lastCountedDay !== null) localDayString(g.lastCountedDay, `${path}.lastCountedDay`);
  integer(g.jokers, `${path}.jokers`, 0, 2);
  array(g.badges, `${path}.badges`).forEach((entry, i) => {
    const at = `${path}.badges[${i}]`;
    const badge = object(entry, at);
    string(badge.id, `${at}.id`);
    isoDate(badge.earnedAt, `${at}.earnedAt`);
  });
  array(g.unlockedTimbres, `${path}.unlockedTimbres`).forEach((timbre, i) =>
    oneOf(timbre, TIMBRES, `${path}.unlockedTimbres[${i}]`),
  );
  return g as unknown as GamificationState;
}

/** Each id must be unique: answers and sessions are stored by id. */
function eachRecord<T>(
  value: unknown,
  path: string,
  check: (record: Json, at: string) => void,
): T[] {
  const ids = new Set<string>();
  const records = array(value, path);
  records.forEach((entry, i) => {
    const at = `${path}[${i}]`;
    const record = object(entry, at);
    const id = string(record.id, `${at}.id`);
    if (id === '' || ids.has(id)) fail(`${at}.id`);
    ids.add(id);
    check(record, at);
  });
  return records as T[];
}

export function checkAnswers(value: unknown, path: string): AnswerRecord[] {
  return eachRecord<AnswerRecord>(value, path, (a, at) => {
    string(a.sessionId, `${at}.sessionId`);
    isoDate(a.answeredAt, `${at}.answeredAt`);
    stage(a.stage, `${at}.stage`);
    pitchClasses(a.target, `${at}.target`, 1, 3);
    array(a.midiNotes, `${at}.midiNotes`).forEach((n, i) =>
      integer(n, `${at}.midiNotes[${i}]`, 0, 127),
    );
    oneOf(a.timbre, TIMBRES, `${at}.timbre`);
    pitchClasses(a.answer, `${at}.answer`, 0, 3);
    boolean(a.correct, `${at}.correct`);
    number(a.reactionMs, `${at}.reactionMs`, 0);
  });
}

export function checkSessions(value: unknown, path: string): SessionRecord[] {
  return eachRecord<SessionRecord>(value, path, (s, at) => {
    isoDate(s.startedAt, `${at}.startedAt`);
    if (s.endedAt !== null) isoDate(s.endedAt, `${at}.endedAt`);
    integer(s.plannedLength, `${at}.plannedLength`, 1);
    integer(s.answeredCount, `${at}.answeredCount`, 0);
    integer(s.correctCount, `${at}.correctCount`, 0);
    boolean(s.completed, `${at}.completed`);
    localDayString(s.day, `${at}.day`);
  });
}

/** A store that was never saved is exported as `null`. */
export function nullable<T>(check: (value: unknown, path: string) => T) {
  return (value: unknown, path: string): T | null => (value === null ? null : check(value, path));
}
