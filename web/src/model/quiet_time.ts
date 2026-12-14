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

/** A day's Quiet Time: what the dashboard shows, and the passage. */
export interface QuietTime {
  data: QuietTimeData;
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
