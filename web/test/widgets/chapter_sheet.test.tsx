// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { BibleBook } from '../../src/model/bible';
import { ChapterSheet } from '../../src/widgets/chapter_sheet';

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

  it('is a sheet named for what it picks, with every book', () => {
    render(<Harness />);

    expect(screen.getByRole('dialog', { name: '성경 찾기' })).toBeTruthy();
    expect(screen.getByRole('button', { name: '창세기' })).toBeTruthy();
    expect(screen.getByRole('button', { name: '출애굽기' })).toBeTruthy();
    expect(screen.getByRole('button', { name: '마태복음' })).toBeTruthy();
  });

  it('opens with the chapters of the book the reader is on, and the others closed', () => {
    render(<Harness />);

    expect(screen.getByRole('button', { name: '창세기' }).getAttribute('aria-expanded')).toBe(
      'true'
    );
    expect(screen.getByRole('button', { name: '창세기 2장' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: '출애굽기 1장' })).toBeNull();
  });

  it('opens the chapters of another book, and closes them again', () => {
    render(<Harness />);

    fireEvent.click(screen.getByRole('button', { name: '출애굽기' }));
    expect(screen.getByRole('button', { name: '출애굽기 1장' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: '출애굽기' }));
    expect(screen.queryByRole('button', { name: '출애굽기 1장' })).toBeNull();
  });

  it('finds a book by what is typed, with its chapters open', () => {
    render(<Harness />);

    fireEvent.change(screen.getByRole('searchbox'), { target: { value: '마태' } });

    expect(screen.queryByRole('button', { name: '창세기' })).toBeNull();
    expect(screen.getByRole('button', { name: '마태복음 1장' })).toBeTruthy();
  });

  it('says when no book is found', () => {
    render(<Harness />);

    fireEvent.change(screen.getByRole('searchbox'), { target: { value: '모르몬' } });

    expect(screen.getByRole('status').textContent).toContain('찾는 책이 없어요');
  });

  it('marks the chapter the reader is on', () => {
    render(<Harness />);

    expect(screen.getByRole('button', { name: '창세기 1장' }).getAttribute('aria-current')).toBe(
      'true'
    );
    expect(
      screen.getByRole('button', { name: '창세기 2장' }).getAttribute('aria-current')
    ).toBeNull();
  });

  it('chooses a chapter for the reader, and closes', async () => {
    render(<Harness />);

    fireEvent.click(screen.getByRole('button', { name: '창세기 2장' }));

    expect(onSelect).toHaveBeenCalledExactlyOnceWith(0, 2);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
});
