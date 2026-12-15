import { describe, expect, it } from 'vitest';
import type { BibleBook } from '../../src/model/bible';
import { parseBiblePlace, versePlaceIn } from '../../src/model/bible_place';

const books = (): BibleBook[] => [
  {
    index: 'GEN',
    name: '창세기',
    chapters: [{ number: 1, verses: ['태초에', '땅이'] }],
  },
];

describe('parseBiblePlace', () => {
  it('reads the place that was kept', () => {
    expect(parseBiblePlace({ book: 'GEN', chapter: 3, verse: 16 })).toEqual({
      book: 'GEN',
      chapter: 3,
      verse: 16,
    });
  });

  it('reads nothing into what is not a place', () => {
    expect(parseBiblePlace(null)).toBeNull();
    expect(parseBiblePlace('GEN')).toBeNull();
    expect(parseBiblePlace({ chapter: 3, verse: 16 })).toBeNull();
    expect(parseBiblePlace({ book: '', chapter: 3, verse: 16 })).toBeNull();
    expect(parseBiblePlace({ book: 'GEN', chapter: '3', verse: 16 })).toBeNull();
    expect(parseBiblePlace({ book: 'GEN', chapter: 0, verse: 16 })).toBeNull();
    expect(parseBiblePlace({ book: 'GEN', chapter: 3, verse: 1.5 })).toBeNull();
  });
});

describe('versePlaceIn', () => {
  it('is where the place is among the books', () => {
    expect(versePlaceIn(books(), { book: 'GEN', chapter: 1, verse: 2 })).toEqual({
      bookIndex: 0,
      chapterNumber: 1,
      verseNumber: 2,
    });
  });

  it('is nowhere for a book, a chapter or a verse the Bible does not have', () => {
    expect(versePlaceIn(books(), { book: 'EXO', chapter: 1, verse: 1 })).toBeNull();
    expect(versePlaceIn(books(), { book: 'GEN', chapter: 2, verse: 1 })).toBeNull();
    expect(versePlaceIn(books(), { book: 'GEN', chapter: 1, verse: 3 })).toBeNull();
    expect(versePlaceIn(books(), { book: 'GEN', chapter: 1, verse: 0 })).toBeNull();
  });
});
