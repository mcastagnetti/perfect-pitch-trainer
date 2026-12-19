import type { EarCleanerPlan } from '@/core/music/ear-cleaner';
import { midiToScientific, type MidiNote } from '@/core/music/pitch';
import type { Timbre } from '@/core/music/timbre';
import type { Noise, NoiseSynth } from 'tone';
import { TARGET_DURATION_MS, type AudioEngine, type FeedbackCue } from './engine';

type ToneModule = typeof import('tone');

/** Salamander Grand Piano subset (CC-BY 3.0, Alexander Holm), one sample every minor third. */
const PIANO_SAMPLES: Record<string, string> = {
  A2: 'A2.mp3',
  C3: 'C3.mp3',
  'D#3': 'Ds3.mp3',
  'F#3': 'Fs3.mp3',
  A3: 'A3.mp3',
  C4: 'C4.mp3',
  'D#4': 'Ds4.mp3',
  'F#4': 'Fs4.mp3',
  A4: 'A4.mp3',
  C5: 'C5.mp3',
  'D#5': 'Ds5.mp3',
  'F#5': 'Fs5.mp3',
  A5: 'A5.mp3',
  C6: 'C6.mp3',
};

const DEFAULT_VOLUME = 0.8;
/** A stalled sample download must not keep Start disabled: past this, the triangle stands in (spec 03). */
export const SAMPLE_LOAD_TIMEOUT_MS = 15_000;
/** Fades keep the noise from clicking in and out. */
const NOISE_FADE_S = 0.15;
/** Pink noise is much louder than a piano note at the same gain. */
const NOISE_VOLUME_DB = -22;

type SynthTimbre = Exclude<Timbre, 'piano'>;

/** Spec 03: attack 10 ms, decay 100 ms, sustain 0.7, release 400 ms. */
const SYNTH_ENVELOPE = { attack: 0.01, decay: 0.1, sustain: 0.7, release: 0.4 };
/**
 * Levels matched to the piano samples: sawtooth about 8 dB under the triangle, sine about 4 dB
 * over it (spec 03). Estimated from harmonic content; tune by ear on a device.
 */
const SYNTH_VOLUME_DB: Record<SynthTimbre, number> = {
  triangle: -10,
  sawtooth: -18,
  sine: -6,
};

/** The part of Sampler and PolySynth the engine uses. */
interface Instrument {
  triggerAttackRelease(notes: string[], duration: number, time: number, velocity?: number): unknown;
  releaseAll(): unknown;
}

interface Loaded {
  tone: ToneModule;
  instruments: Record<Timbre, Instrument>;
  cues: Record<FeedbackCue, NoiseSynth>;
  cleanerNoise: Noise;
}

export interface ToneEngineOptions {
  /** URL of the folder holding the piano mp3 files, with a trailing slash. */
  sampleBaseUrl: string;
}

