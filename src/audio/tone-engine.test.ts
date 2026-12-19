import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createToneEngine } from './tone-engine';

const tone = vi.hoisted(() => {
  const destination = { volume: { value: 0 } };
  const samplers: {
    options: Record<string, unknown>;
    triggerAttackRelease: ReturnType<typeof vi.fn>;
    releaseAll: ReturnType<typeof vi.fn>;
  }[] = [];
  const noiseSynths: {
    options: Record<string, unknown>;
    triggerAttackRelease: ReturnType<typeof vi.fn>;
  }[] = [];
  function chainable<T extends object>(obj: T) {
    return Object.assign(obj, {
      toDestination() {
        return this;
      },
      connect() {
        return this;
      },
    });
  }
  return {
    destination,
    samplers,
    noiseSynths,
    module: {
      start: vi.fn(() => Promise.resolve()),
      loaded: vi.fn(() => Promise.resolve()),
      now: () => 10,
      gainToDb: (gain: number) => 20 * Math.log10(gain),
      getDestination: () => destination,
      Sampler: vi.fn(function (options: Record<string, unknown>) {
        const sampler = chainable({ options, triggerAttackRelease: vi.fn(), releaseAll: vi.fn() });
        samplers.push(sampler);
        return sampler;
      }),
      NoiseSynth: vi.fn(function (options: Record<string, unknown>) {
        const synth = chainable({ options, triggerAttackRelease: vi.fn() });
        noiseSynths.push(synth);
        return synth;
      }),
      Filter: vi.fn(function () {
        return chainable({});
      }),
    },
  };
});

vi.mock('tone', () => tone.module);

describe('ToneEngine', () => {
  beforeEach(() => {
    tone.samplers.length = 0;
    tone.noiseSynths.length = 0;
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('loads the self-hosted Salamander subset, A2 to C6 every minor third', async () => {
    const engine = createToneEngine({ sampleBaseUrl: '/base/samples/piano/' });
    await engine.ready;
    const options = tone.samplers[0]?.options;
    expect(options?.baseUrl).toBe('/base/samples/piano/');
    expect(Object.keys(options?.urls as object)).toEqual([
      'A2',
      'C3',
      'D#3',
      'F#3',
      'A3',
      'C4',
      'D#4',
      'F#4',
      'A4',
      'C5',
      'D#5',
      'F#5',
      'A5',
      'C6',
    ]);
    expect((options?.urls as Record<string, string>)['D#3']).toBe('Ds3.mp3');
    expect(tone.module.loaded).toHaveBeenCalled();
  });

  it('starts the audio context on unlock', async () => {
    const engine = createToneEngine({ sampleBaseUrl: '/' });
    await engine.ready;
    await engine.unlock();
    expect(tone.module.start).toHaveBeenCalledOnce();
  });

  it('plays MIDI notes as note names on the piano and resolves after the duration', async () => {
    vi.useFakeTimers();
    const engine = createToneEngine({ sampleBaseUrl: '/' });
    await engine.ready;
    let done = false;
    const playing = engine.play([60, 63], 'piano', 1200).then(() => (done = true));
    expect(tone.samplers[0]?.triggerAttackRelease).toHaveBeenCalledWith(['C4', 'D#4'], 1.2, 10);
    await vi.advanceTimersByTimeAsync(1199);
    expect(done).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    await playing;
    expect(done).toBe(true);
  });

  it('plays cues on unpitched noise', async () => {
    const engine = createToneEngine({ sampleBaseUrl: '/' });
    await engine.ready;
    engine.playCue('correct');
    engine.playCue('wrong');
    expect(tone.noiseSynths).toHaveLength(2);
    tone.noiseSynths.forEach((synth) => expect(synth.triggerAttackRelease).toHaveBeenCalledOnce());
  });

  it('schedules back-to-back cues at strictly increasing times, as Tone requires', async () => {
    const engine = createToneEngine({ sampleBaseUrl: '/' });
    await engine.ready;
    engine.playCue('correct');
    engine.playCue('correct');
    const [first, second] = tone.noiseSynths[0]!.triggerAttackRelease.mock.calls.map(
      (call) => call[1] as number,
    );
    expect(second).toBeGreaterThan(first!);
  });

  it('sets the master volume in dB and mutes at 0, even before samples load', async () => {
    const engine = createToneEngine({ sampleBaseUrl: '/' });
    engine.setVolume(0.5);
    await engine.ready;
    expect(tone.destination.volume.value).toBeCloseTo(-6.02, 1);
    engine.setVolume(0);
    expect(tone.destination.volume.value).toBe(-Infinity);
  });

  it('releases every note on stopAll', async () => {
    const engine = createToneEngine({ sampleBaseUrl: '/' });
    await engine.ready;
    engine.stopAll();
    expect(tone.samplers[0]?.releaseAll).toHaveBeenCalled();
  });
});
