import { describe, expect, it } from 'vitest';
import { addDays, daysBetween, localDay } from './days';

describe('localDay', () => {
  it('formats the local calendar day as YYYY-MM-DD', () => {
    expect(localDay(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
    expect(localDay(new Date(2026, 11, 31, 0, 0))).toBe('2026-12-31');
  });

  it('splits the day at local midnight, not UTC midnight', () => {
    expect(localDay(new Date(2026, 5, 10, 23, 30))).toBe('2026-06-10');
    expect(localDay(new Date(2026, 5, 11, 0, 30))).toBe('2026-06-11');
  });

  it('gives the same instant a different day in different time zones', () => {
    const instant = new Date('2026-06-10T22:30:00Z');
    expect(localDay(instant, 'Europe/Paris')).toBe('2026-06-11');
    expect(localDay(instant, 'America/Los_Angeles')).toBe('2026-06-10');
    expect(localDay(instant, 'Pacific/Auckland')).toBe('2026-06-11');
    expect(localDay(new Date('2026-06-10T11:30:00Z'), 'Pacific/Auckland')).toBe('2026-06-10');
  });

  it('follows the local midnight around DST changes', () => {
    // Paris switches to summer time on 2026-03-29 (UTC+1 -> UTC+2).
    expect(localDay(new Date('2026-03-28T22:59:00Z'), 'Europe/Paris')).toBe('2026-03-28');
    expect(localDay(new Date('2026-03-28T23:00:00Z'), 'Europe/Paris')).toBe('2026-03-29');
    expect(localDay(new Date('2026-03-29T21:59:00Z'), 'Europe/Paris')).toBe('2026-03-29');
    expect(localDay(new Date('2026-03-29T22:00:00Z'), 'Europe/Paris')).toBe('2026-03-30');
    // Back to winter time on 2026-10-25.
    expect(localDay(new Date('2026-10-25T22:59:00Z'), 'Europe/Paris')).toBe('2026-10-25');
    expect(localDay(new Date('2026-10-25T23:00:00Z'), 'Europe/Paris')).toBe('2026-10-26');
  });
});

describe('daysBetween', () => {
  it('counts calendar days from one day to another', () => {
    expect(daysBetween('2026-06-10', '2026-06-10')).toBe(0);
    expect(daysBetween('2026-06-10', '2026-06-11')).toBe(1);
    expect(daysBetween('2026-06-11', '2026-06-10')).toBe(-1);
    expect(daysBetween('2026-12-30', '2027-01-02')).toBe(3);
    expect(daysBetween('2028-02-28', '2028-03-01')).toBe(2);
  });

  it('is not fooled by 23 or 25 hour days', () => {
    expect(daysBetween('2026-03-28', '2026-03-30')).toBe(2);
    expect(daysBetween('2026-10-24', '2026-10-26')).toBe(2);
  });
});

describe('addDays', () => {
  it('moves across months, years and leap days', () => {
    expect(addDays('2026-06-10', 1)).toBe('2026-06-11');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2028-03-01', -1)).toBe('2028-02-29');
    expect(addDays('2026-03-28', 2)).toBe('2026-03-30');
  });
});
