import type { BibleBook, VersePlace } from './bible';
import { bookOfPassage } from './bible_books';
import { ParseFailure } from './failures';

/** What the dashboard shows of one day's Quiet Time. */
export interface QuietTimeData {
  /** The kind of Quiet Time the API serves: `QT1`. */
  type: string;
  /** The day, as `2026-12-13`. */
  date: string;
  /** The book of the day's passage, as the API names it: `이사야(Isaiah)`. */
  bibleName: string;
  /** The passage: `49:14 - 50:3`. */
  chapter: string;
  title: string;
  /** A line or two under the title. Empty when the day has none. */
  summary: string;
}

/** One verse of the day's passage. */
export interface QuietTimeVerse {
  chapter: number;
  verse: number;
  text: string;
}

/** A day's Quiet Time: what the dashboard shows, the passage, and the book the passage is in as the API numbers it. */
export interface QuietTime {
  data: QuietTimeData;
  /** The book of the passage as the API numbers the books (1 is 창세기), when its answer says. Null when it says nothing, or nothing that is a number. */
  bookCode: number | null;
  verses: QuietTimeVerse[];
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isNumber = (value: unknown): value is number => typeof value === 'number';

function text(json: Record<string, unknown>, key: string): string {
  const value = json[key];
  if (typeof value !== 'string') throw new ParseFailure(`큐티에 ${key}이(가) 없습니다`);
  return value;
}

/** The day's data out of the answer of `BodyMatterDetail`. */
export function parseQuietTimeData(json: unknown): QuietTimeData {
  if (!isRecord(json)) throw new ParseFailure('큐티 데이터를 읽을 수 없습니다');
  // The day as `2026-12-13T00:00:00`, or as `2026-12-13`.
  const date = text(json, 'Base_de').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new ParseFailure('큐티 데이터에 날짜가 없습니다');
  return {
    type: text(json, 'Qt_ty'),
    date,
    bibleName: text(json, 'Bible_name'),
    chapter: text(json, 'Bible_chapter'),
    title: text(json, 'Qt_sj'),
    // A day may come without a summary.
    summary: typeof json.Qt_Brf === 'string' ? json.Qt_Brf : '',
  };
}

/** The passage of the day out of the answer of `BodyBible`. */
export function parseQuietTimeVerses(json: unknown): QuietTimeVerse[] {
  if (!Array.isArray(json)) throw new ParseFailure('큐티 본문을 읽을 수 없습니다');
  return json.map((entry: unknown, at: number) => {
    if (!isRecord(entry) || !isNumber(entry.Chapter) || !isNumber(entry.Verse)) {
      throw new ParseFailure(`큐티 본문의 ${at + 1}절을 읽을 수 없습니다`);
    }
    return { chapter: entry.Chapter, verse: entry.Verse, text: text(entry, 'Bible_Cn') };
  });
}

/** The book of the passage as the API numbers it, out of the answer of `BodyBible`: that of its first verse. */
export function bookCodeOf(json: unknown): number | null {
  const first = Array.isArray(json) ? json[0] : undefined;
  const code = isRecord(first) ? first.Bible_Code : undefined;
  return isNumber(code) && Number.isInteger(code) && code >= 1 ? code : null;
}

/**
 * Where the passage of `quietTime` begins in the Bible, for the reader to be taken there.
 * Null while the Bible has no book the passage is in, or no verse the passage begins with.
 */
export function passageStart(books: readonly BibleBook[], quietTime: QuietTime): VersePlace | null {
  const first = quietTime.verses[0];
  if (first === undefined) return null;
  const bookIndex = bookOfPassage(
    books,
    quietTime.data.bibleName,
    quietTime.bookCode,
    first.chapter
  );
  if (bookIndex === null) return null;
  const chapter = books[bookIndex]?.chapters[first.chapter - 1];
  if (chapter === undefined || first.verse < 1 || first.verse > chapter.verses.length) return null;
  return { bookIndex, chapterNumber: first.chapter, verseNumber: first.verse };
}
