// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

// The first render reads the Korean locale of date-fns, which takes a while the first time: longer
// than the five seconds a test has by default.
vi.setConfig({ testTimeout: 20_000 });

import { WeekStrip } from '../../src/widgets/week_strip';

const DAYS = ['2026-12-09', '2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13'];

describe('WeekStrip', () => {
  it('names every day on the row, today as today', () => {
    render(<WeekStrip days={DAYS} selected={DAYS[4]} today={DAYS[4]} onSelect={() => undefined} />);

    const names = screen.getAllByRole('button').map((button) => button.getAttribute('aria-label'));
    expect(names).toEqual([
      '12월 9일 수요일',
      '12월 10일 목요일',
      '12월 11일 금요일',
      '12월 12일 토요일',
      '12월 13일 일요일',
    ]);
    expect(screen.getByText('오늘')).toBeTruthy();
    expect(screen.getByText('토')).toBeTruthy();
  });

  it('tells the day chosen from the others', () => {
    render(<WeekStrip days={DAYS} selected={DAYS[1]} today={DAYS[4]} onSelect={() => undefined} />);

    expect(
      screen.getByRole('button', { name: '12월 10일 목요일' }).getAttribute('aria-pressed')
    ).toBe('true');
    expect(
      screen.getByRole('button', { name: '12월 13일 일요일' }).getAttribute('aria-pressed')
    ).toBe('false');
  });

  it('marks the days read, and says so', () => {
    render(
      <WeekStrip
        days={DAYS}
        selected={DAYS[4]}
        today={DAYS[4]}
        read={[DAYS[2], DAYS[3]]}
        onSelect={() => undefined}
      />
    );

    expect(screen.getByRole('button', { name: '12월 11일 금요일, 읽음' })).toBeTruthy();
    expect(screen.getByRole('button', { name: '12월 13일 일요일' })).toBeTruthy();
  });

  it('gives the day tapped, as a day is written', () => {
    const onSelect = vi.fn();
    render(<WeekStrip days={DAYS} selected={DAYS[4]} today={DAYS[4]} onSelect={onSelect} />);

    fireEvent.click(screen.getByRole('button', { name: '12월 11일 금요일' }));

    expect(onSelect).toHaveBeenCalledExactlyOnceWith('2026-12-11');
  });
});
