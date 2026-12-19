import type { PitchClass } from '../music/pitch';
import type { AnswerRecord } from './answer';
import { INITIAL_STAGE } from './stage';

let counter = 0;

/** Test helper: a correct single-voice answer at stage (1, 2), overridable field by field. */
export function makeAnswer(overrides: Partial<AnswerRecord> = {}): AnswerRecord {
  counter += 1;
  const target: PitchClass[] = overrides.target ?? [0];
  return {
    id: `answer-${counter}`,
    sessionId: 'session-1',
    answeredAt: '2026-01-01T10:00:00.000Z',
    stage: INITIAL_STAGE,
    target,
    midiNotes: target.map((pc) => 60 + pc),
    timbre: 'piano',
    answer: target,
    correct: true,
    reactionMs: 1000,
    ...overrides,
  };
}

/** Test helper: one record per target, oldest first. */
export function historyOf(targets: readonly PitchClass[]): AnswerRecord[] {
  return targets.map((pc) => makeAnswer({ target: [pc], answer: [pc] }));
}
