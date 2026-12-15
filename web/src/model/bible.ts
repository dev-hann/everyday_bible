import { ParseFailure } from './failures';

/** One chapter of a book of the Bible: its verses, in order. */
export interface BibleChapter {
  /** 1-based, within the book. */
  number: number;
  verses: string[];
}

/** A book of the Bible, as `bible.json` has it. */
export interface BibleBook {
  /** The key of the book in the file: `GEN`, `EXO`, ... */
  index: string;
  name: string;
  chapters: BibleChapter[];
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isTexts = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((verse) => typeof verse === 'string');

/** The books in `bible.json`, in its order. A ParseFailure when the file is not what the app ships. */
export function parseBible(json: unknown): BibleBook[] {
  if (!isRecord(json)) throw new ParseFailure('성경 데이터를 읽을 수 없습니다');
  const books: BibleBook[] = [];
  for (const [index, value] of Object.entries(json)) {
    if (!isRecord(value) || typeof value.name !== 'string' || !Array.isArray(value.chapterList)) {
      throw new ParseFailure(`성경 ${index}권의 데이터를 읽을 수 없습니다`);
    }
    const chapters: BibleChapter[] = [];
    for (const [at, chapter] of value.chapterList.entries()) {
      if (!isRecord(chapter) || !isTexts(chapter.verseList)) {
        throw new ParseFailure(`성경 ${index}권 ${at + 1}장의 데이터를 읽을 수 없습니다`);
      }
      chapters.push({ number: at + 1, verses: chapter.verseList });
    }
    books.push({ index, name: value.name, chapters });
  }
  if (books.length === 0) throw new ParseFailure('성경 데이터에 책이 없습니다');
  return books;
}

/** Where a chapter is in the Bible: the index of its book among the books, and the number of the chapter in it. */
export interface ChapterPlace {
  bookIndex: number;
  chapterNumber: number;
}

/** Where a verse is in the Bible: its chapter, and the number of the verse in it. */
export interface VersePlace extends ChapterPlace {
  verseNumber: number;
}

/** The chapter before `place`: the one before it in its book, or the last of the book before. Null at the first chapter. */
export function chapterBefore(
  books: readonly BibleBook[],
  place: ChapterPlace
): ChapterPlace | null {
  if (place.chapterNumber > 1)
    return { bookIndex: place.bookIndex, chapterNumber: place.chapterNumber - 1 };
  if (place.bookIndex === 0) return null;
  const bookBefore = books[place.bookIndex - 1];
  return bookBefore === undefined
    ? null
    : { bookIndex: place.bookIndex - 1, chapterNumber: bookBefore.chapters.length };
}

/** The chapter after `place`: the one after it in its book, or the first of the book after. Null at the last chapter. */
export function chapterAfter(
  books: readonly BibleBook[],
  place: ChapterPlace
): ChapterPlace | null {
  const book = books[place.bookIndex];
  if (book !== undefined && place.chapterNumber < book.chapters.length) {
    return { bookIndex: place.bookIndex, chapterNumber: place.chapterNumber + 1 };
  }
  return place.bookIndex < books.length - 1
    ? { bookIndex: place.bookIndex + 1, chapterNumber: 1 }
    : null;
}

/** How many books the Old Testament has, in the order of the Bible: the books before them are its first 39. */
export const oldTestamentBooks = 39;

/** The part of the Bible the book at `bookIndex` belongs to, as the reader knows the two. */
export function testamentOf(bookIndex: number): '구약' | '신약' {
  return bookIndex < oldTestamentBooks ? '구약' : '신약';
}
