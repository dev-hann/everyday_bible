// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { BibleBook } from '../../src/model/bible';
import type { TextRange, VerseHit } from '../../src/model/bible_search';
import { VerseSearchResults } from '../../src/widgets/verse_search_results';

const books = (): BibleBook[] => [
  { index: 'GEN', name: '창세기', chapters: [] },
  { index: 'PSA', name: '시편', chapters: [] },
];

const hit = (
  bookIndex: number,
  verseNumber: number,
  text: string,
  matches: readonly TextRange[]
): VerseHit => ({ bookIndex, chapterNumber: 1, verseNumber, text, matches });

const loves = hit(0, 1, '사랑아 사랑하여라', [
  { from: 0, to: 2 },
  { from: 4, to: 6 },
]);

/** What is pointed out in the verses shown, in their order. */
const pointedOut = (container: HTMLElement): (string | null)[] =>
  [...container.querySelectorAll('mark')].map((mark) => mark.textContent);

describe('VerseSearchResults', () => {
  it('reads down every verse found when they are few: how many, where each is, and what was looked for pointed out', () => {
    const { container } = render(
      <VerseSearchResults books={books()} hits={[loves]} onPick={vi.fn()} />
    );

    expect(screen.getByText('1절', { selector: 'p' })).toBeTruthy();
    expect(screen.getByText('창세기 1:1')).toBeTruthy();
    expect(pointedOut(container)).toEqual(['사랑', '사랑']);
  });

  it('keeps the books of many shut until one is opened, and shuts it again', () => {
    const many = Array.from({ length: 21 }, (_, at) =>
      hit(0, at + 1, `여호와께서 ${at + 1}번째`, [{ from: 0, to: 3 }])
    );
    render(
      <VerseSearchResults
        books={books()}
        hits={[...many, hit(1, 1, '여호와는', [{ from: 0, to: 3 }])]}
        onPick={vi.fn()}
      />
    );
    const genesis = screen.getByRole('button', { name: '창세기 21절' });

    expect(screen.getByText('22절')).toBeTruthy();
    expect(genesis.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByRole('button', { name: /^창세기 1:1 / })).toBeNull();

    fireEvent.click(genesis);
    expect(screen.getByRole('button', { name: /^창세기 1:1 / })).toBeTruthy();
    expect(screen.getByRole('button', { name: '시편 1절' })).toBeTruthy();

    fireEvent.click(genesis);
    expect(screen.queryByRole('button', { name: /^창세기 1:1 / })).toBeNull();
  });

  it('points out what was looked for wherever it is, and leaves one found inside another to it', () => {
    const { container } = render(
      <VerseSearchResults
        books={books()}
        hits={[
          hit(0, 1, '하나님은 사랑이심이라', [
            { from: 0, to: 3 },
            { from: 5, to: 7 },
            // Inside the second, and so left to it.
            { from: 5, to: 6 },
          ]),
        ]}
        onPick={vi.fn()}
      />
    );

    expect(pointedOut(container)).toEqual(['하나님', '사랑']);
  });

  it('names each verse as it reads, wherever what was looked for is in it', () => {
    render(<VerseSearchResults books={books()} hits={[loves]} onPick={vi.fn()} />);

    expect(screen.getByRole('button', { name: '창세기 1:1 사랑아 사랑하여라' })).toBeTruthy();
  });

  it('takes the reader to the verse picked, and to nothing else of what was found', () => {
    const onPick = vi.fn();
    render(<VerseSearchResults books={books()} hits={[loves]} onPick={onPick} />);

    fireEvent.click(screen.getByRole('button', { name: '창세기 1:1 사랑아 사랑하여라' }));

    expect(onPick).toHaveBeenCalledExactlyOnceWith({
      bookIndex: 0,
      chapterNumber: 1,
      verseNumber: 1,
    });
  });
});
