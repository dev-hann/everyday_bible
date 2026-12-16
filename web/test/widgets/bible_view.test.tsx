// @vitest-environment jsdom
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// The first render reads the Korean locale of date-fns, which takes a while the first time: longer
// than the five seconds a test has by default.
vi.setConfig({ testTimeout: 20_000 });

import type { BibleBook, VersePlace } from '../../src/model/bible';
import { indexVerses, type IndexedVerse } from '../../src/model/bible_search';
import { useNotifierState } from '../../src/provider/state_notifier';
import type { BibleState } from '../../src/provider/bible_notifier';
import { StateNotifier } from '../../src/provider/state_notifier';
import { homePath } from '../../src/utils/router';
import { tabProps } from '../helpers/tab_props';

const books = (): BibleBook[] => [
  {
    index: 'GEN',
    name: '창세기',
    chapters: [
      {
        number: 1,
        verses: [
          '태초에 하나님이 천지를 창조하시니라',
          '땅이 혼돈하고 공허하며',
          '하나님이 가라사대 빛이 있으라 하시매',
        ],
      },
    ],
  },
  {
    index: 'EXO',
    name: '출애굽기',
    chapters: [
      { number: 1, verses: [] },
      { number: 2, verses: [] },
    ],
  },
];

/** The Bible notifier as the test has it. */
class FakeBible extends StateNotifier<BibleState> {
  constructor(state: BibleState) {
    super(state);
  }
  /** Takes the reader to a verse, as the real one does when asked for one. */
  go(place: VersePlace, sought: boolean): void {
    this.state = { ...this.state, ...place, sought };
  }
}

/** The state over the Bible the test has, where nothing was pointed out. */
const stateShown = (change: Partial<BibleState> = {}): BibleState => ({
  status: 'ready',
  books: books(),
  bookIndex: 0,
  chapterNumber: 1,
  verseNumber: 1,
  sought: false,
  ...change,
});

let BibleView: typeof import('../../src/pages/bible_view').BibleView;
/** The router the page has: made anew with the page, so that both are the same instance. */
let router: typeof import('../../src/utils/router');
let bible: FakeBible;
/** The verse the notifier says the reader is on. */
let at: number;
const load = vi.fn(async () => undefined);
const showChapter = vi.fn();
const showVerse = vi.fn();
const readTo = vi.fn();
const verseIndex = vi.fn((): readonly IndexedVerse[] => indexVerses(books()));

/** The page over a Bible notifier in `state`. */
async function loadView(state: BibleState, verseAt = 1): Promise<void> {
  vi.resetModules();
  bible = new FakeBible(state);
  at = verseAt;
  showChapter.mockImplementation(() => {
    at = 1;
  });
  showVerse.mockImplementation((place: VersePlace) => {
    at = place.verseNumber;
    bible.go(place, true);
  });
  vi.doMock('../../src/provider/bible_notifier', () => ({
    useBible: () => useNotifierState(bible),
    bibleNotifier: () => ({ load, showChapter, showVerse, verseAt: () => at, readTo, verseIndex }),
  }));
  ({ BibleView } = await import('../../src/pages/bible_view'));
  router = await import('../../src/utils/router');
}

const show = () => render(<BibleView {...tabProps()} />);

