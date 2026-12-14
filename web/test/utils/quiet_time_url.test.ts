import { describe, expect, it } from 'vitest';
import { meditationUrl } from '../../src/utils/quiet_time_url';

describe('meditationUrl', () => {
  it('is the meditation of the day, in the folder of its year', () => {
    expect(meditationUrl('2026-12-13')).toBe(
      'https://meditation.su.or.kr/meditation_mp3/2026/20261213.mp3'
    );
  });
});
