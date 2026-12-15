// @vitest-environment jsdom
import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { StateNotifier, useNotifierState } from '../../src/provider/state_notifier';
import type { QuietTimeDashboardState } from '../../src/provider/quiet_time_dashboard_notifier';
import { tabProps } from '../helpers/tab_props';

// The first render of the calendar reads the Korean locale of date-fns, which takes a while the
// first time: longer than the five seconds a test has by default.
vi.setConfig({ testTimeout: 20_000 });

const TODAY = '2026-12-13';

const day = (date: string) => ({
  type: 'QT1',
  date,
  bibleName: '이사야(Isaiah)',
  chapter: '49:14 - 50:3',
  title: `${date}의 제목`,
  summary: '',
});

class FakeDashboard extends StateNotifier<QuietTimeDashboardState> {
  constructor(state: QuietTimeDashboardState) {
    super(state);
  }
}

let QuietTimeDashboardView: typeof import('../../src/pages/quiet_time_dashboard_view').QuietTimeDashboardView;
let dashboard: FakeDashboard;
const select = vi.fn();
const retry = vi.fn();
let read: readonly string[] = [];

async function loadView(state: QuietTimeDashboardState): Promise<void> {
  vi.resetModules();
  dashboard = new FakeDashboard(state);
  vi.doMock('../../src/provider/quiet_time_dashboard_notifier', () => ({
    useQuietTimeDashboard: () => useNotifierState(dashboard),
    quietTimeDashboardNotifier: () => ({
      select,
      retry,
      firstDay: () => '2025-12-13',
      lastDay: () => TODAY,
    }),
  }));
  vi.doMock('../../src/provider/reading_record_notifier', () => ({
    useReadingRecord: () => ({ days: read }),
  }));
  ({ QuietTimeDashboardView } = await import('../../src/pages/quiet_time_dashboard_view'));
}

const show = (onRead = vi.fn()) => ({
  onRead,
  ...render(<QuietTimeDashboardView {...tabProps()} onRead={onRead} />),
});

describe('QuietTimeDashboardView', () => {
  beforeEach(() => {
    select.mockClear();
    retry.mockClear();
  });

  afterEach(() => select.mockClear());

  it('is the Quiet Time tab, with the last days on a row and the tabs', async () => {
    await loadView({ date: TODAY, days: { [TODAY]: { status: 'ready', data: day(TODAY) } } });
    show();

    expect(screen.getByRole('heading', { level: 1, name: 'Quiet Time' })).toBeTruthy();
    expect(screen.getByRole('group', { name: '최근 7일' })).toBeTruthy();
    expect(screen.getByRole('navigation', { name: '탭' })).toBeTruthy();
  });

  it('says that the day was read, and how many days in a row', async () => {
    read = [TODAY, '2026-12-12', '2026-12-11'];
    await loadView({ date: TODAY, days: { [TODAY]: { status: 'ready', data: day(TODAY) } } });
    show();

    expect(screen.getByText('읽음')).toBeTruthy();
    expect(screen.getByText('3일 연속으로 읽었어요')).toBeTruthy();
    expect(screen.getByRole('button', { name: '12월 12일 토요일, 읽음' })).toBeTruthy();
    read = [];
  });

  it('says nothing of a streak of one day', async () => {
    read = [TODAY];
    await loadView({ date: TODAY, days: { [TODAY]: { status: 'ready', data: day(TODAY) } } });
    show();

    expect(screen.getByText('읽음')).toBeTruthy();
    expect(screen.queryByText(/연속으로/)).toBeNull();
    read = [];
  });

  it('keeps the calendar until it is asked for', async () => {
    await loadView({ date: TODAY, days: { [TODAY]: { status: 'ready', data: day(TODAY) } } });
    show();

    expect(screen.queryByRole('grid')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: '달력' }));

    expect(screen.getByRole('grid')).toBeTruthy();
    expect(screen.getByRole('button', { name: '달력' }).getAttribute('aria-expanded')).toBe('true');
  });

  it('picks one of the last days on the row', async () => {
    await loadView({ date: TODAY, days: { [TODAY]: { status: 'ready', data: day(TODAY) } } });
    show();

    expect(
      screen.getByRole('button', { name: '12월 13일 일요일' }).getAttribute('aria-pressed')
    ).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: '12월 12일 토요일' }));

    expect(select).toHaveBeenCalledExactlyOnceWith('2026-12-12');
  });

  it('shows the day the calendar has selected', async () => {
    await loadView({ date: TODAY, days: { [TODAY]: { status: 'ready', data: day(TODAY) } } });
    show();

    expect(screen.getByText(`${TODAY}의 제목`)).toBeTruthy();
  });

  it('opens the Quiet Time of the day shown', async () => {
    await loadView({ date: TODAY, days: { [TODAY]: { status: 'ready', data: day(TODAY) } } });
    const { onRead } = show();

    fireEvent.click(screen.getByRole('button', { name: '읽기' }));

    expect(onRead).toHaveBeenCalledExactlyOnceWith(TODAY);
  });

  it('picks another day on the calendar', async () => {
    await loadView({ date: TODAY, days: { [TODAY]: { status: 'ready', data: day(TODAY) } } });
    show();

    fireEvent.click(screen.getByRole('button', { name: '달력' }));
    fireEvent.click(
      within(screen.getByRole('grid')).getByRole('button', { name: '2026년 12월 12일 토요일' })
    );

    expect(select).toHaveBeenCalledExactlyOnceWith('2026-12-12');
  });

  it('asks again for a day that could not be read', async () => {
    await loadView({ date: TODAY, days: { [TODAY]: { status: 'failed', data: null } } });
    show();

    fireEvent.click(screen.getByRole('button', { name: '다시 시도' }));

    expect(retry).toHaveBeenCalledTimes(1);
  });
});