/** Tone.js is loaded lazily so the first paint does not wait for it. */
export function createToneEngine({ sampleBaseUrl }: ToneEngineOptions): AudioEngine {
  let loaded: Loaded | null = null;
  let volume = DEFAULT_VOLUME;
  // A Tone source throws when started twice at the same time, which fast answers can trigger.
  const lastCueTime: Record<FeedbackCue, number> = { correct: -Infinity, wrong: -Infinity };
  let noiseStart = -Infinity;
  let noiseEnd = -Infinity;
  let usingFallback = false;
  let samplesFailed = false;
  // Cleaner notes start from timers, not ahead on the audio clock: Tone cannot cancel a scheduled attack.
  const pendingCleanerNotes = new Set<ReturnType<typeof setTimeout>>();

  const ready = (async () => {
    const tone = await import('tone');
    const piano = new tone.Sampler({
      urls: PIANO_SAMPLES,
      baseUrl: sampleBaseUrl,
      release: 1,
      onerror: () => (samplesFailed = true),
    }).toDestination();
    const synths = createSynths(tone);
    loaded = {
      tone,
      instruments: { piano, ...synths },
      cues: createCues(tone),
      cleanerNoise: new tone.Noise({
        type: 'pink',
        volume: NOISE_VOLUME_DB,
        fadeIn: NOISE_FADE_S,
        fadeOut: NOISE_FADE_S,
      }).toDestination(),
    };
    applyVolume(loaded, volume);
    if (!(await samplesLoadedInTime(tone))) samplesFailed = true;
    if (samplesFailed) {
      // A partial or late sampler would leave holes in the keyboard: the triangle plays the whole
      // piano for the rest of this run.
      loaded.instruments.piano = synths.triangle;
      usingFallback = true;
    }
  })();

  // The page going to the background ends every sound (spec 03). On return iOS may leave the
  // context suspended or interrupted.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopAll();
    else if (loaded && loaded.tone.getContext().state !== 'running') {
      loaded.tone
        .getContext()
        .resume()
        .catch(() => undefined);
    }
  });

  function stopAll(): void {
    for (const timer of pendingCleanerNotes) clearTimeout(timer);
    pendingCleanerNotes.clear();
    if (!loaded) return;
    for (const instrument of Object.values(loaded.instruments)) instrument.releaseAll();
    if (noiseEnd > loaded.tone.now()) loaded.cleanerNoise.stop();
  }

  function requireLoaded(): Loaded {
    if (!loaded) throw new Error('Audio engine is not ready');
    return loaded;
  }

  return {
    ready,

    get usingFallback() {
      return usingFallback;
    },

    unlock() {
      requestPlaybackSession();
      // Tone.start() must run in the same task as the gesture, so avoid awaiting first when possible.
      return loaded ? loaded.tone.start() : ready.then(() => requireLoaded().tone.start());
    },

    play(notes: readonly MidiNote[], timbre: Timbre, durationMs = TARGET_DURATION_MS) {
      const { tone, instruments } = requireLoaded();
      // Linear gain per note: a chord never sounds louder than a single note (spec 03).
      const velocity = 1 / Math.max(notes.length, 1);
      instruments[timbre].triggerAttackRelease(
        notes.map(midiToScientific),
        durationMs / 1000,
        tone.now(),
        velocity,
      );
      return new Promise((resolve) => setTimeout(resolve, durationMs));
    },

    playEarCleaner(plan: EarCleanerPlan) {
      const { tone, instruments, cleanerNoise } = requireLoaded();
      if (plan.mode === 'notes') {
        for (const note of plan.notes) {
          const trigger = () =>
            instruments[note.timbre].triggerAttackRelease(
              [midiToScientific(note.midi)],
              note.durationMs / 1000,
              tone.now(),
            );
          if (note.startMs <= 0) {
            trigger();
            continue;
          }
          const timer = setTimeout(() => {
            pendingCleanerNotes.delete(timer);
            trigger();
          }, note.startMs);
          pendingCleanerNotes.add(timer);
        }
      } else if (plan.mode === 'noise') {
        // Tone throws when a source starts twice at the same time. The fade-out begins at the stop time.
        noiseStart = Math.max(tone.now(), noiseStart + 0.01);
        noiseEnd = noiseStart + plan.soundMs / 1000;
        cleanerNoise.start(noiseStart).stop(noiseEnd - NOISE_FADE_S);
      }
      return new Promise<void>((resolve) => setTimeout(resolve, plan.soundMs + plan.silenceMs));
    },

    playCue(cue: FeedbackCue) {
      const { tone, cues } = requireLoaded();
      const time = Math.max(tone.now(), lastCueTime[cue] + 0.01);
      lastCueTime[cue] = time;
      cues[cue].triggerAttackRelease(cue === 'correct' ? 0.03 : 0.15, time);
    },

    setVolume(next: number) {
      volume = next;
      if (loaded) applyVolume(loaded, volume);
    },

    stopAll,
  };
}

/** False when loading fails or takes longer than `SAMPLE_LOAD_TIMEOUT_MS`. */
async function samplesLoadedInTime(tone: ToneModule): Promise<boolean> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<false>((resolve) => {
    timer = setTimeout(() => resolve(false), SAMPLE_LOAD_TIMEOUT_MS);
  });
  const loading = tone.loaded().then(
    () => true,
    () => false,
  );
  try {
    return await Promise.race([loading, timeout]);
  } finally {
    clearTimeout(timer);
  }
}

function applyVolume({ tone }: Loaded, volume: number): void {
  tone.getDestination().volume.value = volume <= 0 ? -Infinity : tone.gainToDb(volume);
}

function createSynths(tone: ToneModule): Record<SynthTimbre, Instrument> {
  const synth = (type: SynthTimbre) =>
    new tone.PolySynth(tone.Synth, {
      oscillator: { type },
      envelope: SYNTH_ENVELOPE,
      volume: SYNTH_VOLUME_DB[type],
    }).toDestination();
  return { triangle: synth('triangle'), sawtooth: synth('sawtooth'), sine: synth('sine') };
}

/** Filtered noise bursts: a soft high click for correct, a soft low thud for wrong. */
function createCues(tone: ToneModule): Record<FeedbackCue, NoiseSynth> {
  const click = new tone.NoiseSynth({
    noise: { type: 'white' },
    envelope: { attack: 0.001, decay: 0.03, sustain: 0, release: 0.01 },
    volume: -20,
  }).connect(new tone.Filter(3000, 'highpass').toDestination());
  const thud = new tone.NoiseSynth({
    noise: { type: 'brown' },
    envelope: { attack: 0.005, decay: 0.15, sustain: 0, release: 0.05 },
    volume: -6,
  }).connect(new tone.Filter(250, 'lowpass').toDestination());
  return { correct: click, wrong: thud };
}

/** iOS: without the playback session type, the ringer switch mutes Web Audio. */
function requestPlaybackSession(): void {
  const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
  if (session) session.type = 'playback';
}
