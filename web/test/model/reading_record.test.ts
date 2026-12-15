import { describe, expect, it } from 'vitest';
import { isRead, parseReadDays, streakOf } from '../../src/model/reading_record';

describe('parseReadDays', () => {
  it('reads the days that were kept', () => {
    expect(parseReadDays(['2026-12-13', '2026-12-14'])).toEqual(['2026-12-13', '2026-12-14']);
  });

  it('keeps what is a day, once, and lets the rest go', () => {
    expect(parseReadDays(['2026-12-13', '2026-12-13', 'yesterday', 14, null, '2026-12-1'])).toEqual(
      ['2026-12-13']
    );
  });

  it('reads nothing into what is not a list', () => {
    expect(parseReadDays(null)).toEqual([]);
    expect(parseReadDays('2026-12-13')).toEqual([]);
    expect(parseReadDays({ day: '2026-12-13' })).toEqual([]);
  });
});

describe('isRead', () => {
  it('tells a day that is among them from one that is not', () => {
    expect(isRead(['2026-12-13'], '2026-12-13')).toBe(true);
    expect(isRead(['2026-12-13'], '2026-12-14')).toBe(false);
    expect(isRead([], '2026-12-13')).toBe(false);
  });
});

describe('streakOf', () => {
  it('counts the days in a row up to today', () => {
    expect(streakOf(['2026-12-12', '2026-12-13', '2026-12-14'], '2026-12-14')).toBe(3);
  });

  it('does not count a day that is not over as missed', () => {
    expect(streakOf(['2026-12-12', '2026-12-13'], '2026-12-14')).toBe(2);
    expect(streakOf(['2026-12-13'], '2026-12-14')).toBe(1);
  });

  it('is nothing when yesterday was not read', () => {
    expect(streakOf(['2026-12-12', '2026-12-10'], '2026-12-14')).toBe(0);
    expect(streakOf([], '2026-12-14')).toBe(0);
  });

  it('stops at a day that was not read, across a month’s end', () => {
    expect(streakOf(['2026-12-31', '2027-01-01', '2027-01-02', '2026-12-29'], '2027-01-02')).toBe(
      3
    );
  });
});