describe('BibleView', () => {
  beforeEach(() => {
    Element.prototype.scrollIntoView = vi.fn();
    window.history.replaceState(null, '', '/');
  });

  afterEach(() => {
    window.history.replaceState(null, '', '/');
    showChapter.mockClear();
    showVerse.mockClear();
    readTo.mockClear();
    verseIndex.mockClear();
  });

  /**
   * Each verse 80px tall, one under the other from the top of the page, as a page of 412px has them:
   * the first at 0, the second at 80, the third at 160.
   */
  function laidOut() {
    return vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: HTMLElement
    ) {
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
  }

  it('says that the Bible is being read, and gives no way to a chapter yet', async () => {
    await loadView({
      status: 'loading',
      books: [],
      bookIndex: 0,
      chapterNumber: 1,
      verseNumber: 1,
      sought: false,
    });
    show();

    expect(screen.getByRole('heading', { level: 1, name: '성경' })).toBeTruthy();
    expect(screen.getByRole('status', { name: '불러오는 중' })).toBeTruthy();
    expect((screen.getByRole('button', { name: '성경 찾기' }) as HTMLButtonElement).disabled).toBe(
      true
    );
  });

  it('says that the Bible could not be read, and reads again when asked', async () => {
    await loadView({
      status: 'failed',
      books: [],
      bookIndex: 0,
      chapterNumber: 1,
      verseNumber: 1,
      sought: false,
    });
    show();

    expect(screen.getByRole('alert').textContent).toContain('불러오지 못했어요');
    fireEvent.click(screen.getByRole('button', { name: '다시 시도' }));

    expect(load).toHaveBeenCalledTimes(1);
  });

  it('shows the chapter in its heading, and its verses', async () => {
    await loadView(stateShown());
    show();

    expect(screen.getByRole('heading', { level: 1, name: '창세기 1장' })).toBeTruthy();
    expect(screen.getByText('태초에 하나님이 천지를 창조하시니라')).toBeTruthy();
  });

  it('opens at the top of the chapter the reader is on the first verse of', async () => {
    await loadView(stateShown());
    const laid = laidOut();
    window.scrollTo = vi.fn();

    show();

    expect(window.scrollTo).toHaveBeenLastCalledWith(0, 0);
    laid.mockRestore();
  });

  it('opens under the verse the reader was on, and tells the app where that is', async () => {
    await loadView(stateShown(), 2);
    const laid = laidOut();
    window.scrollTo = vi.fn();

    show();

    // The second verse, 80px down, lands 8px under the app bar of 56px.
    expect(window.scrollTo).toHaveBeenLastCalledWith(0, 80 - 64);
    expect(router.scrollPositionOf(homePath)).toBe(16);
    laid.mockRestore();
  });

  /** Each verse where a scroll left it: `top` is that of the verse at `at`, from what `at` says. */
  function scrolledBy(topOf: (at: number) => number) {
    return vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: HTMLElement
    ) {
      const top = topOf([...(this.parentElement?.children ?? [])].indexOf(this));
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
  }

  it('tells where the reader is as the page is scrolled: the first verse that begins under the app bar', async () => {
    await loadView(stateShown());
    show();
    // The second verse has begun above the bar; the third begins just under it.
    const scrolled = scrolledBy((at) => at * 80 - 96);

    fireEvent.scroll(window);

    expect(readTo).toHaveBeenCalledExactlyOnceWith(3);
    scrolled.mockRestore();
  });

  it('keeps to the last verse when every verse has begun above the bar', async () => {
    await loadView(stateShown());
    show();
    const scrolled = scrolledBy((at) => at * 80 - 500);

    fireEvent.scroll(window);

    expect(readTo).toHaveBeenCalledExactlyOnceWith(3);
    scrolled.mockRestore();
  });

  it('stays on the verse it came back to, which the page puts 8px under the bar', async () => {
    await loadView(stateShown(), 2);
    const laid = laidOut();
    show();
    laid.mockRestore();
    // As the page is once the second verse is put under the bar: the first above it, the third below.
    const back = scrolledBy((at) => at * 80 - 16);

    fireEvent.scroll(window);

    expect(readTo).toHaveBeenCalledExactlyOnceWith(2);
    back.mockRestore();
  });

  it('goes to the chapter picked in the sheet', async () => {
    await loadView(stateShown());
    show();

    fireEvent.click(screen.getByRole('button', { name: '성경 찾기' }));
    // The sheet opens on the chapters of 창세기: the books are one step back.
    fireEvent.click(await screen.findByRole('button', { name: '책 목록' }));
    fireEvent.click(screen.getByRole('button', { name: '출애굽기' }));
    fireEvent.click(screen.getByRole('button', { name: '출애굽기 2장' }));

    expect(showChapter).toHaveBeenCalledExactlyOnceWith(1, 2);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('follows the chapter the reader goes to', async () => {
    await loadView(stateShown());
    show();

    bible.go({ bookIndex: 1, chapterNumber: 2, verseNumber: 1 }, false);

    await waitFor(() =>
      expect(screen.getByRole('heading', { level: 1, name: '출애굽기 2장' })).toBeTruthy()
    );
  });

  it('goes to the chapter after and the one before, from its app bar', async () => {
    await loadView(stateShown());
    show();

    // 창세기 has one chapter here: the next one is the first of 출애굽기.
    expect((screen.getByRole('button', { name: '이전 장' }) as HTMLButtonElement).disabled).toBe(
      true
    );
    fireEvent.click(screen.getByRole('button', { name: '다음 장' }));

    expect(showChapter).toHaveBeenCalledExactlyOnceWith(1, 1);
  });

  it('goes to the chapter after from the end of the chapter too', async () => {
    await loadView(stateShown());
    show();

    fireEvent.click(screen.getByRole('button', { name: '다음 장: 출애굽기 1장' }));

    expect(showChapter).toHaveBeenCalledExactlyOnceWith(1, 1);
  });

  it('has no way past the last chapter', async () => {
    await loadView(stateShown({ bookIndex: 1, chapterNumber: 2 }));
    show();

    expect((screen.getByRole('button', { name: '다음 장' }) as HTMLButtonElement).disabled).toBe(
      true
    );
    expect((screen.getByRole('button', { name: '이전 장' }) as HTMLButtonElement).disabled).toBe(
      false
    );
    expect(screen.queryByRole('button', { name: /^다음 장:/ })).toBeNull();
  });

  it('has the tabs under it', async () => {
    await loadView(stateShown());
    const tabs = tabProps();
    render(<BibleView {...tabs} />);

    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));

    expect(tabs.onOpenSettings).toHaveBeenCalledTimes(1);
  });

  it('gives the sheet every verse to search the first time it is shown, and makes none before', async () => {
    await loadView(stateShown());
    show();

    expect(verseIndex).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: '성경 찾기' }));
    await screen.findByRole('dialog', { name: '성경 찾기' });

    expect(verseIndex).toHaveBeenCalledTimes(1);
  });

  it('points out the verse a search found, and goes to it', async () => {
    await loadView(stateShown());
    // The verses one under the other, 80px apart: the third begins at 160.
    const laid = laidOut();
    show();
    fireEvent.click(screen.getByRole('button', { name: '성경 찾기' }));
    fireEvent.change(await screen.findByRole('searchbox'), { target: { value: '하나님' } });
    window.scrollTo = vi.fn();

    fireEvent.click(
      await screen.findByRole('button', { name: '창세기 1:3 하나님이 가라사대 빛이 있으라 하시매' })
    );

    expect(showVerse).toHaveBeenCalledExactlyOnceWith({
      bookIndex: 0,
      chapterNumber: 1,
      verseNumber: 3,
    });
    expect(window.scrollTo).toHaveBeenLastCalledWith(0, 160 - 64);
    laid.mockRestore();
    const pointedOut = screen
      .getAllByText(/하나님/)
      .map((element) => element.closest('p.verse'))
      .filter(
        (verse): verse is HTMLElement => verse !== null && verse.classList.contains('bg-primary/15')
      );
    expect(pointedOut).toHaveLength(1);
    expect(pointedOut[0]?.textContent).toContain('하나님이 가라사대');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('points out a verse the reader was taken to before the page was shown, and only that verse', async () => {
    await loadView(stateShown({ verseNumber: 2, sought: true }));

    show();

    expect(
      screen
        .getByText(/땅이 혼돈하고/)
        .closest('p')
        ?.classList.contains('bg-primary/15')
    ).toBe(true);
    expect(
      screen
        .getByText(/태초에/)
        .closest('p')
        ?.classList.contains('bg-primary/15')
    ).toBe(false);
  });

  it('stops pointing the verse out after a moment', async () => {
    vi.useFakeTimers();
    try {
      await loadView(stateShown({ verseNumber: 2, sought: true }));
      show();

      act(() => vi.advanceTimersByTime(2500));

      expect(
        screen
          .getByText(/땅이 혼돈하고/)
          .closest('p')
          ?.classList.contains('bg-primary/15')
      ).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });
});
