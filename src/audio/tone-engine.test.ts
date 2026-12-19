import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createToneEngine } from './tone-engine';

const tone = vi.hoisted(() => {
  const destination = { volume: { value: 0 } };
  const context = { state: 'running', resume: vi.fn(() => Promise.resolve()) };
  const samplers: {
    options: Record<string, unknown>;
    triggerAttackRelease: ReturnType<typeof vi.fn>;
    releaseAll: ReturnType<typeof vi.fn>;
  }[] = [];
  const noiseSynths: {
    options: Record<string, unknown>;
    triggerAttackRelease: ReturnType<typeof vi.fn>;
  }[] = [];
  const polySynths: {
    voice: unknown;
    options: Record<string, unknown>;
    triggerAttackRelease: ReturnType<typeof vi.fn>;
    releaseAll: ReturnType<typeof vi.fn>;
  }[] = [];
  const noises: {
    options: Record<string, unknown>;
    start: ReturnType<typeof vi.fn>;
    stop: ReturnType<typeof vi.fn>;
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
    context,
    samplers,
    noiseSynths,
    polySynths,
    noises,
    module: {
      start: vi.fn(() => Promise.resolve()),
      loaded: vi.fn(() => Promise.resolve()),
      now: () => 10,
      gainToDb: (gain: number) => 20 * Math.log10(gain),
      getDestination: () => destination,
      getContext: () => context,
      Sampler: vi.fn(function (options: Record<string, unknown>) {
        const sampler = chainable({ options, triggerAttackRelease: vi.fn(), releaseAll: vi.fn() });
        samplers.push(sampler);
        return sampler;
      }),
      Synth: vi.fn(),
      PolySynth: vi.fn(function (voice: unknown, options: Record<string, unknown>) {
        const synth = chainable({
          voice,
          options,
          triggerAttackRelease: vi.fn(),
          releaseAll: vi.fn(),
        });
        polySynths.push(synth);
        return synth;
      }),
      NoiseSynth: vi.fn(function (options: Record<string, unknown>) {
        const synth = chainable({ options, triggerAttackRelease: vi.fn() });
        noiseSynths.push(synth);
        return synth;
      }),
      Noise: vi.fn(function (options: Record<string, unknown>) {
        const noise = chainable({
          options,
          start: vi.fn().mockReturnThis(),
          stop: vi.fn().mockReturnThis(),
        });
        noises.push(noise);
        return noise;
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
    tone.noises.length = 0;
    tone.polySynths.length = 0;
    tone.context.state = 'running';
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

  describe('sample loading failure', () => {
    it('is not a fallback when the samples load', async () => {
      const engine = createToneEngine({ sampleBaseUrl: '/' });
      await engine.ready;
      expect(engine.usingFallback).toBe(false);
    });

    it('still becomes ready and plays "piano" on the triangle synth', async () => {
      tone.module.loaded.mockRejectedValueOnce(new Error('could not load url: A2.mp3'));
      const engine = createToneEngine({ sampleBaseUrl: '/' });
      await engine.ready;
      expect(engine.usingFallback).toBe(true);
      void engine.play([60], 'piano', 1200);
      const triangle = tone.polySynths.find(
        (s) => (s.options.oscillator as { type: string }).type === 'triangle',
      )!;
      expect(triangle.triggerAttackRelease).toHaveBeenCalledWith(['C4'], 1.2, 10, 1);
      expect(tone.samplers[0]?.triggerAttackRelease).not.toHaveBeenCalled();
    });

    it('falls back to the triangle when the samples are still loading after 15 s', async () => {
      vi.useFakeTimers();
      let finishLoading = () => {};
      tone.module.loaded.mockReturnValueOnce(new Promise<void>((r) => (finishLoading = r)));
      const engine = createToneEngine({ sampleBaseUrl: '/' });
      let ready = false;
      void engine.ready.then(() => (ready = true));
      // Tone is imported lazily: let the import settle without moving the fake clock.
      while (tone.module.loaded.mock.calls.length === 0) await vi.advanceTimersByTimeAsync(0);
      await vi.advanceTimersByTimeAsync(14_999);
      expect(ready).toBe(false);
      await vi.advanceTimersByTimeAsync(1);
      expect(ready).toBe(true);
      expect(engine.usingFallback).toBe(true);

      // Samples arriving late do not switch back during this run.
      finishLoading();
      await vi.advanceTimersByTimeAsync(0);
      void engine.play([60], 'piano', 1200);
      expect(engine.usingFallback).toBe(true);
      expect(tone.samplers[0]?.triggerAttackRelease).not.toHaveBeenCalled();
    });

    it('also uses the triangle for piano notes of the ear cleaner', async () => {
      tone.module.loaded.mockRejectedValueOnce(new Error('offline'));
      const engine = createToneEngine({ sampleBaseUrl: '/' });
      await engine.ready;
      void engine.playEarCleaner({
        mode: 'notes',
        notes: [{ midi: 60, timbre: 'piano', startMs: 0, durationMs: 150 }],
        soundMs: 150,
        silenceMs: 400,
      });
      const triangle = tone.polySynths.find(
        (s) => (s.options.oscillator as { type: string }).type === 'triangle',
      )!;
      expect(triangle.triggerAttackRelease).toHaveBeenCalledOnce();
    });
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
    expect(tone.samplers[0]?.triggerAttackRelease).toHaveBeenCalledWith(
      ['C4', 'D#4'],
      1.2,
      10,
      expect.any(Number),
    );
    await vi.advanceTimersByTimeAsync(1199);
    expect(done).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    await playing;
    expect(done).toBe(true);
  });

  it('divides each note gain so a chord is not louder than a single note', async () => {
    const engine = createToneEngine({ sampleBaseUrl: '/' });
    await engine.ready;
    void engine.play([60], 'piano');
    void engine.play([60, 64], 'piano');
    void engine.play([60, 64, 67], 'piano');
    const velocities = tone.samplers[0]!.triggerAttackRelease.mock.calls.map((call) => call[3]);
    expect(velocities).toEqual([1, 1 / 2, 1 / 3]);
  });

  describe('synth timbres', () => {
    function synthFor(oscillator: string) {
      const synth = tone.polySynths.find(
        (s) => (s.options.oscillator as { type: string }).type === oscillator,
      );
      if (!synth) throw new Error(`no ${oscillator} synth`);
      return synth;
    }

    it.each(['triangle', 'sawtooth', 'sine'] as const)(
      'plays %s on a synth with the spec envelope',
      async (timbre) => {
        const engine = createToneEngine({ sampleBaseUrl: '/' });
        await engine.ready;
        void engine.play([60, 64], timbre, 1200);
        const synth = synthFor(timbre);
        expect(synth.voice).toBe(tone.module.Synth);
        expect(synth.options.envelope).toEqual({
          attack: 0.01,
          decay: 0.1,
          sustain: 0.7,
          release: 0.4,
        });
        expect(synth.triggerAttackRelease).toHaveBeenCalledWith(['C4', 'E4'], 1.2, 10, 1 / 2);
        expect(tone.samplers[0]?.triggerAttackRelease).not.toHaveBeenCalled();
      },
    );

    it('attenuates the sawtooth and boosts the sine around the triangle level', async () => {
      const engine = createToneEngine({ sampleBaseUrl: '/' });
      await engine.ready;
      const level = (timbre: string) => synthFor(timbre).options.volume as number;
      expect(level('sawtooth') - level('triangle')).toBeCloseTo(-8);
      expect(level('sine') - level('triangle')).toBeCloseTo(4);
    });

    it('plays ear cleaner notes on their own timbre', async () => {
      vi.useFakeTimers();
      const engine = createToneEngine({ sampleBaseUrl: '/' });
      await engine.ready;
      void engine.playEarCleaner({
        mode: 'notes',
        notes: [
          { midi: 60, timbre: 'sine', startMs: 0, durationMs: 150 },
          { midi: 62, timbre: 'piano', startMs: 190, durationMs: 150 },
        ],
        soundMs: 340,
        silenceMs: 400,
      });
      expect(synthFor('sine').triggerAttackRelease).toHaveBeenCalledWith(['C4'], 0.15, 10);
      await vi.advanceTimersByTimeAsync(190);
      expect(tone.samplers[0]?.triggerAttackRelease).toHaveBeenCalledOnce();
    });

    it('releases the synths on stopAll', async () => {
      const engine = createToneEngine({ sampleBaseUrl: '/' });
      await engine.ready;
      engine.stopAll();
      for (const synth of tone.polySynths) expect(synth.releaseAll).toHaveBeenCalled();
    });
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

  describe('page visibility', () => {
    function setHidden(hidden: boolean) {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => hidden });
      document.dispatchEvent(new Event('visibilitychange'));
    }
    afterEach(() => setHidden(false));

    it('stops every sound when the page is hidden', async () => {
      const engine = createToneEngine({ sampleBaseUrl: '/' });
      await engine.ready;
      void engine.playEarCleaner({ mode: 'noise', notes: [], soundMs: 1500, silenceMs: 400 });
      setHidden(true);
      expect(tone.samplers[0]?.releaseAll).toHaveBeenCalled();
      expect(tone.noises[0]!.stop).toHaveBeenLastCalledWith();
    });

    it('does not stop anything when the page becomes visible again', async () => {
      const engine = createToneEngine({ sampleBaseUrl: '/' });
      await engine.ready;
      setHidden(false);
      expect(tone.samplers[0]?.releaseAll).not.toHaveBeenCalled();
    });

    it('resumes an audio context the system suspended while hidden', async () => {
      const engine = createToneEngine({ sampleBaseUrl: '/' });
      await engine.ready;
      tone.context.state = 'interrupted';
      setHidden(false);
      expect(tone.context.resume).toHaveBeenCalled();
      tone.context.state = 'running';
    });
  });

  describe('ear cleaner', () => {
    afterEach(() => vi.useRealTimers());

    it('plays each note at its start time and resolves after the silence', async () => {
      vi.useFakeTimers();
      const engine = createToneEngine({ sampleBaseUrl: '/' });
      await engine.ready;
      let done = false;
      const playing = engine
        .playEarCleaner({
          mode: 'notes',
          notes: [
            { midi: 36, timbre: 'piano', startMs: 0, durationMs: 150 },
            { midi: 96, timbre: 'piano', startMs: 190, durationMs: 150 },
          ],
          soundMs: 340,
          silenceMs: 400,
        })
        .then(() => (done = true));
      const calls = tone.samplers[0]!.triggerAttackRelease.mock.calls;
      expect(calls).toEqual([[['C2'], 0.15, 10]]);
      await vi.advanceTimersByTimeAsync(189);
      expect(calls).toHaveLength(1);
      await vi.advanceTimersByTimeAsync(1);
      expect(calls[1]).toEqual([['C7'], 0.15, 10]);
      await vi.advanceTimersByTimeAsync(549);
      expect(done).toBe(false);
      await vi.advanceTimersByTimeAsync(1);
      await playing;
      expect(done).toBe(true);
    });

    it('plays pink noise with short fades for its duration, then waits out the silence', async () => {
      vi.useFakeTimers();
      const engine = createToneEngine({ sampleBaseUrl: '/' });
      await engine.ready;
      let done = false;
      const playing = engine
        .playEarCleaner({ mode: 'noise', notes: [], soundMs: 1500, silenceMs: 400 })
        .then(() => (done = true));
      const noise = tone.noises[0]!;
      expect(noise.options.type).toBe('pink');
      expect(noise.options.fadeIn).toBeGreaterThan(0);
      expect(noise.options.fadeOut).toBeGreaterThan(0);
      expect(noise.start).toHaveBeenCalledWith(10);
      // The fade-out starts at the stop time, so the whole sound fits 1.5 s.
      const stopAt = noise.stop.mock.calls[0]![0] as number;
      expect(stopAt + (noise.options.fadeOut as number)).toBeCloseTo(11.5);
      await vi.advanceTimersByTimeAsync(1899);
      expect(done).toBe(false);
      await vi.advanceTimersByTimeAsync(1);
      await playing;
      expect(done).toBe(true);
    });

    it('off mode is only silence', async () => {
      vi.useFakeTimers();
      const engine = createToneEngine({ sampleBaseUrl: '/' });
      await engine.ready;
      let done = false;
      const playing = engine
        .playEarCleaner({ mode: 'off', notes: [], soundMs: 0, silenceMs: 1000 })
        .then(() => (done = true));
      expect(tone.noises[0]!.start).not.toHaveBeenCalled();
      expect(tone.samplers[0]!.triggerAttackRelease).not.toHaveBeenCalled();
      await vi.advanceTimersByTimeAsync(1000);
      await playing;
      expect(done).toBe(true);
    });

    it('stopAll cancels the notes that have not started yet', async () => {
      vi.useFakeTimers();
      const engine = createToneEngine({ sampleBaseUrl: '/' });
      await engine.ready;
      void engine.playEarCleaner({
        mode: 'notes',
        notes: [
          { midi: 60, timbre: 'piano', startMs: 0, durationMs: 150 },
          { midi: 62, timbre: 'piano', startMs: 190, durationMs: 150 },
          { midi: 64, timbre: 'piano', startMs: 380, durationMs: 150 },
        ],
        soundMs: 530,
        silenceMs: 400,
      });
      await vi.advanceTimersByTimeAsync(200);
      engine.stopAll();
      await vi.advanceTimersByTimeAsync(2000);
      const played = tone.samplers[0]!.triggerAttackRelease.mock.calls.map((call) => call[0]);
      expect(played).toEqual([['C4'], ['D4']]);
    });

    it('stopAll cuts the noise', async () => {
      const engine = createToneEngine({ sampleBaseUrl: '/' });
      await engine.ready;
      void engine.playEarCleaner({ mode: 'noise', notes: [], soundMs: 1500, silenceMs: 400 });
      engine.stopAll();
      expect(tone.noises[0]!.stop).toHaveBeenLastCalledWith();
    });
  });
});
