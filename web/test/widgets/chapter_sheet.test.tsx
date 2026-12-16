// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { BibleBook } from '../../src/model/bible';
import { indexVerses, type IndexedVerse } from '../../src/model/bible_search';
import { ChapterSheet } from '../../src/widgets/chapter_sheet';

/** Books of the Old Testament that stand in for the rest of it: one chapter, no verses. */
const fillers = (from: number, count: number): BibleBook[] =>
  Array.from({ length: count }, (_, at): BibleBook => ({
    index: `OT${from + at}`,
    name: `구약 ${from + at}권`,
    chapters: [{ number: 1, verses: [] }],
  }));

/** Genesis, Exodus, Psalms and Matthew with verses, where the Bible has them: Psalms is the 19th book. */
const books = (): BibleBook[] => [
  {
    index: 'GEN',
    name: '창세기',
    chapters: [
      {
        number: 1,
        verses: ['하나님이 천지를 창조하시니라', '땅이 혼돈하고 공허하며'],
      },
      { number: 2, verses: ['하나님이 안식하시니라'] },
    ],
  },
  {
    index: 'EXO',
    name: '출애굽기',
    chapters: [
      { number: 1, verses: ['이스라엘 자손들이 애굽에서 나왔으나 이 길로'] },
      {
        number: 2,
        verses: [
          '모세가 바로를 떠나 여호와께 나아가서',
          // With the name of a book in it: a query naming that book finds it, and the book.
          '출애굽기에서 나온 후에 시편을 노래하니라',
        ],
      },
    ],
  },
  ...fillers(3, 16),
  {
    index: 'PSA',
    name: '시편',
    chapters: [
      {
        number: 1,
        verses: Array.from({ length: 25 }, (_, at) => `여호와께서 ${at + 1}번째 말씀하셨다`),
      },
    ],
  },
  ...fillers(19, 20),
  {
    index: 'MAT',
    name: '마태복음',
    chapters: [{ number: 1, verses: ['아브라함과 다윗의 자손 예수 그리스도의 계보라'] }],
  },
];

const verses = (): IndexedVerse[] => indexVerses(books());

/** The sheet as its page shows it: open until it says it closed. */
function Harness() {
  const [open, setOpen] = useState(true);
  return (
    <ChapterSheet
      open={open}
      onClose={() => setOpen(false)}
      books={books()}
      verses={verses()}
      bookIndex={0}
      chapterNumber={1}
      onSelectChapter={onSelectChapter}
      onSelectVerse={onSelectVerse}
    />
  );
}

const onSelectChapter = vi.fn();
const onSelectVerse = vi.fn();

