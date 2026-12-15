import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { chapterAfter, chapterBefore, parseBible, testamentOf } from '../../src/model/bible';
import { ParseFailure } from '../../src/model/failures';

/** Genesis as `bible.json` has it, two chapters of it. */
const genesis = () => ({
  GEN: {
    name: '창세기',
    chapterList: [
      { verseList: ['태초에 하나님이 천지를 창조하시니라', '땅이 혼돈하고 공허하며'] },
      { verseList: ['이런 것이 하늘과 땅과 그 만물이 완성되니라'] },
    ],
  },
});

describe('parseBible', () => {
  it('reads the key, the name and the chapters of a book', () => {
    const [book] = parseBible(genesis());

    expect(book.index).toBe('GEN');
    expect(book.name).toBe('창세기');
    expect(book.chapters).toHaveLength(2);
  });

  it('numbers the chapters from 1, in order', () => {
    const [book] = parseBible(genesis());

    expect(book.chapters.map((chapter) => chapter.number)).toEqual([1, 2]);
  });

  it('keeps the verses of each chapter in order', () => {
    const [book] = parseBible(genesis());

    expect(book.chapters[0].verses).toEqual([
      '태초에 하나님이 천지를 창조하시니라',
      '땅이 혼돈하고 공허하며',
    ]);
    expect(book.chapters[1].verses).toEqual(['이런 것이 하늘과 땅과 그 만물이 완성되니라']);
  });

  it('reads a book without chapters as one with none', () => {
    const [book] = parseBible({ GEN: { name: '창세기', chapterList: [] } });

    expect(book.chapters).toEqual([]);
  });

  it('keeps the books in the order of the file', () => {
    const books = parseBible({ ...genesis(), EXO: { name: '출애굽기', chapterList: [] } });

    expect(books.map((book) => book.index)).toEqual(['GEN', 'EXO']);
  });

  it('refuses a book that has no name', () => {
    expect(() => parseBible({ GEN: { chapterList: [] } })).toThrow(ParseFailure);
  });

  it('refuses a book that has no chapters', () => {
    expect(() => parseBible({ GEN: { name: '창세기' } })).toThrow(ParseFailure);
  });

  it('refuses a chapter whose verses are not all text', () => {
    expect(() =>
      parseBible({ GEN: { name: '창세기', chapterList: [{ verseList: ['빛', 1] }] } })
    ).toThrow(ParseFailure);
  });

  it('refuses what is not an object, and an object without a book', () => {
    expect(() => parseBible([])).toThrow(ParseFailure);
    expect(() => parseBible(null)).toThrow(ParseFailure);
    expect(() => parseBible({})).toThrow(ParseFailure);
  });

  it('reads the Bible the app ships, as the Flutter app did', () => {
    const json: unknown = JSON.parse(readFileSync('public/data/bible.json', 'utf8'));
    const books = parseBible(json);

    // 66 books; Genesis has 50 chapters, Revelation 22.
    expect(books).toHaveLength(66);
    expect(books[0]).toMatchObject({ index: 'GEN', name: '창세기' });
    expect(books[0].chapters).toHaveLength(50);
    expect(books.at(-1)).toMatchObject({ index: 'REV', name: '요한계시록' });
    expect(books.at(-1)?.chapters).toHaveLength(22);
    expect(books[0].chapters[0].verses[0].trim()).toBe('태초에 하나님이 천지를 창조하시니라');
  });
});

describe('chapterBefore', () => {
  const bible = parseBible({
    ...genesis(),
    EXO: { name: '출애굽기', chapterList: [{ verseList: [] }] },
  });

  it('is the chapter before, in the same book', () => {
    expect(chapterBefore(bible, { bookIndex: 0, chapterNumber: 2 })).toEqual({
      bookIndex: 0,
      chapterNumber: 1,
    });
  });

  it('is the last chapter of the book before, at the first of a book', () => {
    expect(chapterBefore(bible, { bookIndex: 1, chapterNumber: 1 })).toEqual({
      bookIndex: 0,
      chapterNumber: 2,
    });
  });

  it('is nothing at the first chapter of the Bible', () => {
    expect(chapterBefore(bible, { bookIndex: 0, chapterNumber: 1 })).toBeNull();
  });
});

describe('chapterAfter', () => {
  const bible = parseBible({
    ...genesis(),
    EXO: { name: '출애굽기', chapterList: [{ verseList: [] }] },
  });

  it('is the chapter after, in the same book', () => {
    expect(chapterAfter(bible, { bookIndex: 0, chapterNumber: 1 })).toEqual({
      bookIndex: 0,
      chapterNumber: 2,
    });
  });

  it('is the first chapter of the book after, at the last of a book', () => {
    expect(chapterAfter(bible, { bookIndex: 0, chapterNumber: 2 })).toEqual({
      bookIndex: 1,
      chapterNumber: 1,
    });
  });

  it('is nothing at the last chapter of the Bible', () => {
    expect(chapterAfter(bible, { bookIndex: 1, chapterNumber: 1 })).toBeNull();
  });
});

describe('testamentOf', () => {
  it('tells the Old Testament from the New by where a book is', () => {
    expect(testamentOf(0)).toBe('구약');
    expect(testamentOf(38)).toBe('구약');
    expect(testamentOf(39)).toBe('신약');
    expect(testamentOf(65)).toBe('신약');
  });
});
