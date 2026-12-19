# 01. Learning model

This module is pure TypeScript (`src/core/learning`). It has no dependency on Vue, Tone.js or storage, and is the most heavily tested part of the app.

## Pitch classes

Pitch classes are integers `0..11`, `0 = C`. Display names come from the notation setting ([05-ui-ux.md](05-ui-ux.md)); the core never handles names.

## Stage

```ts
type Voices = 1 | 2 | 3
interface Stage {
  voices: Voices
  poolSize: number // 2..12 for voices = 1, 4..12 for voices = 2 and 3
}
```

The pool is always the first `poolSize` pitch classes of the user's **note order**.

Stage sequence:

1. `voices = 1`, pool size 2, 3, ..., 12
2. `voices = 2`, pool size 4, 5, ..., 12
3. `voices = 3`, pool size 4, 5, ..., 12
4. Final stage `(3, 12)` has no next stage. The user keeps training on it.

A stage is never lost (see Regression).

## Note order

Default order, chosen so each new note is far from the notes already learned at the start:

| Rank | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Pitch class | C | F♯ | A | D♯ | E | A♯ | G | C♯ | B | F | D | G♯ |

The user may pick a different **starting pair** (any 2 distinct pitch classes) during onboarding or in settings while still at stage `(1, 2)`. The order is then: the starting pair, followed by the default order with those 2 notes removed.

## Answers and windows

Every answered question produces an `AnswerRecord` ([06-data-and-storage.md](06-data-and-storage.md)). The learning rules only consider answers recorded **at the current stage**, unless stated otherwise.

Per-note statistics: for a pitch class `p`, an "occurrence" is a question whose target contains `p`. It is correct when the user's answer contains `p`. In single-voice stages this is the question result; in polyphony a question can be wrong overall while some of its notes are right.

## Level-up criterion

The user **qualifies** for the next stage when all of these hold at the current stage:

1. At least 30 answered questions.
2. Accuracy over the last 30 questions is at least 90 %.
3. Every pitch class of the pool has at least 5 occurrences, and accuracy over its last 5 occurrences is at least 80 %.

Rule 3 replaces "5 answers per note inside the 30-answer window", which is impossible once the pool exceeds 6 notes.

Qualification is checked after each answer but only **acted upon at the end of a session**: the summary screen proposes the level-up. The user can:

- **Accept**: the stage advances, the new note is introduced (see Introducing a note).
- **Decline** ("keep practicing"): the stage does not change and `pendingLevelUp` is set. The proposal comes back at the end of the next session where the user still qualifies. `pendingLevelUp` is cleared on accept, or at the end of a session where the user no longer qualifies.

The final stage `(3, 12)` never qualifies. Moving from `(1, 12)` to `(2, 4)` or from `(2, 12)` to `(3, 4)` adds no note: the proposal offers the next voice count instead.

## Introducing a note

When the pool grows, the first session at the new stage starts with a short **introduction**: the new note is played 3 times, once in each octave of C3..B5 in random order, with its name shown, and the user's anchor for it (if any) is displayed. This introduction is not scored. The user then starts the questions with a button (or `Enter`). The introduction is due as long as no question was answered at the stage, so leaving during it brings it back next time. Changing the voice count adds no note, so there is no introduction.

## Target selection

For each question, the target is drawn from the pool with weights:

```
weight(p) = 1
          + 3 * errorRate(p)        // over the last 10 occurrences at this stage, 0 if fewer than 3
          + 1 if p is the newest note of the pool
          + 1 if p is fragile
```

Single voice:

- If the pool has 4 notes or more, the previous target is excluded (no immediate repeat).
- With 2 or 3 notes, excluding repeats would make the sequence predictable (with 2 notes it would simply alternate). Repeats are allowed, but the same target is never played more than 3 times in a row.

Polyphony (2 or 3 voices):

- Draw `voices` distinct pitch classes without replacement using the weights.
- Reject and redraw (up to 10 times) if the chord is identical to the previous one. After 10 redraws the last draw is kept.

## Octaves

- Single voice: each target is played in a random octave so that the MIDI note is within C3..B5 (MIDI 48..83).
- Polyphony: notes are voiced as a close chord. Pick a random inversion (which chord note is at the bottom, uniformly) and a random root octave for that bottom note, then place each next note, in chromatic order wrapping around, in the lowest octave above the previous note, keeping the whole chord within C3..B5 (shift down an octave if needed). This sounds like a real chord, never a cluster spanning several octaves, and the bottom note gives no hint about which pitch classes were drawn.

## Mastered notes

A pitch class is **mastered at voices v** when the user has passed (accepted the level-up from) a stage with `voices = v` whose pool contained it. Used by the progress wheel and badges ([04-gamification.md](04-gamification.md)).

Timbre unlocks ([03-audio.md](03-audio.md)) use the number of single-voice notes mastered: 6, 9 and 12.

## Regression

A pool note is **fragile** when, over its last 10 occurrences across all stages with the current voice count, it has at least 5 occurrences and accuracy below 70 %.

Effects:

- Its selection weight increases (see above).
- It is flagged on the progress wheel and in the session summary.
- The user never loses a stage and no note is removed from the pool.

A note stops being fragile as soon as the condition no longer holds.

## Scoring in polyphony

- A question is correct only if the selected set equals the target set (all or nothing). This result feeds the level-up criterion.
- Per-note results (see Answers and windows) feed per-note statistics, weights and fragility.
- The UI shows which notes were right, wrong and missed ([02-exercise-flow.md](02-exercise-flow.md)).

## Public API (indicative)

```ts
nextStage(stage: Stage): Stage | null
pool(order: PitchClass[], stage: Stage): PitchClass[]
qualifies(stage: Stage, order: PitchClass[], history: AnswerRecord[]): boolean
addedNote(stage: Stage, order: PitchClass[]): PitchClass | null
introducedNote(stage: Stage, order: PitchClass[], history: AnswerRecord[]): PitchClass | null
fragileNotes(stage: Stage, history: AnswerRecord[]): PitchClass[]
noteWeights(stage: Stage, order: PitchClass[], history: AnswerRecord[]): Map<PitchClass, number>
pickTarget(stage: Stage, order: PitchClass[], history: AnswerRecord[], rng: Rng): PitchClass[]
voiceTarget(target: PitchClass[], rng: Rng): MidiNote[]
```

`rng` is injected so tests are deterministic.
