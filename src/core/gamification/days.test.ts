import { describe, expect, it } from 'vitest';
import { localDay } from './days';

describe('localDay', () => {
  it('formats the local calendar day as YYYY-MM-DD', () => {
    expect(localDay(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
    expect(localDay(new Date(2026, 11, 31, 0, 0))).toBe('2026-12-31');
  });
});
