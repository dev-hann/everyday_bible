// @vitest-environment jsdom
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// The first render reads the Korean locale of date-fns, which takes a while the first time: longer
// than the five seconds a test has by default.
vi.setConfig({ testTimeout: 20_000 });

import type { BibleBook } from '../../src/model/bible';
import { useNotifierState } from '../../src/provider/state_notifier';
import { TestNotifier as StateNotifier } from '../helpers/test_notifier';
import type { BibleState } from '../../src/provider/bible_notifier';
import type { QuietTimeDashboardState } from '../../src/provider/quiet_time_dashboard_notifier';
import type { QuietTimeState } from '../../src/provider/quiet_time_notifier';
import type { AudioView } from '../../src/provider/audio_notifier';
import { lastTabUseCase } from '../../src/service/service_locator';
import {
  homePath,
  openOn,
  quietTimePath,
  quietTimeReadPath,
  settingsPath,
} from '../../src/utils/router';

const DAY = '2026-12-13';

const books = (): BibleBook[] => [
  { index: 'GEN', name: '창세기', chapters: [{ number: 1, verses: ['태초에', '땅이'] }] },
];

const day = {
  type: 'QT1',
  date: DAY,
  bibleName: '창세기',
  chapter: '1:1-31',
  title: '하나님의 창조',
  summary: '',
};

const bible = new StateNotifier<BibleState>({
  status: 'ready',
  books: books(),
  bookIndex: 0,
  chapterNumber: 1,
  verseNumber: 1,
  sought: false,
});
const dashboard = new StateNotifier<QuietTimeDashboardState>({
  date: DAY,
  days: { [DAY]: { status: 'ready', data: day } },
});
const reader = new StateNotifier<QuietTimeState>({
  status: 'ready',
  date: DAY,
  quietTime: {
    data: day,
    bookCode: 1,
    verses: [{ chapter: 1, verse: 1, text: '태초에 하나님이 천지를 창조하시니라' }],
  },
});
const audio = new StateNotifier<AudioView>({
  status: 'idle',
  playback: null,
  date: null,
  speed: 1,
  sleepUntil: null,
  adjustable: false,
});
const nothing = {
  load: vi.fn(),
  showChapter: vi.fn(),
  showVerse: vi.fn(),
  readTo: vi.fn(),
  verseIndex: () => [],
  /** The verse the reader is said to be on: the first, unless a test says otherwise. */
  verseAt: () => verseAt,
  select: vi.fn(),
  retry: vi.fn(),
  open: vi.fn(),
  toggle: vi.fn(),
  seek: vi.fn(),
};
const idle = {
  status: 'idle',
  version: '4.0.0',
  support: 'native',
  release: null,
  percent: null,
} as const;

let App: typeof import('../../src/app').App;
let verseAt = 1;

/** The app over the Bible read, today's Quiet Time read, nothing playing, and a version that is the newest. */
async function loadApp(): Promise<void> {
  vi.resetModules();
  vi.doMock('../../src/provider/bible_notifier', () => ({
    useBible: () => useNotifierState(bible),
    bibleNotifier: () => nothing,
  }));
  vi.doMock('../../src/provider/quiet_time_dashboard_notifier', () => ({
    useQuietTimeDashboard: () => useNotifierState(dashboard),
    quietTimeDashboardNotifier: () => ({
      ...nothing,
      firstDay: () => '2025-12-13',
      lastDay: () => DAY,
    }),
  }));
  vi.doMock('../../src/provider/quiet_time_notifier', () => ({
    useQuietTime: () => useNotifierState(reader),
    quietTimeNotifier: () => nothing,
  }));
  vi.doMock('../../src/provider/audio_notifier', () => ({
    useAudio: () => useNotifierState(audio),
    audioNotifier: () => nothing,
  }));
  vi.doMock('../../src/provider/settings_notifier', () => ({
    useSettings: () => ({ themeMode: 'dark', textSize: 'medium' }),
    settingsNotifier: () => nothing,
  }));
  vi.doMock('../../src/provider/update_provider', () => ({
    useUpdate: () => idle,
    updateNotifier: () => nothing,
  }));
  vi.doMock('sonner', () => ({ Toaster: () => null, toast: { success: vi.fn(), error: vi.fn() } }));
  ({ App } = await import('../../src/app'));
}

