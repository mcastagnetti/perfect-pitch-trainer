import type { MidiNote, PitchClass } from '../music/pitch';
import type { Timbre } from '../music/timbre';
import type { Stage } from './stage';

/** One answered question (spec 06). History is kept oldest first. */
export interface AnswerRecord {
  id: string;
  sessionId: string;
  /** ISO date time. */
  answeredAt: string;
  stage: Stage;
  /** 1 to 3 pitch classes. */
  target: PitchClass[];
  /** As played. */
  midiNotes: MidiNote[];
  timbre: Timbre;
  answer: PitchClass[];
  /** Whole question, all or nothing. */
  correct: boolean;
  reactionMs: number;
}

export function isCorrectAnswer(
  target: readonly PitchClass[],
  answer: readonly PitchClass[],
): boolean {
  const expected = new Set(target);
  const given = new Set(answer);
  return expected.size === given.size && [...expected].every((pc) => given.has(pc));
}

export interface Score {
  answered: number;
  correct: number;
  /** 0..1, 0 when nothing was answered. */
  accuracy: number;
}

export function scoreAnswers(records: readonly Pick<AnswerRecord, 'correct'>[]): Score {
  const correct = records.filter((r) => r.correct).length;
  return {
    answered: records.length,
    correct,
    accuracy: records.length === 0 ? 0 : correct / records.length,
  };
}
