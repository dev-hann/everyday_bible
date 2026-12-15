// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { BibleBook } from '../../src/model/bible';
import { ChapterSheet } from '../../src/widgets/chapter_sheet';

/** The Old Testament as the Bible numbers its books — 39, of which two are named here — and one book of the New. */
const books = (): BibleBook[] => [
  {
    index: 'GEN',
    name: '창세기',
    chapters: [
      { number: 1, verses: [] },
      { number: 2, verses: [] },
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
  ...Array.from({ length: 37 }, (_, at): BibleBook => ({
    index: `OT${at + 3}`,
    name: `구약 ${at + 3}권`,
    chapters: [{ number: 1, verses: [] }],
  })),
  { index: 'MAT', name: '마태복음', chapters: [{ number: 1, verses: [] }] },
];

/** The sheet as its page shows it: open until it says it closed. */
function Harness() {
  const [open, setOpen] = useState(true);
  return (
    <ChapterSheet
      open={open}
      onClose={() => setOpen(false)}
      books={books()}
      bookIndex={0}
      chapterNumber={1}
      onSelect={onSelect}
    />
  );
}

const onSelect = vi.fn();

describe('ChapterSheet', () => {
  beforeEach(() => {
    Element.prototype.scrollIntoView = vi.fn();
    onSelect.mockClear();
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

  it('finds a book by what is typed, in either part of the Bible', () => {
    render(<Harness />);

    fireEvent.change(screen.getByRole('searchbox'), { target: { value: '마태' } });

    expect(screen.queryByRole('button', { name: '창세기' })).toBeNull();
    expect(screen.getByRole('button', { name: '마태복음' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: '마태복음' }));
    expect(screen.getByRole('button', { name: '마태복음 1장' })).toBeTruthy();
  });

  it('says when no book is found', () => {
    render(<Harness />);

    fireEvent.change(screen.getByRole('searchbox'), { target: { value: '모르몬' } });

    expect(screen.getByRole('status').textContent).toContain('찾는 책이 없어요');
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
  });

  it('chooses a chapter for the reader, and closes', async () => {
    render(<Harness />);

    fireEvent.click(screen.getByRole('button', { name: '창세기 2장' }));

    expect(onSelect).toHaveBeenCalledExactlyOnceWith(0, 2);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('closes by its own button, choosing nothing', async () => {
    render(<Harness />);

    fireEvent.click(screen.getByRole('button', { name: '닫기' }));

    expect(onSelect).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
});