describe('App', () => {
  beforeEach(async () => {
    window.history.replaceState(null, '', homePath);
    verseAt = 1;
    window.scrollTo = vi.fn();
    window.matchMedia = vi.fn().mockReturnValue({ matches: false }) as never;
    Element.prototype.scrollIntoView = vi.fn();
    await loadApp();
  });

  afterEach(() => {
    // The next test starts at the Bible, wherever this one left the history, having shown no tab.
    window.history.replaceState(null, '', homePath);
    localStorage.removeItem('lastTab');
  });

  const tabKept = (): string | null => localStorage.getItem('lastTab');

  it('keeps the tab shown, to open on it next time, and never the settings', () => {
    render(<App />);
    expect(tabKept()).toBe('"/"');

    fireEvent.click(screen.getByRole('button', { name: 'Quiet Time' }));
    expect(tabKept()).toBe('"/quiet-time"');

    // Gone to from a tab, and left for one: no place to open on.
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
    expect(tabKept()).toBe('"/quiet-time"');

    fireEvent.click(screen.getByRole('button', { name: 'Bible' }));
    expect(tabKept()).toBe('"/"');
  });

  it('opens on the Quiet Time where that was the tab shown last', () => {
    localStorage.setItem('lastTab', '"/quiet-time"');
    // As the app is started: the tab kept says where, before anything is shown.
    openOn(lastTabUseCase().load());

    render(<App />);

    expect(window.location.pathname).toBe(quietTimePath);
    expect(screen.getByRole('heading', { level: 1, name: 'Quiet Time' })).toBeTruthy();
  });

  it('opens on the Bible', () => {
    render(<App />);

    expect(screen.getByRole('heading', { level: 1, name: '창세기 1장' })).toBeTruthy();
  });

  it('shows the Quiet Time dashboard when opened at /quiet-time', () => {
    window.history.replaceState(null, '', quietTimePath);
    render(<App />);

    expect(screen.getByRole('heading', { level: 1, name: 'Quiet Time' })).toBeTruthy();
    expect(screen.getByText('하나님의 창조')).toBeTruthy();
  });

  it('shows the settings when opened at /settings', () => {
    window.history.replaceState(null, '', settingsPath);
    render(<App />);

    expect(screen.getByRole('heading', { level: 1, name: 'Settings' })).toBeTruthy();
  });

  it('shows a path the app does not have as the Bible', () => {
    window.history.replaceState(null, '', '/nowhere');
    render(<App />);

    expect(screen.getByRole('heading', { level: 1, name: '창세기 1장' })).toBeTruthy();
  });

  it('goes from tab to tab by the tabs, each in the place of the other', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
    expect(window.location.pathname).toBe(settingsPath);
    expect(screen.getByRole('heading', { level: 1, name: 'Settings' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Quiet Time' }));
    expect(window.location.pathname).toBe(quietTimePath);

    fireEvent.click(screen.getByRole('button', { name: 'Bible' }));
    expect(window.location.pathname).toBe(homePath);
    // Three tabs, one entry in the history: Back from any of them leaves the app.
    expect(window.history.length).toBe(1);
  });

  it('goes from the passage of a day to its place in the Bible, and Back returns to the passage', async () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Quiet Time' }));
    fireEvent.click(await screen.findByRole('button', { name: '읽기' }));

    fireEvent.click(await screen.findByRole('button', { name: '성경에서 보기' }));

    expect(nothing.showVerse).toHaveBeenCalledExactlyOnceWith({
      bookIndex: 0,
      chapterNumber: 1,
      verseNumber: 1,
    });
    expect(window.location.pathname).toBe(homePath);
    expect(screen.getByRole('heading', { level: 1, name: '창세기 1장' })).toBeTruthy();

    await act(async () => window.history.back());
    await waitFor(() => expect(window.location.pathname).toBe(quietTimeReadPath(DAY)));
  });

  it('comes back to the Bible where the reader is, not at the top of the page', () => {
    render(<App />);
    verseAt = 2;
    // The verses one under the other, 80px apart: the second begins at 80.
    const laid = vi
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockImplementation(function (this: HTMLElement) {
        const top = [...(this.parentElement?.children ?? [])].indexOf(this) * 80;
        return {
          top,
          bottom: top + 80,
          left: 0,
          right: 0,
          width: 0,
          height: 80,
          x: 0,
          y: top,
        } as DOMRect;
      });

    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
    fireEvent.click(screen.getByRole('button', { name: 'Bible' }));

    expect(window.scrollTo).toHaveBeenLastCalledWith(0, 80 - 64);
    laid.mockRestore();
  });

  it('reads the Quiet Time of a day, and 뒤로 returns to the dashboard', async () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Quiet Time' }));

    fireEvent.click(screen.getByRole('button', { name: '읽기' }));
    expect(window.location.pathname).toBe(quietTimeReadPath(DAY));
    expect(screen.getByRole('heading', { name: '하나님의 창조' })).toBeTruthy();
    expect(screen.queryByRole('navigation', { name: '탭' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: '뒤로' }));
    await waitFor(() => expect(window.location.pathname).toBe(quietTimePath));
    expect(screen.getByRole('heading', { level: 1, name: 'Quiet Time' })).toBeTruthy();
  });

  it('shows the reader of a day when the app is opened on it', () => {
    window.history.replaceState(null, '', quietTimeReadPath(DAY));
    render(<App />);

    expect(screen.getByText('태초에 하나님이 천지를 창조하시니라')).toBeTruthy();
  });
});
