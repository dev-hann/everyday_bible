import { describe, expect, it } from 'vitest';
import {
  defaultSetting,
  parseSetting,
  textScaleOf,
  textSizeLabel,
  textSizes,
  themeModeLabel,
  themeModes,
  type Setting,
} from '../../src/model/setting';

describe('defaultSetting', () => {
  it('is the dark theme and the medium text, as the Flutter app started', () => {
    expect(defaultSetting).toEqual({ themeMode: 'dark', textSize: 'medium' });
  });
});

describe('parseSetting', () => {
  it('reads what was stored', () => {
    expect(parseSetting({ themeMode: 'system', textSize: 'small' })).toEqual({
      themeMode: 'system',
      textSize: 'small',
    });
  });

  it('falls back to the defaults on missing keys', () => {
    expect(parseSetting({})).toEqual(defaultSetting);
    expect(parseSetting({ themeMode: 'light' })).toEqual({
      themeMode: 'light',
      textSize: 'medium',
    });
  });

  it('falls back to the defaults on values that are not choices', () => {
    // The Flutter app threw on such a value; the reader loses nothing by starting over.
    expect(parseSetting({ themeMode: 'not-a-theme', textSize: 2 })).toEqual(defaultSetting);
  });

  it('falls back to the defaults on what is not an object', () => {
    expect(parseSetting(null)).toEqual(defaultSetting);
    expect(parseSetting('dark')).toEqual(defaultSetting);
    expect(parseSetting(['dark'])).toEqual(defaultSetting);
  });

  it('round-trips through JSON', () => {
    const setting: Setting = { themeMode: 'light', textSize: 'large' };

    expect(parseSetting(JSON.parse(JSON.stringify(setting)))).toEqual(setting);
  });
});

describe('labels', () => {
  it('names every theme and every text size', () => {
    expect(themeModes.map(themeModeLabel)).toEqual(['라이트', '다크', '시스템']);
    expect(textSizes.map(textSizeLabel)).toEqual(['작게', '보통', '크게']);
  });

  it('scales the text as the Flutter app did', () => {
    expect(textScaleOf('small')).toBe(0.8);
    expect(textScaleOf('medium')).toBe(1);
    expect(textScaleOf('large')).toBe(1.2);
  });
});
