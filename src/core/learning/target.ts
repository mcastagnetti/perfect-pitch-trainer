import type { PitchClass } from '../music/pitch';
import { pickWeighted, type Rng } from '../random';
import type { AnswerRecord } from './answer';
import { noteWeights } from './note-stats';
import type { Stage } from './stage';

const MAX_SAME_TARGET_IN_A_ROW = 3;
const NO_REPEAT_FROM_POOL_SIZE = 4;

/**
 * Draws the next target from the pool. `history` is oldest first.
 * Single voice only for now. Candidates are drawn with `noteWeights`.
 */
export function pickTarget(
  stage: Stage,
  order: readonly PitchClass[],
  history: readonly AnswerRecord[],
  rng: Rng,
): PitchClass[] {
  if (stage.voices !== 1) throw new Error('pickTarget: polyphony is not supported yet');
  const weights = noteWeights(stage, order, history);
  const excluded = excludedSingleTarget(weights.size, history);
  const candidates = [...weights.keys()].filter((pc) => pc !== excluded);
  return [
    pickWeighted(
      rng,
      candidates,
      candidates.map((pc) => weights.get(pc) ?? 0),
    ),
  ];
}

function excludedSingleTarget(
  poolSize: number,
  history: readonly AnswerRecord[],
): PitchClass | null {
  const runLength = poolSize >= NO_REPEAT_FROM_POOL_SIZE ? 1 : MAX_SAME_TARGET_IN_A_ROW;
  const recent = history.slice(-runLength);
  if (recent.length < runLength) return null;
  const last = singleTarget(recent[recent.length - 1]);
  return recent.every((r) => singleTarget(r) === last) ? last : null;
}

function singleTarget(record: AnswerRecord | undefined): PitchClass | null {
  return record?.target.length === 1 ? (record.target[0] as PitchClass) : null;
}
