import { describe, expect, it } from 'vitest';
import {
  defaultSetting,
  fontLabel,
  leadingLabel,
  parseSetting,
  readingFonts,
  readingLeadings,
  textScaleOf,
  textSizeLabel,
  textSizes,
  themeModeLabel,
  themeModes,
  verseFlowLabel,
  verseFlows,
  type Setting,
} from '../../src/model/setting';

describe('defaultSetting', () => {
  it('is the dark theme and the medium text, as the Flutter app started, and a verse in a book’s own setting', () => {
    expect(defaultSetting).toEqual({
      themeMode: 'dark',
      textSize: 'medium',
      font: 'sans',
      leading: 'normal',
      verses: 'each',
    });
  });
});

describe('parseSetting', () => {
  it('reads what was stored', () => {
    const stored = {
      themeMode: 'system',
      textSize: 'small',
      font: 'serif',
      leading: 'wide',
      verses: 'flow',
    };

    expect(parseSetting(stored)).toEqual(stored);
  });

  it('falls back to the defaults on missing keys', () => {
    expect(parseSetting({})).toEqual(defaultSetting);
    expect(parseSetting({ themeMode: 'light' })).toEqual({ ...defaultSetting, themeMode: 'light' });
  });

  it('reads what was stored before there was a choice for reading', () => {
    // Until 2026-12-15 the setting had the theme and the text size only.
    expect(parseSetting({ themeMode: 'system', textSize: 'small' })).toEqual({
      ...defaultSetting,
      themeMode: 'system',
      textSize: 'small',
    });
  });

  it('falls back to the defaults on values that are not choices', () => {
    // The Flutter app threw on such a value; the reader loses nothing by starting over.
    expect(
      parseSetting({ themeMode: 'not-a-theme', textSize: 2, font: 'comic', verses: 'river' })
    ).toEqual(defaultSetting);
  });

  it('falls back to the defaults on what is not an object', () => {
    expect(parseSetting(null)).toEqual(defaultSetting);
    expect(parseSetting('dark')).toEqual(defaultSetting);
    expect(parseSetting(['dark'])).toEqual(defaultSetting);
  });

  it('round-trips through JSON', () => {
    const setting: Setting = {
      themeMode: 'light',
      textSize: 'large',
      font: 'serif',
      leading: 'wide',
      verses: 'flow',
    };

    expect(parseSetting(JSON.parse(JSON.stringify(setting)))).toEqual(setting);
  });
});

describe('labels', () => {
  it('names every theme and every text size', () => {
    expect(themeModes.map(themeModeLabel)).toEqual(['라이트', '다크', '시스템']);
    expect(textSizes.map(textSizeLabel)).toEqual(['작게', '보통', '크게']);
  });

  it('names the letter, the leading, and how the verses follow one another', () => {
    expect(readingFonts.map(fontLabel)).toEqual(['고딕', '명조']);
    expect(readingLeadings.map(leadingLabel)).toEqual(['보통', '넓게']);
    expect(verseFlows.map(verseFlowLabel)).toEqual(['절마다 줄바꿈', '이어 읽기']);
  });

  it('scales the text as the Flutter app did', () => {
    expect(textScaleOf('small')).toBe(0.8);
    expect(textScaleOf('medium')).toBe(1);
    expect(textScaleOf('large')).toBe(1.2);
  });
});
