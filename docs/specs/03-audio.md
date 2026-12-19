# 03. Audio

Built on **Tone.js**, wrapped in an `AudioEngine` interface (`src/audio`) so the rest of the app never imports Tone.js directly and tests can use a fake engine.

## Tuning

Equal temperament, A4 = 440 Hz. Note range used by targets: C3..B5 (MIDI 48..83). The ear cleaner may use C2..C7.

## Timbres

| Timbre | Source | Unlocked when |
| --- | --- | --- |
| Piano | Salamander Grand Piano samples (`Tone.Sampler`) | From the start |
| Triangle | `Tone.Synth`, triangle oscillator | 6 single-voice notes mastered |
| Sawtooth | `Tone.Synth`, sawtooth oscillator | 9 single-voice notes mastered |
| Sine | `Tone.Synth`, sine oscillator | 12 single-voice notes mastered |

Sine is last because it has no harmonics and is the hardest timbre for absolute pitch.

When a timbre is unlocked, the user gets a notification on the summary screen and a badge ([04-gamification.md](04-gamification.md)).

Unlocks happen when the user accepts the level-up that brings the count to the threshold, so the notification appears on that session's summary, once the level-up dialog closes. Unlocks are stored in `GamificationState.unlockedTimbres` and never taken back. On app open the stored list catches up with the progress without a notification (data saved before unlocks existed, or an imported backup).

### Timbre mode (setting)

- **Progressive mix** (default): each question uses a timbre drawn at random from the unlocked ones, piano with weight 2, others with weight 1.
- **Forced**: the user picks one unlocked timbre; every question uses it. A forced timbre that is not unlocked (after an import) falls back to the progressive mix.

Settings show one choice: "Mix", then each unlocked timbre (piano first).

A new note's introduction (spec 01) always plays on the piano. The timbre used is stored in each `AnswerRecord`, so stats can be split per timbre later.

### Sound shaping

- Target duration about 1.2 s with a natural release (piano) or an ADSR envelope (synths: attack 10 ms, decay 100 ms, sustain 0.7, release 400 ms).
- Synth levels are normalized so all timbres sound equally loud (sawtooth is attenuated about 8 dB, sine boosted about 4 dB; tune by ear).
- Chords: all notes start together, each note's gain divided so the chord is not louder than a single note.
- A master volume setting (0..100 %), default 80 %.

## Samples

- Source: Salamander Grand Piano by Alexander Holm, **CC-BY 3.0**. Attribution in the README and the About screen.
- Self-hosted in `public/samples/piano/` (not loaded from a CDN) so the PWA can precache them.
- Subset: one sample every minor third from A2 to C6 (`A2, C3, D#3, F#3, A3, C4, ... A5, C6`), `Tone.Sampler` pitch-shifts the notes in between. About 13 files.
- Format: `.mp3` (best support on iOS Safari), mono, 128 kbps, trimmed to 2 s. Target total size under 1 MB.

## Ear cleaner sounds

Played with the current question's timbre pool (random timbre per cleaner note, uniform: the unlocked timbres in progressive mode, the forced timbre alone in forced mode), or pink noise (`Tone.Noise`) in noise mode. See [02-exercise-flow.md](02-exercise-flow.md).

The sequence is drawn in `src/core` (`planEarCleaner`, with the injected RNG) and handed to the engine as an `EarCleanerPlan`, so the engine stays free of randomness:

- Notes mode: 8 notes of 150 ms, one every 190 ms (40 ms gap, about 1.5 s of sound), then 400 ms of silence. Each note draws a pitch class, then an octave that keeps it within C2..C7 (MIDI 36..96).
- Noise mode: 1.5 s of pink noise (about -22 dB, 150 ms fades in and out), then 400 ms of silence.
- Off mode: 1 s of silence.
- `playEarCleaner` resolves after the sound and the silence. `stopAll()` cuts it, including the notes not started yet: each note is triggered when it starts, never scheduled ahead on the audio clock, so quitting or backgrounding mid-cleaner leaves no stray note.

## Feedback sounds

The correct and wrong cues use short non-pitched sounds (soft click, soft thud) so they do not act as a pitch reference. Can be disabled in settings.

## Mobile constraints

- Audio context starts on the first user gesture (onboarding button or Start). `AudioEngine.unlock()` is called from that handler.
- Samples are loaded on app start in the background; `AudioEngine.ready` resolves when loaded.
- The engine stops all sounds when the page is hidden (`visibilitychange`), and resumes a suspended audio context when the page is visible again.
- If the piano samples fail to load, or are still loading after 15 s (`SAMPLE_LOAD_TIMEOUT_MS`), `ready` still resolves: the "piano" timbre is played by the triangle synth and `usingFallback` is true. Samples that arrive after the timeout are ignored until the next app start.

## `AudioEngine` interface (indicative)

```ts
interface AudioEngine {
  unlock(): Promise<void>
  ready: Promise<void>
  usingFallback: boolean // after ready: piano samples failed, triangle synth stands in
  play(notes: MidiNote[], timbre: Timbre, durationMs?: number): Promise<void> // resolves when done
  playEarCleaner(plan: EarCleanerPlan): Promise<void> // resolves after the sound and the silence
  playCue(cue: 'correct' | 'wrong'): void
  setVolume(volume: number): void
  stopAll(): void
}
```