describe('ChapterSheet', () => {
  beforeEach(() => {
    Element.prototype.scrollIntoView = vi.fn();
    onSelectChapter.mockClear();
    onSelectVerse.mockClear();
    window.history.replaceState(null, '', '/');
  });

  afterEach(() => {
    window.history.replaceState(null, '', '/');
  });

  it('is a sheet named for what it picks', () => {
    render(<Harness />);

    expect(screen.getByRole('dialog', { name: '성경 찾기' })).toBeTruthy();
    expect(screen.getByText('창세기', { selector: 'p' })).toBeTruthy();
  });

  it('opens on the chapters of the book the reader is on', () => {
    render(<Harness />);

    expect(screen.getByRole('button', { name: '창세기 1장' })).toBeTruthy();
    expect(screen.getByRole('button', { name: '창세기 2장' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: '출애굽기 1장' })).toBeNull();
  });

  it('goes back to the books of its part of the Bible, and to the other part', () => {
    render(<Harness />);

    fireEvent.click(screen.getByRole('button', { name: '책 목록' }));
    expect(screen.getByText('성경 찾기', { selector: 'p' })).toBeTruthy();
    expect(screen.getByRole('button', { name: '창세기' })).toBeTruthy();
    expect(screen.getByRole('button', { name: '출애굽기' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: '마태복음' })).toBeNull();

    fireEvent.click(screen.getByRole('radio', { name: '신약' }));

    expect(screen.queryByRole('button', { name: '창세기' })).toBeNull();
    expect(screen.getByRole('button', { name: '마태복음' })).toBeTruthy();
  });

  it('opens the chapters of a book, and goes back to the books again', () => {
    render(<Harness />);

    fireEvent.click(screen.getByRole('button', { name: '책 목록' }));
    fireEvent.click(screen.getByRole('button', { name: '출애굽기' }));
    expect(screen.getByRole('button', { name: '출애굽기 1장' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: '책 목록' }));
    expect(screen.queryByRole('button', { name: '출애굽기 1장' })).toBeNull();
  });

  it('opens a book of one chapter by that chapter, with no list of one to choose from', async () => {
    render(<Harness />);

    fireEvent.click(screen.getByRole('button', { name: '책 목록' }));
    fireEvent.click(screen.getByRole('radio', { name: '신약' }));
    fireEvent.click(screen.getByRole('button', { name: '마태복음' }));

    expect(onSelectChapter).toHaveBeenCalledExactlyOnceWith({ bookIndex: 39, chapterNumber: 1 });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('finds a book by what is typed, in either part of the Bible', async () => {
    render(<Harness />);

    fireEvent.change(screen.getByRole('searchbox'), { target: { value: '출애' } });
    expect(await screen.findByRole('button', { name: '출애굽기' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: '창세기' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: '출애굽기' }));
    expect(screen.getByRole('button', { name: '출애굽기 2장' })).toBeTruthy();
  });

  it('finds a book by what else it is called', async () => {
    render(<Harness />);

    // The Bible the app ships names no book so, and its readers say it.
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: '창기' } });
    expect(await screen.findByRole('button', { name: '창세기' })).toBeTruthy();

    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'Genesis' } });
    expect(await screen.findByRole('button', { name: '창세기' })).toBeTruthy();
  });

  it('says when nothing is found', async () => {
    render(<Harness />);

    fireEvent.change(screen.getByRole('searchbox'), { target: { value: '모르몬경' } });

    expect((await screen.findByRole('status')).textContent).toContain('찾는 것이 없어요');
  });

  it('finds verses by what is typed, and shows them to be read down when they are few', async () => {
    render(<Harness />);

    // Spaces and punctuation are nothing to it; what was looked for is pointed out.
    fireEvent.change(screen.getByRole('searchbox'), {
      target: { value: '하나님이, 천지를 창조!' },
    });
    const found = await screen.findByRole('button', {
      name: '창세기 1:1 하나님이 천지를 창조하시니라',
    });

    expect(screen.getByText('1절', { selector: 'p' })).toBeTruthy();
    expect(found.querySelector('mark')?.textContent).toBe('하나님이 천지를 창조');
  });

  it('keeps what a query that names a book finds in the verses behind one more tap', async () => {
    render(<Harness />);

    fireEvent.change(screen.getByRole('searchbox'), { target: { value: '출애굽기' } });
    expect(await screen.findByRole('button', { name: '출애굽기' })).toBeTruthy();

    // The book is what was looked for: what the query finds in the verses is not in the way.
    expect(screen.getByRole('button', { name: '말씀 속에 1절' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /^출애굽기 2:2 / })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: '말씀 속에 1절' }));

    expect(screen.getByRole('button', { name: /^출애굽기 2:2 / })).toBeTruthy();
  });

  it('takes the reader to the verse picked, and closes', async () => {
    render(<Harness />);

    fireEvent.change(screen.getByRole('searchbox'), { target: { value: '나왔으나' } });
    fireEvent.click(
      await screen.findByRole('button', {
        name: '출애굽기 1:1 이스라엘 자손들이 애굽에서 나왔으나 이 길로',
      })
    );

    expect(onSelectVerse).toHaveBeenCalledExactlyOnceWith({
      bookIndex: 1,
      chapterNumber: 1,
      verseNumber: 1,
    });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('keeps the books of many verses found shut until one is opened', async () => {
    render(<Harness />);

    fireEvent.change(screen.getByRole('searchbox'), { target: { value: '여호와' } });
    const psalms = await screen.findByRole('button', { name: '시편 25절' });

    // Twenty-five verses in one book, and one in another: nothing is read down until asked.
    expect(psalms.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByRole('button', { name: /^시편 1:1 / })).toBeNull();

    fireEvent.click(psalms);

    expect(screen.getByRole('button', { name: /^시편 1:1 / })).toBeTruthy();
    expect(screen.getByText('26절')).toBeTruthy();
  });

  it('looks for no verse in a single letter', async () => {
    render(<Harness />);

    fireEvent.change(screen.getByRole('searchbox'), { target: { value: '시' } });
    expect(await screen.findByRole('button', { name: '시편' })).toBeTruthy();

    expect(screen.queryByText('절')).toBeNull();
    expect(screen.queryByRole('button', { name: /^시편 / })).toBeNull();
  });

  it('marks the chapter and the book the reader is on', () => {
    render(<Harness />);

    expect(screen.getByRole('button', { name: '창세기 1장' }).getAttribute('aria-current')).toBe(
      'true'
    );
    expect(
      screen.getByRole('button', { name: '창세기 2장' }).getAttribute('aria-current')
    ).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: '책 목록' }));
    expect(screen.getByRole('button', { name: '창세기' }).getAttribute('aria-current')).toBe(
      'true'
    );
    expect(
      screen.getByRole('button', { name: '출애굽기' }).getAttribute('aria-current')
    ).toBeNull();
    // The book the reader is on is brought into view.
    expect(Element.prototype.scrollIntoView).toHaveBeenCalledWith({ block: 'center' });
  });

  it('chooses a chapter for the reader, and closes', async () => {
    render(<Harness />);

    fireEvent.click(screen.getByRole('button', { name: '창세기 2장' }));

    expect(onSelectChapter).toHaveBeenCalledExactlyOnceWith({ bookIndex: 0, chapterNumber: 2 });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('closes by its own button, choosing nothing', async () => {
    render(<Harness />);

    fireEvent.click(screen.getByRole('button', { name: '닫기' }));

    expect(onSelectChapter).not.toHaveBeenCalled();
    expect(onSelectVerse).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
});
