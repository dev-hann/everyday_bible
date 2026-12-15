import { describe, expect, it } from 'vitest';
import { dayLabel, dayOfMonth, weekdayLabel } from '../../src/utils/date_label';

describe('date labels', () => {
  it('names a day as it is read aloud', () => {
    expect(dayLabel('2026-12-13')).toBe('12월 13일 일요일');
    expect(dayLabel('2027-01-01')).toBe('1월 1일 금요일');
  });

  it('names the day of the month and the weekday each on its own', () => {
    expect(dayOfMonth('2026-12-13')).toBe('13');
    expect(weekdayLabel('2026-12-13')).toBe('일');
  });
});
