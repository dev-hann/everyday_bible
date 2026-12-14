import { describe, expect, it } from 'vitest';
import { clock } from '../../src/utils/clock';

describe('clock', () => {
  it('writes minutes and seconds, each in two digits', () => {
    expect(clock(0)).toBe('00:00');
    expect(clock(965_000)).toBe('16:05');
    expect(clock(59_999)).toBe('00:59');
  });

  it('writes the hours from an hour on', () => {
    expect(clock(3_753_000)).toBe('1:02:33');
  });

  it('writes nothing negative', () => {
    expect(clock(-5_000)).toBe('00:00');
  });
});
