export type ThemeMode = 'light' | 'dark' | 'system';
export type TextSize = 'small' | 'medium' | 'large';
/** The letter a verse is set in: the face of the device without serifs, or the one with them. */
export type ReadingFont = 'sans' | 'serif';
/** How much room the lines of a verse have: 1.7, or 1.9. */
export type ReadingLeading = 'normal' | 'wide';
/** How the verses follow one another: each on a line of its own, or on as one paragraph. */
export type VerseFlow = 'each' | 'flow';

/** What the reader chose: the screen, and how the Bible reads. */
export interface Setting {
  themeMode: ThemeMode;
  textSize: TextSize;
  font: ReadingFont;
  leading: ReadingLeading;
  verses: VerseFlow;
}

export const themeModes: readonly ThemeMode[] = ['light', 'dark', 'system'];
export const textSizes: readonly TextSize[] = ['small', 'medium', 'large'];
export const readingFonts: readonly ReadingFont[] = ['sans', 'serif'];
export const readingLeadings: readonly ReadingLeading[] = ['normal', 'wide'];
export const verseFlows: readonly VerseFlow[] = ['each', 'flow'];

/** Dark, text as the page has it, and a verse in the device's own face, on a line of its own, as a book sets it. */
export const defaultSetting: Readonly<Setting> = {
  themeMode: 'dark',
  textSize: 'medium',
  font: 'sans',
  leading: 'normal',
  verses: 'each',
};

/** What a theme is called in the settings. */
export function themeModeLabel(mode: ThemeMode): string {
  switch (mode) {
    case 'light':
      return '라이트';
    case 'dark':
      return '다크';
    case 'system':
      return '시스템';
  }
}

/** What a text size is called in the settings. */
export function textSizeLabel(size: TextSize): string {
  switch (size) {
    case 'small':
      return '작게';
    case 'medium':
      return '보통';
    case 'large':
      return '크게';
  }
}

/** What a letter is called in the settings. */
export function fontLabel(font: ReadingFont): string {
  switch (font) {
    case 'sans':
      return '고딕';
    case 'serif':
      return '명조';
  }
}

/** What a leading is called in the settings. */
export function leadingLabel(leading: ReadingLeading): string {
  switch (leading) {
    case 'normal':
      return '보통';
    case 'wide':
      return '넓게';
  }
}

/** How the verses follow one another, as the settings call it. */
export function verseFlowLabel(flow: VerseFlow): string {
  switch (flow) {
    case 'each':
      return '절마다 줄바꿈';
    case 'flow':
      return '이어 읽기';
  }
}

/** How large the text is under `size`, next to the page's own: 0.8, 1 or 1.2. */
export function textScaleOf(size: TextSize): number {
  switch (size) {
    case 'small':
      return 0.8;
    case 'medium':
      return 1;
    case 'large':
      return 1.2;
  }
}

const isOneOf = <T extends string>(value: unknown, choices: readonly T[]): value is T =>
  typeof value === 'string' && choices.some((choice) => choice === value);

/** The setting out of what was stored. What is missing, or not one of the choices, is the default. */
export function parseSetting(json: unknown): Setting {
  const stored = typeof json === 'object' && json !== null ? (json as Record<string, unknown>) : {};
  return {
    themeMode: isOneOf(stored.themeMode, themeModes) ? stored.themeMode : defaultSetting.themeMode,
    textSize: isOneOf(stored.textSize, textSizes) ? stored.textSize : defaultSetting.textSize,
    font: isOneOf(stored.font, readingFonts) ? stored.font : defaultSetting.font,
    leading: isOneOf(stored.leading, readingLeadings) ? stored.leading : defaultSetting.leading,
    verses: isOneOf(stored.verses, verseFlows) ? stored.verses : defaultSetting.verses,
  };
}
