import { describe, expect, it } from 'vitest';
import { initialGamificationState, type GamificationState } from './state';
import { checkMissedDays, countDay } from './streak';

function stateWith(overrides: Partial<GamificationState>): GamificationState {
  return { ...initialGamificationState(), ...overrides };
}

describe('countDay', () => {
  it('starts a streak on the first completed session', () => {
    const update = countDay(initialGamificationState(), '2026-06-10');
    expect(update.state).toMatchObject({ streak: 1, lastCountedDay: '2026-06-10', jokers: 0 });
    expect(update).toMatchObject({ counted: true, jokerEarned: false, notice: null });
  });

  it('counts a day once, whatever the number of sessions', () => {
    const first = countDay(initialGamificationState(), '2026-06-10');
    const second = countDay(first.state, '2026-06-10');
    expect(second.state.streak).toBe(1);
    expect(second.counted).toBe(false);
  });

  it('extends the streak on the next day', () => {
    const state = stateWith({ streak: 4, lastCountedDay: '2026-06-10' });
    expect(countDay(state, '2026-06-11').state).toMatchObject({
      streak: 5,
      lastCountedDay: '2026-06-11',
    });
  });

  it('ignores a day before the last counted one (travelling west)', () => {
    const state = stateWith({ streak: 4, lastCountedDay: '2026-06-11' });
    const update = countDay(state, '2026-06-10');
    expect(update.counted).toBe(false);
    expect(update.state).toEqual(state);
  });

  it('earns a joker on days 7 and 14, not in between', () => {
    expect(
      countDay(stateWith({ streak: 6, lastCountedDay: '2026-06-10' }), '2026-06-11'),
    ).toMatchObject({ jokerEarned: true, state: { streak: 7, jokers: 1 } });
    expect(
      countDay(stateWith({ streak: 7, lastCountedDay: '2026-06-10', jokers: 1 }), '2026-06-11'),
    ).toMatchObject({ jokerEarned: false, state: { streak: 8, jokers: 1 } });
    expect(
      countDay(stateWith({ streak: 13, lastCountedDay: '2026-06-10', jokers: 1 }), '2026-06-11'),
    ).toMatchObject({ jokerEarned: true, state: { streak: 14, jokers: 2 } });
  });

  it('holds at most 2 jokers', () => {
    const update = countDay(
      stateWith({ streak: 20, lastCountedDay: '2026-06-10', jokers: 2 }),
      '2026-06-11',
    );
    expect(update).toMatchObject({ jokerEarned: false, state: { streak: 21, jokers: 2 } });
  });

  it('spends jokers on missed days before counting, without increasing the streak', () => {
    const update = countDay(
      stateWith({ streak: 6, lastCountedDay: '2026-06-10', jokers: 2 }),
      '2026-06-13',
    );
    expect(update.notice).toEqual({ kind: 'jokerSaved', jokersSpent: 2, streak: 6 });
    // 6 counted days + this one: the 2 saved days do not count, so this is day 7 and earns a joker.
    expect(update.state).toMatchObject({ streak: 7, jokers: 1, lastCountedDay: '2026-06-13' });
    expect(update.jokerEarned).toBe(true);
  });

  it('starts over at 1 after missed days it cannot cover', () => {
    const update = countDay(
      stateWith({ streak: 12, lastCountedDay: '2026-06-10', jokers: 1 }),
      '2026-06-13',
    );
    expect(update.notice).toEqual({ kind: 'streakLost', streak: 12 });
    expect(update.state).toMatchObject({ streak: 1, jokers: 1, lastCountedDay: '2026-06-13' });
  });
});

describe('checkMissedDays', () => {
  it('changes nothing while yesterday or today is counted', () => {
    const state = stateWith({ streak: 3, lastCountedDay: '2026-06-10', jokers: 1 });
    expect(checkMissedDays(state, '2026-06-10')).toEqual({ state, notice: null });
    expect(checkMissedDays(state, '2026-06-11')).toEqual({ state, notice: null });
  });

  it('changes nothing before the first counted day', () => {
    const state = initialGamificationState();
    expect(checkMissedDays(state, '2026-06-10')).toEqual({ state, notice: null });
  });

  it('spends one joker per missed day and keeps the streak', () => {
    const update = checkMissedDays(
      stateWith({ streak: 12, lastCountedDay: '2026-06-10', jokers: 2 }),
      '2026-06-12',
    );
    expect(update.notice).toEqual({ kind: 'jokerSaved', jokersSpent: 1, streak: 12 });
    expect(update.state).toMatchObject({ streak: 12, jokers: 1 });
  });

  it('does not spend a joker twice for the same missed day', () => {
    const once = checkMissedDays(
      stateWith({ streak: 12, lastCountedDay: '2026-06-10', jokers: 2 }),
      '2026-06-12',
    );
    const twice = checkMissedDays(once.state, '2026-06-12');
    expect(twice).toEqual({ state: once.state, notice: null });
    // The next day, the saved day counts as covered: only the 12th is missed.
    expect(checkMissedDays(once.state, '2026-06-13')).toMatchObject({
      notice: { kind: 'jokerSaved', jokersSpent: 1 },
      state: { streak: 12, jokers: 0 },
    });
  });

  it('resets the streak and keeps every joker when there are not enough', () => {
    const state = stateWith({ streak: 12, lastCountedDay: '2026-06-10', jokers: 2 });
    const update = checkMissedDays(state, '2026-06-14');
    expect(update.notice).toEqual({ kind: 'streakLost', streak: 12 });
    expect(update.state).toMatchObject({ streak: 0, jokers: 2 });
    expect(checkMissedDays(update.state, '2026-06-15')).toEqual({
      state: update.state,
      notice: null,
    });
  });

  it('does not report a lost streak that was already 0', () => {
    const state = stateWith({ streak: 0, lastCountedDay: '2026-06-01', jokers: 1 });
    expect(checkMissedDays(state, '2026-06-14')).toEqual({ state, notice: null });
  });

  it('counts missed days on the calendar, across DST and month ends', () => {
    const state = stateWith({ streak: 5, lastCountedDay: '2026-03-28', jokers: 1 });
    expect(checkMissedDays(state, '2026-03-30')).toMatchObject({
      notice: { kind: 'jokerSaved', jokersSpent: 1 },
    });
    const monthEnd = stateWith({ streak: 5, lastCountedDay: '2026-06-30', jokers: 0 });
    expect(checkMissedDays(monthEnd, '2026-07-01').notice).toBeNull();
  });

  it('does nothing when the clock goes back before the last counted day', () => {
    const state = stateWith({ streak: 5, lastCountedDay: '2026-06-11', jokers: 0 });
    expect(checkMissedDays(state, '2026-06-10')).toEqual({ state, notice: null });
  });
});
