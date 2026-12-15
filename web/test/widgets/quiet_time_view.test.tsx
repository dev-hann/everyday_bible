// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// The first render reads the Korean locale of date-fns, which takes a while the first time: longer
// than the five seconds a test has by default.
vi.setConfig({ testTimeout: 20_000 });

import type { AudioState } from '@gyo-community/audio';
import type { BibleBook, VersePlace } from '../../src/model/bible';
import { StateNotifier, useNotifierState } from '../../src/provider/state_notifier';
import type { BibleState } from '../../src/provider/bible_notifier';
import type { QuietTimeState } from '../../src/provider/quiet_time_notifier';
import type { AudioView } from '../../src/provider/audio_notifier';

const DAY = '2026-12-13';
const url = 'https://meditation.su.or.kr/meditation_mp3/2026/20261213.mp3';

const quietTime = {
  data: {
    type: 'QT1',
    date: DAY,
    bibleName: '창세기',
    chapter: '1:1-31',
    title: '하나님의 창조',
    summary: '',
  },
  bookCode: 1,
  verses: [{ chapter: 1, verse: 1, text: '태초에 하나님이 천지를 창조하시니라' }],
};

const books = (): BibleBook[] => [
  {
    index: 'GEN',
    name: '창세기',
    chapters: [{ number: 1, verses: ['태초에 하나님이 천지를 창조하시니라', '땅이 혼돈하고'] }],
  },
];

class FakeReader extends StateNotifier<QuietTimeState> {
  constructor(state: QuietTimeState) {
    super(state);
  }
}
class FakeAudio extends StateNotifier<AudioView> {
  constructor(state: AudioView) {
    super(state);
  }
}
class FakeBible extends StateNotifier<BibleState> {
  constructor(state: BibleState) {
    super(state);
  }
}

let QuietTimeView: typeof import('../../src/pages/quiet_time_view').QuietTimeView;
let reader: FakeReader;
const markRead = vi.fn();
const retry = vi.fn();
const open = vi.fn(async () => undefined);
const toggle = vi.fn();
const seek = vi.fn();
const showVerse = vi.fn();
const onOpenBible = vi.fn();

/** The Bible read, with what the tests have of it. */
const bibleRead = (): BibleState => ({
  status: 'ready',
  books: books(),
  bookIndex: 0,
  chapterNumber: 1,
  verseNumber: 1,
  sought: false,
});

async function loadView(
  state: QuietTimeState,
  audio: AudioView,
  bible: BibleState = bibleRead()
): Promise<void> {
  vi.resetModules();
  reader = new FakeReader(state);
  const player = new FakeAudio(audio);
  const scripture = new FakeBible(bible);
  vi.doMock('../../src/provider/bible_notifier', () => ({
    useBible: () => useNotifierState(scripture),
    bibleNotifier: () => ({ showVerse }),
  }));
  vi.doMock('../../src/provider/quiet_time_notifier', () => ({
    useQuietTime: () => useNotifierState(reader),
    quietTimeNotifier: () => ({ retry }),
  }));
  vi.doMock('../../src/provider/audio_notifier', () => ({
    useAudio: () => useNotifierState(player),
    audioNotifier: () => ({ open, toggle, seek }),
  }));
  vi.doMock('../../src/provider/reading_record_notifier', () => ({
    readingRecordNotifier: () => ({ markRead }),
  }));
  ({ QuietTimeView } = await import('../../src/pages/quiet_time_view'));
}

const ready: AudioState = {
  status: 'paused',
  reason: 'load',
  positionMs: 0,
  durationMs: 940_000,
  url,
  speed: 1,
  sleepMs: 0,
};

