import { randomInt, type Rng } from '../random';

export const MASCOT_EXPRESSIONS = ['idle', 'happy', 'encouraging', 'celebrating'] as const;
export type MascotExpression = (typeof MASCOT_EXPRESSIONS)[number];

/** Spec 04, Mascot table: one situation maps to one expression and one message pool. */
const EXPRESSION_BY_SITUATION = {
  greeting: 'idle',
  listening: 'idle',
  correct: 'happy',
  sessionGood: 'happy',
  wrong: 'encouraging',
  sessionLow: 'encouraging',
  streakLost: 'encouraging',
  levelUp: 'celebrating',
  badge: 'celebrating',
  dailyGoal: 'celebrating',
  jokerSaved: 'celebrating',
} as const satisfies Record<string, MascotExpression>;

export type MascotSituation = keyof typeof EXPRESSION_BY_SITUATION;

export const MASCOT_SITUATIONS = Object.keys(EXPRESSION_BY_SITUATION) as MascotSituation[];

export function expressionFor(situation: MascotSituation): MascotExpression {
  return EXPRESSION_BY_SITUATION[situation];
}

export const GOOD_SESSION_ACCURACY = 0.8;

export function summarySituation(accuracy: number): 'sessionGood' | 'sessionLow' {
  return accuracy >= GOOD_SESSION_ACCURACY ? 'sessionGood' : 'sessionLow';
}

/** Messages per situation. i18n holds `mascot.<situation>.<0..n-1>` in both languages. */
export const MESSAGE_POOL_SIZE: Record<MascotSituation, number> = {
  greeting: 4,
  listening: 3,
  correct: 5,
  wrong: 5,
  sessionGood: 4,
  sessionLow: 4,
  streakLost: 3,
  levelUp: 3,
  badge: 3,
  dailyGoal: 3,
  jokerSaved: 3,
};

/** Random message index, never equal to `previous` so the same line does not show twice in a row. */
export function pickMessage(situation: MascotSituation, rng: Rng, previous?: number): number {
  const size = MESSAGE_POOL_SIZE[situation];
  if (previous === undefined || previous < 0 || previous >= size)
    return randomInt(rng, 0, size - 1);
  const index = randomInt(rng, 0, size - 2);
  return index >= previous ? index + 1 : index;
}

export function messageKey(situation: MascotSituation, index: number): string {
  return `mascot.${situation}.${index}`;
}
