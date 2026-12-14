import { describe, expect, it } from 'vitest';
import { ParseFailure } from '../../src/model/failures';
import { parseQuietTimeData, parseQuietTimeVerses } from '../../src/model/quiet_time';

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
