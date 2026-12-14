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
