import type { SystemBarsColors } from '@gyo-community/system-bars';
import { hexOf } from './color';

/**
 * The colors the system bars take from the page: those of the app bar and of
 * the tab bar, which are its `card`. Null where the page cannot read its own
 * color.
 */
export function barColorsOf(
  root: HTMLElement,
  hex: (cssColor: string) => string | null = hexOf
): SystemBarsColors | null {
  const card = hex(getComputedStyle(root).getPropertyValue('--card').trim());
  return card === null ? null : { statusBar: card, navigationBar: card };
}
