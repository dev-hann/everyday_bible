export type ThemeMode = 'light' | 'dark' | 'system';
export type TextSize = 'small' | 'medium' | 'large';

/** What the reader chose for the screen: the theme, and how large the text is. */
export interface Setting {
  themeMode: ThemeMode;
  textSize: TextSize;
}

export const themeModes: readonly ThemeMode[] = ['light', 'dark', 'system'];
export const textSizes: readonly TextSize[] = ['small', 'medium', 'large'];

/** Dark, and text as the page has it. */
export const defaultSetting: Readonly<Setting> = { themeMode: 'dark', textSize: 'medium' };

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
  };
}
