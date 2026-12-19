import { describe, expect, it } from 'vitest';
import { createRng } from '../random';
import { earCleanerDurationMs, planEarCleaner } from './ear-cleaner';
import { pitchClassOf } from './pitch';

describe('planEarCleaner, random notes mode', () => {
  const plan = planEarCleaner('notes', ['piano'], createRng(1));

  it('schedules 8 notes of 150 ms that fill about 1.5 s, then 400 ms of silence', () => {
    expect(plan.mode).toBe('notes');
    expect(plan.notes).toHaveLength(8);
    expect(plan.notes.every((n) => n.durationMs === 150)).toBe(true);
    expect(plan.notes[0]?.startMs).toBe(0);
    const starts = plan.notes.map((n) => n.startMs);
    expect(starts).toEqual([...starts].sort((a, b) => a - b));
    expect(new Set(starts).size).toBe(8);
    expect(plan.soundMs).toBeGreaterThanOrEqual(1400);
    expect(plan.soundMs).toBeLessThanOrEqual(1600);
    expect(plan.silenceMs).toBe(400);
    expect(earCleanerDurationMs(plan)).toBe(plan.soundMs + 400);
  });

  it('never ends a note after the sound is over', () => {
    for (const n of plan.notes) expect(n.startMs + n.durationMs).toBeLessThanOrEqual(plan.soundMs);
  });

  it('draws any pitch class and any octave between C2 and C7', () => {
    const rng = createRng(7);
    const pitchClasses = new Set<number>();
    const midis = new Set<number>();
    for (let i = 0; i < 300; i++) {
      for (const n of planEarCleaner('notes', ['piano'], rng).notes) {
        pitchClasses.add(pitchClassOf(n.midi));
        midis.add(n.midi);
      }
    }
    expect(pitchClasses.size).toBe(12);
    expect(Math.min(...midis)).toBe(36);
    expect(Math.max(...midis)).toBe(96);
  });

  it('is deterministic for a given RNG seed', () => {
    expect(planEarCleaner('notes', ['piano'], createRng(5))).toEqual(
      planEarCleaner('notes', ['piano'], createRng(5)),
    );
  });

  it('gives each note a random timbre among the ones offered', () => {
    const rng = createRng(3);
    const seen = new Set<string>();
    for (let i = 0; i < 50; i++) {
      for (const n of planEarCleaner('notes', ['piano', 'sine'], rng).notes) seen.add(n.timbre);
    }
    expect([...seen].sort()).toEqual(['piano', 'sine']);
  });

  it('rejects an empty timbre list', () => {
    expect(() => planEarCleaner('notes', [], createRng(1))).toThrow();
  });
});

describe('planEarCleaner, other modes', () => {
  it('noise: 1.5 s of pink noise, then 400 ms of silence, no notes', () => {
    const plan = planEarCleaner('noise', ['piano'], createRng(1));
    expect(plan).toEqual({ mode: 'noise', notes: [], soundMs: 1500, silenceMs: 400 });
    expect(earCleanerDurationMs(plan)).toBe(1900);
  });

  it('off: 1 s of silence', () => {
    const plan = planEarCleaner('off', ['piano'], createRng(1));
    expect(plan).toEqual({ mode: 'off', notes: [], soundMs: 0, silenceMs: 1000 });
    expect(earCleanerDurationMs(plan)).toBe(1000);
  });
});
