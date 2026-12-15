// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

// The first render reads the Korean locale of date-fns, which takes a while the first time: longer
// than the five seconds a test has by default.
vi.setConfig({ testTimeout: 20_000 });

import { QuietTimeCard } from '../../src/widgets/quiet_time_card';

const data = {
  type: 'QT1',
  date: '2026-12-13',
  bibleName: '이사야(Isaiah)',
  chapter: '49:14 - 50:3',
  title: '손바닥에 새기신 이름',
  summary: '네 손바닥에 새기신 이름',
};

describe('QuietTimeCard', () => {
  it('says that the day is being read', () => {
    render(
      <QuietTimeCard
        day={{ status: 'loading', data: null }}
        onRetry={() => undefined}
        onRead={() => undefined}
      />
    );

    expect(screen.getByRole('status', { name: '불러오는 중' })).toBeTruthy();
  });

  it('says that the day could not be read, and offers to try again', () => {
    const onRetry = vi.fn();
    render(
      <QuietTimeCard
        day={{ status: 'failed', data: null }}
        onRetry={onRetry}
        onRead={() => undefined}
      />
    );

    expect(screen.getByRole('alert').textContent).toContain('불러오지 못했어요');
    fireEvent.click(screen.getByRole('button', { name: '다시 시도' }));

    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('shows the title and the passage of the day, and opens it', () => {
    const onRead = vi.fn();
    render(
      <QuietTimeCard day={{ status: 'ready', data }} onRetry={() => undefined} onRead={onRead} />
    );

    expect(screen.getByRole('heading', { level: 2, name: '손바닥에 새기신 이름' })).toBeTruthy();
    expect(screen.getByText(/12월 13일 일요일 · 이사야\(Isaiah\) 49:14 - 50:3/)).toBeTruthy();
    expect(screen.getByText('네 손바닥에 새기신 이름')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: '읽기' }));

    expect(onRead).toHaveBeenCalledTimes(1);
  });

  it('says that the day was read, when it was', () => {
    const { rerender } = render(
      <QuietTimeCard
        day={{ status: 'ready', data }}
        onRetry={() => undefined}
        onRead={() => undefined}
      />
    );
    expect(screen.queryByText('읽음')).toBeNull();

    rerender(
      <QuietTimeCard
        day={{ status: 'ready', data }}
        read
        onRetry={() => undefined}
        onRead={() => undefined}
      />
    );

    expect(screen.getByText('읽음')).toBeTruthy();
  });

  it('does without a summary', () => {
    render(
      <QuietTimeCard
        day={{ status: 'ready', data: { ...data, summary: '' } }}
        onRetry={() => undefined}
        onRead={() => undefined}
      />
    );

    expect(screen.queryByText('네 손바닥에 새기신 이름')).toBeNull();
    expect(screen.getByRole('button', { name: '읽기' })).toBeTruthy();
  });
});