describe('QuietTimeView', () => {
  beforeEach(() => {
    open.mockClear();
    toggle.mockClear();
    showVerse.mockClear();
    onOpenBible.mockClear();
  });

  afterEach(() => open.mockClear());

  it('says that the day is being read', async () => {
    await loadView(
      { status: 'loading', date: DAY, quietTime: null },
      { status: 'idle', playback: null, date: null, speed: 1, sleepUntil: null, adjustable: true }
    );
    render(<QuietTimeView date={DAY} onBack={() => undefined} onOpenBible={onOpenBible} />);

    expect(screen.getByRole('heading', { level: 1, name: '큐티' })).toBeTruthy();
    expect(screen.getByRole('status', { name: '불러오는 중' })).toBeTruthy();
  });

  it('says that the day could not be read, and reads again when asked', async () => {
    await loadView(
      { status: 'failed', date: DAY, quietTime: null },
      { status: 'idle', playback: null, date: null, speed: 1, sleepUntil: null, adjustable: true }
    );
    render(<QuietTimeView date={DAY} onBack={() => undefined} onOpenBible={onOpenBible} />);

    fireEvent.click(screen.getByRole('button', { name: '다시 시도' }));

    expect(retry).toHaveBeenCalledTimes(1);
  });

  it('shows the title of the day, its passage, and the verse', async () => {
    await loadView(
      { status: 'ready', date: DAY, quietTime },
      { status: 'idle', playback: null, date: null, speed: 1, sleepUntil: null, adjustable: true }
    );
    render(<QuietTimeView date={DAY} onBack={() => undefined} onOpenBible={onOpenBible} />);

    expect(screen.getByRole('heading', { level: 1, name: '큐티' })).toBeTruthy();
    expect(screen.getByRole('heading', { level: 2, name: '하나님의 창조' })).toBeTruthy();
    expect(screen.getByText('12월 13일 일요일 · 창세기 1:1-31')).toBeTruthy();
    expect(screen.getByText('태초에 하나님이 천지를 창조하시니라')).toBeTruthy();
  });

  it('notes the day as read once its Quiet Time is on the page, and not before or without it', async () => {
    const audio = {
      status: 'idle',
      playback: null,
      date: null,
      speed: 1,
      sleepUntil: null,
      adjustable: true,
    } as AudioView;

    await loadView({ status: 'loading', date: DAY, quietTime: null }, audio);
    const { unmount } = render(
      <QuietTimeView date={DAY} onBack={() => undefined} onOpenBible={onOpenBible} />
    );
    expect(markRead).not.toHaveBeenCalled();
    unmount();

    await loadView({ status: 'failed', date: DAY, quietTime: null }, audio);
    const failed = render(
      <QuietTimeView date={DAY} onBack={() => undefined} onOpenBible={onOpenBible} />
    );
    expect(markRead).not.toHaveBeenCalled();
    failed.unmount();

    await loadView({ status: 'ready', date: DAY, quietTime }, audio);
    render(<QuietTimeView date={DAY} onBack={() => undefined} onOpenBible={onOpenBible} />);

    expect(markRead).toHaveBeenCalledExactlyOnceWith(DAY);
  });

  it('prepares the meditation of the day once the day is read, named after its title', async () => {
    await loadView(
      { status: 'ready', date: DAY, quietTime },
      { status: 'loading', playback: null, date: DAY, speed: 1, sleepUntil: null, adjustable: true }
    );
    render(<QuietTimeView date={DAY} onBack={() => undefined} onOpenBible={onOpenBible} />);

    expect(open).toHaveBeenCalledExactlyOnceWith(DAY, '하나님의 창조');
  });

  it('goes back by its arrow', async () => {
    await loadView(
      { status: 'ready', date: DAY, quietTime },
      { status: 'idle', playback: null, date: null, speed: 1, sleepUntil: null, adjustable: true }
    );
    const onBack = vi.fn();
    render(<QuietTimeView date={DAY} onBack={onBack} onOpenBible={onOpenBible} />);

    fireEvent.click(screen.getByRole('button', { name: '뒤로' }));

    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('has the audio bar once a meditation is on its way, and not before', async () => {
    await loadView(
      { status: 'ready', date: DAY, quietTime },
      { status: 'idle', playback: null, date: null, speed: 1, sleepUntil: null, adjustable: true }
    );
    const { unmount } = render(
      <QuietTimeView date={DAY} onBack={() => undefined} onOpenBible={onOpenBible} />
    );
    expect(screen.queryByRole('button', { name: '재생' })).toBeNull();
    unmount();

    await loadView(
      { status: 'ready', date: DAY, quietTime },
      { status: 'ready', playback: ready, date: DAY, speed: 1, sleepUntil: null, adjustable: true }
    );
    render(<QuietTimeView date={DAY} onBack={() => undefined} onOpenBible={onOpenBible} />);

    fireEvent.click(screen.getByRole('button', { name: '재생' }));

    expect(toggle).toHaveBeenCalledTimes(1);
  });

  it('offers the passage in the Bible, and takes the reader to its first verse', async () => {
    await loadView(
      { status: 'ready', date: DAY, quietTime },
      { status: 'idle', playback: null, date: null, speed: 1, sleepUntil: null, adjustable: true }
    );
    render(<QuietTimeView date={DAY} onBack={() => undefined} onOpenBible={onOpenBible} />);

    fireEvent.click(screen.getByRole('button', { name: '성경에서 보기' }));

    expect(showVerse).toHaveBeenCalledExactlyOnceWith({
      bookIndex: 0,
      chapterNumber: 1,
      verseNumber: 1,
    });
    expect(onOpenBible).toHaveBeenCalledTimes(1);
  });

  it('takes the reader to the verse the passage begins with, where the API names the book as it does', async () => {
    await loadView(
      {
        status: 'ready',
        date: DAY,
        quietTime: {
          ...quietTime,
          data: { ...quietTime.data, bibleName: '창세기(Genesis)', chapter: '1:2-31' },
          bookCode: 1,
          verses: [{ chapter: 1, verse: 2, text: '땅이 혼돈하고' }],
        },
      },
      { status: 'idle', playback: null, date: null, speed: 1, sleepUntil: null, adjustable: true }
    );
    render(<QuietTimeView date={DAY} onBack={() => undefined} onOpenBible={onOpenBible} />);

    fireEvent.click(screen.getByRole('button', { name: '성경에서 보기' }));

    const place: VersePlace = { bookIndex: 0, chapterNumber: 1, verseNumber: 2 };
    expect(showVerse).toHaveBeenCalledExactlyOnceWith(place);
  });

  it('offers nothing while the Bible is not read, or has no verse the passage begins with', async () => {
    const idle = {
      status: 'idle',
      playback: null,
      date: null,
      speed: 1,
      sleepUntil: null,
      adjustable: true,
    } as AudioView;
    await loadView({ status: 'ready', date: DAY, quietTime }, idle, {
      status: 'loading',
      books: [],
      bookIndex: 0,
      chapterNumber: 1,
      verseNumber: 1,
      sought: false,
    });
    const loading = render(
      <QuietTimeView date={DAY} onBack={() => undefined} onOpenBible={onOpenBible} />
    );
    expect(screen.queryByRole('button', { name: '성경에서 보기' })).toBeNull();
    loading.unmount();

    await loadView(
      {
        status: 'ready',
        date: DAY,
        quietTime: { ...quietTime, verses: [{ chapter: 1, verse: 9, text: '없는 절' }] },
      },
      idle
    );
    render(<QuietTimeView date={DAY} onBack={() => undefined} onOpenBible={onOpenBible} />);
    expect(screen.queryByRole('button', { name: '성경에서 보기' })).toBeNull();
  });
});
