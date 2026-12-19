import { describe, expect, it } from 'vitest';
import { makeAnswer } from '../learning/fixtures';
import { DEFAULT_NOTE_ORDER, type Stage } from '../learning/stage';
import {
  anchorCount,
  BADGES,
  consecutiveGoalDays,
  deservedBadges,
  newBadges,
  recoveredNotes,
  type BadgeContext,
  type BadgeId,
} from './badges';

function context(overrides: Partial<BadgeContext> = {}): BadgeContext {
  return {
    stage: { voices: 1, poolSize: 2 },
    noteOrder: DEFAULT_NOTE_ORDER,
    history: [],
    completedSessions: 0,
    session: null,
    streak: 0,
    goalStreak: 0,
    unlockedTimbres: ['piano'],
    anchorCount: 0,
    recovered: false,
    ...overrides,
  };
}

function deserved(overrides: Partial<BadgeContext>): BadgeId[] {
  return deservedBadges(context(overrides));
}

describe('badge catalog', () => {
  it('lists the 19 badges of spec 04, each once', () => {
    expect(BADGES).toHaveLength(19);
    expect(new Set(BADGES.map((b) => b.id)).size).toBe(19);
  });
});

describe('deservedBadges', () => {
  it('earns nothing for a fresh user', () => {
    expect(deserved({})).toEqual([]);
  });

  it('first-session: once a session is completed', () => {
    expect(deserved({ completedSessions: 1 })).toContain('first-session');
    expect(deserved({ completedSessions: 0 })).not.toContain('first-session');
  });

  describe('first-perfect', () => {
    it('needs 100 % on at least 20 questions', () => {
      expect(deserved({ session: { answered: 20, correct: 20 } })).toContain('first-perfect');
      expect(deserved({ session: { answered: 40, correct: 40 } })).toContain('first-perfect');
    });

    it('is not earned with a mistake or a short session', () => {
      expect(deserved({ session: { answered: 20, correct: 19 } })).not.toContain('first-perfect');
      expect(deserved({ session: { answered: 19, correct: 19 } })).not.toContain('first-perfect');
      expect(deserved({ session: null })).not.toContain('first-perfect');
    });
  });

  describe('single-voice notes mastered', () => {
    const at = (poolSize: number): Stage => ({ voices: 1, poolSize });

    it('note-3 at 3 mastered notes, i.e. at stage (1, 4)', () => {
      expect(deserved({ stage: at(3) })).not.toContain('note-3');
      expect(deserved({ stage: at(4) })).toContain('note-3');
    });

    it('note-6, note-9 and note-12 follow', () => {
      expect(deserved({ stage: at(6) })).not.toContain('note-6');
      expect(deserved({ stage: at(7) })).toContain('note-6');
      expect(deserved({ stage: at(10) })).toContain('note-9');
      expect(deserved({ stage: at(11) })).not.toContain('note-12');
      expect(deserved({ stage: at(12) })).not.toContain('note-12');
      // Leaving (1, 12) masters all 12.
      expect(deserved({ stage: { voices: 2, poolSize: 4 } })).toContain('note-12');
    });
  });

  describe('polyphony', () => {
    it('poly-2 on reaching 2 voices, poly-3 on reaching 3', () => {
      expect(deserved({ stage: { voices: 1, poolSize: 12 } })).not.toContain('poly-2');
      expect(deserved({ stage: { voices: 2, poolSize: 4 } })).toContain('poly-2');
      expect(deserved({ stage: { voices: 2, poolSize: 12 } })).not.toContain('poly-3');
      expect(deserved({ stage: { voices: 3, poolSize: 4 } })).toContain('poly-3');
      expect(deserved({ stage: { voices: 3, poolSize: 4 } })).toContain('poly-2');
    });

    it('poly-2-full once all 12 notes are mastered at 2 voices', () => {
      expect(deserved({ stage: { voices: 2, poolSize: 12 } })).not.toContain('poly-2-full');
      expect(deserved({ stage: { voices: 3, poolSize: 4 } })).toContain('poly-2-full');
    });

    it('poly-3-full at the final stage once its criterion is met (nothing is left to pass)', () => {
      const stage: Stage = { voices: 3, poolSize: 12 };
      expect(deserved({ stage })).not.toContain('poly-3-full');
      const history = DEFAULT_NOTE_ORDER.flatMap((pc) =>
        Array.from({ length: 5 }, () => makeAnswer({ stage, target: [pc, pc], answer: [pc, pc] })),
      );
      expect(deserved({ stage, history })).toContain('poly-3-full');
      expect(deserved({ stage: { voices: 3, poolSize: 11 }, history })).not.toContain(
        'poly-3-full',
      );
    });
  });

  it('streak badges at 7, 30 and 100 days', () => {
    expect(deserved({ streak: 6 })).not.toContain('streak-7');
    expect(deserved({ streak: 7 })).toContain('streak-7');
    expect(deserved({ streak: 7 })).not.toContain('streak-30');
    expect(deserved({ streak: 30 })).toEqual(expect.arrayContaining(['streak-7', 'streak-30']));
    expect(deserved({ streak: 100 })).toContain('streak-100');
  });

  it('goal-7 after the goal was reached 7 days in a row', () => {
    expect(deserved({ goalStreak: 6 })).not.toContain('goal-7');
    expect(deserved({ goalStreak: 7 })).toContain('goal-7');
  });

  it('one badge per unlocked synth timbre', () => {
    expect(deserved({ unlockedTimbres: ['piano'] })).toEqual([]);
    expect(deserved({ unlockedTimbres: ['piano', 'triangle'] })).toEqual(['timbre-triangle']);
    expect(deserved({ unlockedTimbres: ['piano', 'triangle', 'sawtooth', 'sine'] })).toEqual([
      'timbre-triangle',
      'timbre-sawtooth',
      'timbre-sine',
    ]);
  });

  it('anchors-3 with anchors written for 3 notes', () => {
    expect(deserved({ anchorCount: 2 })).not.toContain('anchors-3');
    expect(deserved({ anchorCount: 3 })).toContain('anchors-3');
  });

  it('comeback when a fragile note recovered', () => {
    expect(deserved({ recovered: true })).toContain('comeback');
    expect(deserved({ recovered: false })).not.toContain('comeback');
  });
});

