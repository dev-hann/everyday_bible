import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseBible } from '../../src/model/bible';
import { indexVerses, lettersOf, searchVerses } from '../../src/model/bible_search';

/** Two books, one chapter each, as `bible.json` has them. */
const books = () =>
  parseBible({
    JHN: {
      name: '요한복음',
      chapterList: [
        {
          verseList: [
            '태초에 말씀이 계시니라 ',
            '하나님이 세상을 이처럼 사랑하사 독생자를 주셨으니',
            '사랑아 사랑하여라',
            'God is love.',
          ],
        },
      ],
    },
    '1JN': { name: '요한일서', chapterList: [{ verseList: ['하나님은 사랑이심이라'] }] },
  });

const indexed = () => indexVerses(books());

describe('lettersOf', () => {
  it('is the text itself when it is letters only', () => {
    expect(lettersOf('하나님은 사랑이심이라')).toBe('하나님은사랑이심이라');
  });

  it('lets whitespace, punctuation and letter case go', () => {
    expect(lettersOf('사랑, 그리고 평화!')).toBe('사랑그리고평화');
    expect(lettersOf('God is love.')).toBe('godislove');
    expect(lettersOf('3:16')).toBe('316');
  });

  it('is nothing for nothing', () => {
    expect(lettersOf('')).toBe('');
    expect(lettersOf('— · …')).toBe('');
  });
});

describe('indexVerses', () => {
  it('has every verse in the order of the Bible, with where it is, its text and its letters', () => {
    expect(indexed()).toEqual([
      {
        bookIndex: 0,
        chapterNumber: 1,
        verseNumber: 1,
        text: '태초에 말씀이 계시니라 ',
        letters: '태초에말씀이계시니라',
      },
      {
        bookIndex: 0,
        chapterNumber: 1,
        verseNumber: 2,
        text: '하나님이 세상을 이처럼 사랑하사 독생자를 주셨으니',
        letters: '하나님이세상을이처럼사랑하사독생자를주셨으니',
      },
      {
        bookIndex: 0,
        chapterNumber: 1,
        verseNumber: 3,
        text: '사랑아 사랑하여라',
        letters: '사랑아사랑하여라',
      },
      {
        bookIndex: 0,
        chapterNumber: 1,
        verseNumber: 4,
        text: 'God is love.',
        letters: 'godislove',
      },
      {
        bookIndex: 1,
        chapterNumber: 1,
        verseNumber: 1,
        text: '하나님은 사랑이심이라',
        letters: '하나님은사랑이심이라',
      },
    ]);
  });
});

describe('searchVerses', () => {
  it('finds a verse by its letters, whatever the spaces and the punctuation between them', () => {
    expect(searchVerses(indexed(), '세상을, 이처럼!')).toEqual([
      {
        bookIndex: 0,
        chapterNumber: 1,
        verseNumber: 2,
        text: '하나님이 세상을 이처럼 사랑하사 독생자를 주셨으니',
        // The space in the middle of what was found is in what is pointed out.
        matches: [{ from: 5, to: 12 }],
      },
    ]);
  });

  it('finds the same whatever the letter case, and keeps the text as it is written', () => {
    expect(searchVerses(indexed(), 'gOd')).toEqual([
      {
        bookIndex: 0,
        chapterNumber: 1,
        verseNumber: 4,
        text: 'God is love.',
        matches: [{ from: 0, to: 3 }],
      },
    ]);
  });

  it('points out every place what was looked for is in a verse', () => {
    const [hit] = searchVerses(indexed(), '사랑');
    expect(hit?.text).toBe('하나님이 세상을 이처럼 사랑하사 독생자를 주셨으니');
    expect(searchVerses(indexed(), '사랑하여라')[0]?.matches).toEqual([{ from: 4, to: 9 }]);
    expect(searchVerses(indexed(), '사랑')[1]).toMatchObject({
      verseNumber: 3,
      // 사랑아 사랑하여라: once at its start, once after the space.
      matches: [
        { from: 0, to: 2 },
        { from: 4, to: 6 },
      ],
    });
  });

  it('gives what it found in the order of the Bible', () => {
    const places = (found: ReturnType<typeof searchVerses>) =>
      found.map((hit) => `${hit.bookIndex}:${hit.verseNumber}`);
    expect(places(searchVerses(indexed(), '사랑'))).toEqual(['0:2', '0:3', '1:1']);
    expect(places(searchVerses(indexed(), '하나님'))).toEqual(['0:2', '1:1']);
  });

  it('looks for nothing shorter than two letters, and finds nothing that is not there', () => {
    expect(searchVerses(indexed(), '사')).toEqual([]);
    expect(searchVerses(indexed(), '   ')).toEqual([]);
    expect(searchVerses(indexed(), '없는말')).toEqual([]);
  });

  it('finds through the Bible the app ships', () => {
    const bible = indexVerses(
      parseBible(JSON.parse(readFileSync('public/data/bible.json', 'utf8')) as unknown)
    );

    expect(bible).toHaveLength(31_103);
    expect(searchVerses(bible, '하나님이 세상을 이처럼 사랑하사')).toMatchObject([
      { bookIndex: 42, chapterNumber: 3, verseNumber: 16 },
    ]);
    expect(searchVerses(bible, '여호와는 나의 목자시니')).toMatchObject([
      { bookIndex: 18, chapterNumber: 23, verseNumber: 1 },
    ]);
    expect(searchVerses(bible, '하나님')).toHaveLength(3583);
  });
});
