import { sortChromatic, type PitchClass } from '../music/pitch';
import { pickWeighted, type Rng } from '../random';
import { isCorrectAnswer, type AnswerRecord } from './answer';
import { noteWeights } from './note-stats';
import type { Stage } from './stage';

const MAX_SAME_TARGET_IN_A_ROW = 3;
const NO_REPEAT_FROM_POOL_SIZE = 4;
const MAX_CHORD_REDRAWS = 10;

/**
 * Draws the next target from the pool with `noteWeights`. `history` is oldest first.
 * Chords are `stage.voices` distinct notes, chromatically sorted.
 */
export function pickTarget(
  stage: Stage,
  order: readonly PitchClass[],
  history: readonly AnswerRecord[],
  rng: Rng,
): PitchClass[] {
  const weights = noteWeights(stage, order, history);
  if (stage.voices > 1) return pickChord(stage.voices, weights, history.at(-1), rng);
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

function pickChord(
  voices: number,
  weights: ReadonlyMap<PitchClass, number>,
  previous: AnswerRecord | undefined,
  rng: Rng,
): PitchClass[] {
  let chord = drawChord(voices, weights, rng);
  for (let redraws = 0; redraws < MAX_CHORD_REDRAWS; redraws++) {
    if (!previous || !isCorrectAnswer(previous.target, chord)) break;
    chord = drawChord(voices, weights, rng);
  }
  return chord;
}

/** Weighted draw without replacement. */
function drawChord(
  voices: number,
  weights: ReadonlyMap<PitchClass, number>,
  rng: Rng,
): PitchClass[] {
  const remaining = [...weights.keys()];
  const chord: PitchClass[] = [];
  while (chord.length < voices && remaining.length > 0) {
    const pc = pickWeighted(
      rng,
      remaining,
      remaining.map((p) => weights.get(p) ?? 0),
    );
    chord.push(pc);
    remaining.splice(remaining.indexOf(pc), 1);
  }
  return sortChromatic(chord);
}
