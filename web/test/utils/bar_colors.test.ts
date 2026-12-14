// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { barColorsOf } from '../../src/utils/bar_colors';

describe('barColorsOf', () => {
  it('gives the system bars the card of the page: the color of the app bar and of the tab bar', () => {
    // On the page: jsdom reads a computed style only from an element that is in the document.
    const root = document.documentElement;
    root.style.setProperty('--card', 'oklch(1 0 0)');
    const hex = (color: string) => (color === 'oklch(1 0 0)' ? '#ffffff' : null);

    expect(barColorsOf(root, hex)).toEqual({ statusBar: '#ffffff', navigationBar: '#ffffff' });

    root.style.removeProperty('--card');
  });

  it('reads nothing where the page cannot read its own color', () => {
    expect(barColorsOf(document.documentElement, () => null)).toBeNull();
  });
});