describe('newBadges', () => {
  it('skips the badges already earned, since each is earned once', () => {
    const ctx = context({ completedSessions: 3, streak: 7 });
    expect(newBadges(ctx, [{ id: 'first-session', earnedAt: '2026-01-01T00:00:00.000Z' }])).toEqual(
      ['streak-7'],
    );
  });
});

describe('consecutiveGoalDays', () => {
  const counts = {
    '2026-03-10': 3,
    '2026-03-11': 4,
    '2026-03-12': 2,
    '2026-03-13': 3,
  };

  it('counts the days in a row, ending at the given day, where the goal was reached', () => {
    expect(consecutiveGoalDays(counts, 3, '2026-03-13')).toBe(1);
    expect(consecutiveGoalDays(counts, 2, '2026-03-13')).toBe(4);
    expect(consecutiveGoalDays(counts, 3, '2026-03-11')).toBe(2);
  });

  it('is 0 when the end day missed the goal or no session ran', () => {
    expect(consecutiveGoalDays(counts, 3, '2026-03-12')).toBe(0);
    expect(consecutiveGoalDays(counts, 3, '2026-03-20')).toBe(0);
  });

  it('crosses month ends', () => {
    expect(consecutiveGoalDays({ '2026-02-28': 1, '2026-03-01': 1 }, 1, '2026-03-01')).toBe(2);
  });
});

describe('anchorCount', () => {
  it('counts the notes with a non-blank anchor', () => {
    expect(anchorCount({})).toBe(0);
    expect(anchorCount({ 0: 'Happy Birthday', 4: ' ', 7: 'Star Wars' })).toBe(2);
  });
});

describe('recoveredNotes', () => {
  const stage: Stage = { voices: 1, poolSize: 3 };
  const note = (pc: 0 | 6, correct: boolean) =>
    makeAnswer({
      stage,
      target: [pc],
      answer: [correct ? pc : pc === 0 ? 6 : 0],
      correct,
    });

  it('lists notes fragile before and no longer fragile after', () => {
    // C: 3 right then 2 wrong, 3/5 = 60 % is fragile. Three more right: last 5 are 4/5 = 80 %.
    const before = [note(0, true), note(0, true), note(0, true), note(0, false), note(0, false)];
    const after = [...before, note(0, true), note(0, true), note(0, true)];
    expect(recoveredNotes(stage, before, after)).toEqual([0]);
  });

  it('ignores notes that are still fragile or were never fragile', () => {
    const before = [note(0, true), note(0, true), note(0, true), note(0, false), note(0, false)];
    expect(recoveredNotes(stage, before, [...before, note(0, false)])).toEqual([]);
    expect(recoveredNotes(stage, [note(6, true)], [note(6, true), note(6, true)])).toEqual([]);
  });
});
