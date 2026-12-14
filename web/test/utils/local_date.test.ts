import { describe, expect, it } from 'vitest';
import { localDateOf, shiftDate } from '../../src/utils/local_date';

describe('localDateOf', () => {
  it('writes the day where the device is, with the month and the day in two digits', () => {
    expect(localDateOf(new Date(2026, 0, 5))).toBe('2026-01-05');
    expect(localDateOf(new Date(2026, 11, 13))).toBe('2026-12-13');
  });
});

describe('shiftDate', () => {
  it('goes forward', () => {
    expect(shiftDate('2026-12-13', 1)).toBe('2026-12-14');
  });

  it('goes back over the end of a month and of a year', () => {
    expect(shiftDate('2026-03-01', -1)).toBe('2026-02-28');
    expect(shiftDate('2026-01-01', -1)).toBe('2025-12-31');
  });

  it('goes back a year', () => {
    expect(shiftDate('2026-12-13', -365)).toBe('2025-12-13');
    expect(shiftDate('2024-12-13', -365)).toBe('2023-12-14');
  });
});
