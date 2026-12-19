import { midiToScientific, type MidiNote } from '@/core/music/pitch';
import type { Timbre } from '@/core/music/timbre';
import type { NoiseSynth, Sampler } from 'tone';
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

interface Loaded {
  tone: ToneModule;
  piano: Sampler;
  cues: Record<FeedbackCue, NoiseSynth>;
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

  const ready = (async () => {
    const tone = await import('tone');
    const piano = new tone.Sampler({
      urls: PIANO_SAMPLES,
      baseUrl: sampleBaseUrl,
      release: 1,
    }).toDestination();
    loaded = { tone, piano, cues: createCues(tone) };
    applyVolume(loaded, volume);
    await tone.loaded();
  })();

  function requireLoaded(): Loaded {
    if (!loaded) throw new Error('Audio engine is not ready');
    return loaded;
  }

  return {
    ready,

    unlock() {
      requestPlaybackSession();
      // Tone.start() must run in the same task as the gesture, so avoid awaiting first when possible.
      return loaded ? loaded.tone.start() : ready.then(() => requireLoaded().tone.start());
    },

    play(notes: readonly MidiNote[], timbre: Timbre, durationMs = TARGET_DURATION_MS) {
      const { tone, piano } = requireLoaded();
      if (timbre !== 'piano') throw new Error(`Timbre ${timbre} is not supported yet`);
      piano.triggerAttackRelease(notes.map(midiToScientific), durationMs / 1000, tone.now());
      return new Promise((resolve) => setTimeout(resolve, durationMs));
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

    stopAll() {
      loaded?.piano.releaseAll();
    },
  };
}

function applyVolume({ tone }: Loaded, volume: number): void {
  tone.getDestination().volume.value = volume <= 0 ? -Infinity : tone.gainToDb(volume);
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
