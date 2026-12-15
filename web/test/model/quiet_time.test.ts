import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { BibleBook } from '../../src/model/bible';
import { ParseFailure } from '../../src/model/failures';
import {
  bookCodeOf,
  parseQuietTimeData,
  parseQuietTimeVerses,
  passageStart,
  type QuietTime,
} from '../../src/model/quiet_time';

/** A day's data, with the fields the Flutter app read. */
const day = () => ({
  Qt_id: 'QT-0000046637',
  Qt_ty: 'QT1',
  Qt_cd: null,
  Base_de: '2026-10-25',
  Date_name: null,
  Bible_name: '창세기',
  Bible_chapter: '1:1-31',
  Qt_sj: '하나님의 창조',
  Qt_Brf: '말씀을 요약한 줄',
});

const verse = () => ({ Chapter: 1, Verse: 3, Bible_Cn: '하나님이 가라사대 빛이 있으라 하시니라' });

describe('parseQuietTimeData', () => {
  it('reads a day', () => {
    expect(parseQuietTimeData(day())).toEqual({
      type: 'QT1',
      date: '2026-10-25',
      bibleName: '창세기',
      chapter: '1:1-31',
      title: '하나님의 창조',
      summary: '말씀을 요약한 줄',
    });
  });

  it('reads the day out of a date with a time on it', () => {
    expect(parseQuietTimeData({ ...day(), Base_de: '2026-10-25T00:00:00' }).date).toBe(
      '2026-10-25'
    );
  });

  it('reads a day without a summary as one with none', () => {
    // As the API answered a QT2 day: Qt_Brf null.
    expect(parseQuietTimeData({ ...day(), Qt_Brf: null }).summary).toBe('');
  });

  it.each(['Qt_ty', 'Base_de', 'Bible_name', 'Bible_chapter', 'Qt_sj'])(
    'refuses a day without %s',
    (key) => {
      const without = { ...day() } as Record<string, unknown>;
      delete without[key];
      expect(() => parseQuietTimeData(without)).toThrow(ParseFailure);
    }
  );

  it('refuses a day whose date is not one', () => {
    expect(() => parseQuietTimeData({ ...day(), Base_de: '어제' })).toThrow(ParseFailure);
  });

  it('refuses what is not a day', () => {
    expect(() => parseQuietTimeData(null)).toThrow(ParseFailure);
    expect(() => parseQuietTimeData('큐티')).toThrow(ParseFailure);
  });
});

describe('parseQuietTimeVerses', () => {
  it('reads the chapter, the verse and the text', () => {
    expect(parseQuietTimeVerses([verse()])).toEqual([
      { chapter: 1, verse: 3, text: '하나님이 가라사대 빛이 있으라 하시니라' },
    ]);
  });

  it('keeps the verses in the order of the answer', () => {
    const verses = parseQuietTimeVerses([{ ...verse(), Verse: 5 }, verse()]);

    expect(verses.map((entry) => entry.verse)).toEqual([5, 3]);
  });

  it('reads an empty passage as none', () => {
    expect(parseQuietTimeVerses([])).toEqual([]);
  });

  it.each(['Chapter', 'Verse', 'Bible_Cn'])('refuses a verse without %s', (key) => {
    const without = { ...verse() } as Record<string, unknown>;
    delete without[key];
    expect(() => parseQuietTimeVerses([without])).toThrow(ParseFailure);
  });

  it('refuses what is not a list of verses', () => {
    expect(() => parseQuietTimeVerses({ BodyBible: [] })).toThrow(ParseFailure);
  });
});

describe('bookCodeOf', () => {
  it('is that of the first verse of the answer the API gave', () => {
    const answer = JSON.parse(
      readFileSync('test/fixtures/qt/body_bible_2026-12-14.json', 'utf8')
    ) as unknown;

    expect(bookCodeOf(answer)).toBe(23);
  });

  it('is nothing where the answer says nothing, or what is no number of a book', () => {
    expect(bookCodeOf([])).toBeNull();
    expect(bookCodeOf([{}])).toBeNull();
    expect(bookCodeOf([{ Bible_Code: '23' }])).toBeNull();
    expect(bookCodeOf([{ Bible_Code: 0 }])).toBeNull();
    expect(bookCodeOf(null)).toBeNull();
  });
});

describe('passageStart', () => {
  /** 이사야 where the Bible has it, the 23rd book, with 66 chapters of sixteen verses each. */
  const books = (): BibleBook[] => [
    ...Array.from({ length: 22 }, (_, at): BibleBook => ({
      index: `B${at}`,
      name: `책 ${at}`,
      chapters: [{ number: 1, verses: ['절'] }],
    })),
    {
      index: 'ISA',
      name: '이사야',
      chapters: Array.from({ length: 66 }, (_, at) => ({
        number: at + 1,
        verses: Array.from({ length: 16 }, (_, verse) => `제 ${verse + 1}절`),
      })),
    },
  ];
  const day = (change: Partial<QuietTime> = {}): QuietTime => ({
    data: {
      type: 'QT1',
      date: '2026-12-14',
      bibleName: '이사야(Isaiah)',
      chapter: '51:9 - 51:16',
      title: '',
      summary: '',
    },
    bookCode: 23,
    verses: [{ chapter: 51, verse: 9, text: '여호와의 팔이여 깨소서' }],
    ...change,
  });

  it('is the first verse of the passage, in the book the API names', () => {
    expect(passageStart(books(), day())).toEqual({
      bookIndex: 22,
      chapterNumber: 51,
      verseNumber: 9,
    });
  });

  it('is the same by the book’s number where its name is none the Bible has', () => {
    const namedOtherwise = day({
      data: { ...day().data, bibleName: '어떤 책(Some Book)' },
    });

    expect(passageStart(books(), namedOtherwise)).toMatchObject({
      bookIndex: 22,
      chapterNumber: 51,
      verseNumber: 9,
    });
  });

  it('is nothing for a book the Bible does not have, or a chapter, or a verse of it', () => {
    const nowhere = { ...day().data, bibleName: '어떤 책(Some Book)' };
    expect(passageStart(books(), day({ data: nowhere, bookCode: null }))).toBeNull();
    // The 23rd book has 66 chapters here: a passage in its 70th is in no book, whoever is named.
    expect(
      passageStart(books(), day({ data: nowhere, verses: [{ chapter: 70, verse: 1, text: '' }] }))
    ).toBeNull();
    // Its 51st chapter has sixteen verses here.
    expect(
      passageStart(books(), day({ verses: [{ chapter: 51, verse: 17, text: '' }] }))
    ).toBeNull();
    expect(passageStart(books(), day({ verses: [] }))).toBeNull();
  });
});
