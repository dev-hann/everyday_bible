import { textScaleOf, type Setting, type ThemeMode } from '../model/setting';

export type ResolvedTheme = 'light' | 'dark';

/** The theme the screen has under `mode`: the one chosen, or the one the system prefers. */
export function resolvedTheme(mode: ThemeMode, systemPrefersDark: boolean): ResolvedTheme {
  if (mode === 'system') return systemPrefersDark ? 'dark' : 'light';
  return mode;
}

const DARK = '(prefers-color-scheme: dark)';

/**
 * Puts `setting` on the page: the theme and the text size on its root element,
 * which every length follows. Returns what stops hearing the system's theme
 * change, which the theme `system` follows.
 */
export function applyAppearance(root: HTMLElement, setting: Setting): () => void {
  const media = typeof window.matchMedia === 'function' ? window.matchMedia(DARK) : null;
  const apply = (): void => {
    const theme = resolvedTheme(setting.themeMode, media?.matches === true);
    root.classList.toggle('dark', theme === 'dark');
    root.dataset.theme = theme;
    root.dataset.textSize = setting.textSize;
    root.dataset.textScale = String(textScaleOf(setting.textSize));
  };
  apply();
  const onChange = (): void => apply();
  media?.addEventListener('change', onChange);
  return () => media?.removeEventListener('change', onChange);
}
