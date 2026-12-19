import type { Timbre } from '../music/timbre';
import type { PitchClass } from '../music/pitch';
import type { AnswerRecord } from '../learning/answer';
import { meetsCriterion, nextStage } from '../learning/level-up';
import { masteredNotes } from '../learning/mastery';
import { fragileNotes } from '../learning/note-stats';
import type { Stage } from '../learning/stage';
import { addDays, type Day } from './days';

/** The 19 badges of spec 04, in display order. `group` drives the icon and the grid sections. */
export const BADGES = [
  { id: 'first-session', group: 'start' },
  { id: 'first-perfect', group: 'start' },
  { id: 'note-3', group: 'notes' },
  { id: 'note-6', group: 'notes' },
  { id: 'note-9', group: 'notes' },
  { id: 'note-12', group: 'notes' },
  { id: 'poly-2', group: 'chords' },
  { id: 'poly-2-full', group: 'chords' },
  { id: 'poly-3', group: 'chords' },
  { id: 'poly-3-full', group: 'chords' },
  { id: 'streak-7', group: 'habit' },
  { id: 'streak-30', group: 'habit' },
  { id: 'streak-100', group: 'habit' },
  { id: 'goal-7', group: 'habit' },
  { id: 'timbre-triangle', group: 'sound' },
  { id: 'timbre-sawtooth', group: 'sound' },
  { id: 'timbre-sine', group: 'sound' },
  { id: 'anchors-3', group: 'memory' },
  { id: 'comeback', group: 'memory' },
] as const;

export type BadgeId = (typeof BADGES)[number]['id'];
export type BadgeGroup = (typeof BADGES)[number]['group'];

export interface EarnedBadge {
  id: string;
  /** ISO timestamp. */
  earnedAt: string;
}

/** Everything the conditions read. The caller decides when to evaluate (after a session, a level-up). */
export interface BadgeContext {
  stage: Stage;
  noteOrder: readonly PitchClass[];
  /** Answer history, oldest first (only read at the final stage). */
  history: readonly AnswerRecord[];
  /** Completed sessions, the one just finished included. */
  completedSessions: number;
  /** The session that just finished, if any. */
  session: { answered: number; correct: number } | null;
  /** Current streak (spec 04). */
  streak: number;
  /** Days in a row, ending today or on the last session day, where the daily goal was reached. */
  goalStreak: number;
  unlockedTimbres: readonly Timbre[];
  anchorCount: number;
  /** A fragile note stopped being fragile (see `recoveredNotes`). */
  recovered: boolean;
}

const PERFECT_MIN_QUESTIONS = 20;
const NOTES_MILESTONES = [
  ['note-3', 3],
  ['note-6', 6],
  ['note-9', 9],
] as const;
const STREAK_MILESTONES = [
  ['streak-7', 7],
  ['streak-30', 30],
  ['streak-100', 100],
] as const;
const GOAL_STREAK_DAYS = 7;
const ANCHORS_REQUIRED = 3;
const FULL_CIRCLE = 12;
const TIMBRE_BADGES: readonly [Timbre, BadgeId][] = [
  ['triangle', 'timbre-triangle'],
  ['sawtooth', 'timbre-sawtooth'],
  ['sine', 'timbre-sine'],
];

/** Every badge whose condition holds, in catalog order. */
export function deservedBadges(ctx: BadgeContext): BadgeId[] {
  const earned = new Set<BadgeId>();
  const { stage, noteOrder } = ctx;

  if (ctx.completedSessions >= 1) earned.add('first-session');
  const { session } = ctx;
  if (
    session &&
    session.answered >= PERFECT_MIN_QUESTIONS &&
    session.correct === session.answered
  ) {
    earned.add('first-perfect');
  }

  const singleVoice = masteredNotes(stage, noteOrder, 1).length;
  for (const [id, count] of NOTES_MILESTONES) if (singleVoice >= count) earned.add(id);
  if (singleVoice >= FULL_CIRCLE) earned.add('note-12');

  if (stage.voices >= 2) earned.add('poly-2');
  if (masteredNotes(stage, noteOrder, 2).length >= FULL_CIRCLE) earned.add('poly-2-full');
  if (stage.voices >= 3) earned.add('poly-3');
  if (masteredNotes(stage, noteOrder, 3).length >= FULL_CIRCLE || finalStageMastered(ctx)) {
    earned.add('poly-3-full');
  }

  for (const [id, days] of STREAK_MILESTONES) if (ctx.streak >= days) earned.add(id);
  if (ctx.goalStreak >= GOAL_STREAK_DAYS) earned.add('goal-7');

  for (const [timbre, id] of TIMBRE_BADGES)
    if (ctx.unlockedTimbres.includes(timbre)) earned.add(id);

  if (ctx.anchorCount >= ANCHORS_REQUIRED) earned.add('anchors-3');
  if (ctx.recovered) earned.add('comeback');

  return BADGES.map((b) => b.id).filter((id) => earned.has(id));
}

/**
 * At the last stage there is no level-up to accept, so "mastered at 3 voices" can only mean
 * that the level-up criterion is met there.
 */
function finalStageMastered({ stage, noteOrder, history }: BadgeContext): boolean {
  return nextStage(stage) === null && meetsCriterion(stage, noteOrder, history);
}

/** Deserved badges not earned yet: badges are earned once and never taken back. */
export function newBadges(ctx: BadgeContext, earned: readonly EarnedBadge[]): BadgeId[] {
  const have = new Set(earned.map((b) => b.id));
  return deservedBadges(ctx).filter((id) => !have.has(id));
}

/**
 * Days in a row, counting back from `endDay`, with at least `goal` completed sessions.
 * `completedByDay` is the number of completed sessions per day.
 */
export function consecutiveGoalDays(
  completedByDay: Readonly<Record<Day, number>>,
  goal: number,
  endDay: Day,
): number {
  let count = 0;
  for (let day = endDay; (completedByDay[day] ?? 0) >= goal; day = addDays(day, -1)) count += 1;
  return count;
}

/** Notes with a non-blank anchor. */
export function anchorCount(anchors: Readonly<Partial<Record<PitchClass, string>>>): number {
  return Object.values(anchors).filter((text) => text.trim() !== '').length;
}

/** Notes that were fragile with `before` as history and no longer are with `after` (comeback). */
export function recoveredNotes(
  stage: Stage,
  before: readonly AnswerRecord[],
  after: readonly AnswerRecord[],
): PitchClass[] {
  const stillFragile = new Set(fragileNotes(stage, after));
  return fragileNotes(stage, before).filter((pc) => !stillFragile.has(pc));
}
