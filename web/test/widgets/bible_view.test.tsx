// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// The first render reads the Korean locale of date-fns, which takes a while the first time: longer
// than the five seconds a test has by default.
vi.setConfig({ testTimeout: 20_000 });

import type { BibleBook } from '../../src/model/bible';
import { useNotifierState } from '../../src/provider/state_notifier';
import type { BibleState } from '../../src/provider/bible_notifier';
import { StateNotifier } from '../../src/provider/state_notifier';
import { tabProps } from '../helpers/tab_props';

const books = (): BibleBook[] => [
  {
    index: 'GEN',
    name: '창세기',
    chapters: [{ number: 1, verses: ['태초에 하나님이 천지를 창조하시니라'] }],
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
  go(bookIndex: number, chapterNumber: number): void {
    this.state = { ...this.state, bookIndex, chapterNumber };
  }
}

let BibleView: typeof import('../../src/pages/bible_view').BibleView;
let bible: FakeBible;
const load = vi.fn(async () => undefined);
const showChapter = vi.fn();

/** The page over a Bible notifier in `state`. */
async function loadView(state: BibleState): Promise<void> {
  vi.resetModules();
  bible = new FakeBible(state);
  vi.doMock('../../src/provider/bible_notifier', () => ({
    useBible: () => useNotifierState(bible),
    bibleNotifier: () => ({ load, showChapter }),
  }));
  ({ BibleView } = await import('../../src/pages/bible_view'));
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
  });

  it('says that the Bible is being read, and gives no way to a chapter yet', async () => {
    await loadView({ status: 'loading', books: [], bookIndex: 0, chapterNumber: 1 });
    show();

    expect(screen.getByRole('heading', { level: 1, name: '성경' })).toBeTruthy();
    expect(screen.getByRole('status', { name: '불러오는 중' })).toBeTruthy();
    expect((screen.getByRole('button', { name: '성경 찾기' }) as HTMLButtonElement).disabled).toBe(
      true
    );
  });

  it('says that the Bible could not be read, and reads again when asked', async () => {
    await loadView({ status: 'failed', books: [], bookIndex: 0, chapterNumber: 1 });
    show();

    expect(screen.getByRole('alert').textContent).toContain('불러오지 못했어요');
    fireEvent.click(screen.getByRole('button', { name: '다시 시도' }));

    expect(load).toHaveBeenCalledTimes(1);
  });

  it('shows the chapter in its heading, and its verses', async () => {
    await loadView({ status: 'ready', books: books(), bookIndex: 0, chapterNumber: 1 });
    show();

    expect(screen.getByRole('heading', { level: 1, name: '창세기 1장' })).toBeTruthy();
    expect(screen.getByText('태초에 하나님이 천지를 창조하시니라')).toBeTruthy();
  });

  it('goes to the chapter picked in the sheet', async () => {
    await loadView({ status: 'ready', books: books(), bookIndex: 0, chapterNumber: 1 });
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
    await loadView({ status: 'ready', books: books(), bookIndex: 0, chapterNumber: 1 });
    show();

    bible.go(1, 2);

    await waitFor(() =>
      expect(screen.getByRole('heading', { level: 1, name: '출애굽기 2장' })).toBeTruthy()
    );
  });

  it('goes to the chapter after and the one before, from its app bar', async () => {
    await loadView({ status: 'ready', books: books(), bookIndex: 0, chapterNumber: 1 });
    show();

    // 창세기 has one chapter here: the next one is the first of 출애굽기.
    expect((screen.getByRole('button', { name: '이전 장' }) as HTMLButtonElement).disabled).toBe(
      true
    );
    fireEvent.click(screen.getByRole('button', { name: '다음 장' }));

    expect(showChapter).toHaveBeenCalledExactlyOnceWith(1, 1);
  });

  it('has no way past the last chapter', async () => {
    await loadView({ status: 'ready', books: books(), bookIndex: 1, chapterNumber: 2 });
    show();

    expect((screen.getByRole('button', { name: '다음 장' }) as HTMLButtonElement).disabled).toBe(
      true
    );
    expect((screen.getByRole('button', { name: '이전 장' }) as HTMLButtonElement).disabled).toBe(
      false
    );
  });

  it('has the tabs under it', async () => {
    await loadView({ status: 'ready', books: books(), bookIndex: 0, chapterNumber: 1 });
    const tabs = tabProps();
    render(<BibleView {...tabs} />);

    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));

    expect(tabs.onOpenSettings).toHaveBeenCalledTimes(1);
  });
});
