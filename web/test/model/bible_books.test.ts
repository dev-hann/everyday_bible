import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseBible } from '../../src/model/bible';
import {
  ALSO_CALLED,
  bookIsFound,
  bookIsNamed,
  bookOfPassage,
  findBooks,
} from '../../src/model/bible_books';

const books = () =>
  parseBible({
    SNG: { name: '아가', chapterList: [{ verseList: ['노래 중의 노래 곧 솔로몬의 노래'] }] },
    '1CO': {
      name: '고린도전서',
      chapterList: [{ verseList: ['바울은 하나님의 뜻으로 부르심을 입은 그리스도 예수의 사도라'] }],
    },
    '1JN': {
      name: '요한일서',
      chapterList: [{ verseList: ['태초부터 있는 생명의 말씀에 관하여'] }],
    },
    JHN: { name: '요한복음', chapterList: [{ verseList: ['태초에 말씀이 계시니라'] }] },
  });

describe('bookIsFound', () => {
  it('is found by its name, and by a part of it', () => {
    expect(bookIsFound(books()[1]!, '고린도전서')).toBe(true);
    expect(bookIsFound(books()[1]!, '고린도')).toBe(true);
  });

  it('is found by what else it is called: a name it is not named by here, a short name, its name in English', () => {
    // The Bible names it 아가; its readers say 아가서.
    expect(bookIsFound(books()[0]!, '아가서')).toBe(true);
    expect(bookIsFound(books()[1]!, '고전')).toBe(true);
    expect(bookIsFound(books()[2]!, '요한1서')).toBe(true);
    expect(bookIsFound(books()[3]!, 'john')).toBe(true);
    expect(bookIsFound(books()[3]!, 'JOHN')).toBe(true);
  });

  it('is found by nothing said, and is not found by what is not a name of it', () => {
    expect(bookIsFound(books()[0]!, '  ')).toBe(true);
    expect(bookIsFound(books()[0]!, '요한')).toBe(false);
    expect(bookIsFound(books()[0]!, 'explorer')).toBe(false);
  });
});

describe('findBooks', () => {
  it('gives the books found in the order of the Bible, with where they are', () => {
    expect(findBooks(books(), '요한')).toEqual([
      { book: books()[2], index: 2 },
      { book: books()[3], index: 3 },
    ]);
  });
});

describe('ALSO_CALLED', () => {
  it('has the books of the Bible the app ships, each once, and nothing else', () => {
    const shipped = Object.keys(
      JSON.parse(readFileSync('public/data/bible.json', 'utf8')) as object
    );

    expect(Object.keys(ALSO_CALLED).sort()).toEqual(shipped.sort());
    for (const names of Object.values(ALSO_CALLED)) {
      expect(names.length).toBeGreaterThan(0);
      expect(names.every((name) => name.trim() !== '')).toBe(true);
    }
  });
});

describe('bookOfPassage', () => {
  it('is the book the API names, in Korean, or in English where the Bible names it otherwise', () => {
    // The Bible the app ships names it 요한일서; the API says 요한1서(1 John).
    expect(bookOfPassage(books(), '요한1서(1 John)', 99, 1)).toBe(2);
    expect(bookOfPassage(books(), '요한복음(John)', null, 1)).toBe(3);
    expect(bookOfPassage(books(), '아가(Song of Solomon)', null, 1)).toBe(0);
    expect(bookOfPassage(books(), '고린도전서', null, 1)).toBe(1);
  });

  it('is the book the API numbers where it names none the Bible has, and nothing for neither', () => {
    expect(bookOfPassage(books(), '어떤 책(Some Book)', 4, 1)).toBe(3);

    // Every book here has one chapter: a passage in a second chapter is in none of them.
    expect(bookOfPassage(books(), '어떤 책(Some Book)', 4, 2)).toBeNull();
    expect(bookOfPassage(books(), '어떤 책(Some Book)', null, 1)).toBeNull();
    expect(bookOfPassage(books(), '어떤 책(Some Book)', 99, 1)).toBeNull();
  });
});

describe('bookIsNamed', () => {
  it('is so for a name whole, the book’s own or another, in any letter case', () => {
    expect(bookIsNamed(books()[0]!, '아가')).toBe(true);
    // The Bible names it 아가; its readers say 아가서.
    expect(bookIsNamed(books()[0]!, '아가서')).toBe(true);
    expect(bookIsNamed(books()[1]!, '고전')).toBe(true);
    expect(bookIsNamed(books()[3]!, ' JOHN ')).toBe(true);
  });

  it('is not so for a part of a name, for another book’s name, or for nothing said', () => {
    expect(bookIsNamed(books()[1]!, '고린도')).toBe(false);
    expect(bookIsNamed(books()[2]!, '고전')).toBe(false);
    expect(bookIsNamed(books()[0]!, '   ')).toBe(false);
  });
});
