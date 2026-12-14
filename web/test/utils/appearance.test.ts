// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Setting } from '../../src/model/setting';
import { applyAppearance, resolvedTheme } from '../../src/utils/appearance';

const setting = (change: Partial<Setting> = {}): Setting => ({
  themeMode: 'dark',
  textSize: 'medium',
  ...change,
});

describe('resolvedTheme', () => {
  it('is the theme chosen, whatever the system prefers', () => {
    expect(resolvedTheme('light', true)).toBe('light');
    expect(resolvedTheme('dark', false)).toBe('dark');
  });

  it('follows the system under system', () => {
    expect(resolvedTheme('system', true)).toBe('dark');
    expect(resolvedTheme('system', false)).toBe('light');
  });
});

describe('applyAppearance', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const stubMedia = (matches: boolean) => {
    const listeners = new Set<() => void>();
    window.matchMedia = vi.fn().mockReturnValue({
      matches,
      addEventListener: (_type: string, listener: () => void) => listeners.add(listener),
      removeEventListener: (_type: string, listener: () => void) => listeners.delete(listener),
      change: () => listeners.forEach((listener) => listener()),
    });
    return listeners;
  };

  it('marks the root with the theme chosen and the text size', () => {
    stubMedia(false);
    const root = document.createElement('html');

    applyAppearance(root, setting({ themeMode: 'light', textSize: 'large' }));

    expect(root.classList.contains('dark')).toBe(false);
    expect(root.dataset.theme).toBe('light');
    expect(root.dataset.textSize).toBe('large');
    expect(root.dataset.textScale).toBe('1.2');
  });

  it('marks the root dark under dark, and light under a system that prefers light', () => {
    stubMedia(false);
    const root = document.createElement('html');

    applyAppearance(root, setting());
    expect(root.classList.contains('dark')).toBe(true);

    applyAppearance(root, setting({ themeMode: 'system' }));
    expect(root.classList.contains('dark')).toBe(false);
    expect(root.dataset.theme).toBe('light');
  });

  it('follows the system while the theme is system, and stops when told to', () => {
    const listeners = stubMedia(false);
    const root = document.createElement('html');
    const stop = applyAppearance(root, setting({ themeMode: 'system' }));

    Object.assign(window.matchMedia('(prefers-color-scheme: dark)'), { matches: true });
    listeners.forEach((listener) => listener());
    expect(root.classList.contains('dark')).toBe(true);

    stop();
    expect(listeners.size).toBe(0);
  });

  it('runs what follows the theme each time the page has it', () => {
    const listeners = stubMedia(false);
    const root = document.createElement('html');
    const onShown = vi.fn(() => root.dataset.theme);

    applyAppearance(root, setting({ themeMode: 'system' }), onShown);
    Object.assign(window.matchMedia('(prefers-color-scheme: dark)'), { matches: true });
    listeners.forEach((listener) => listener());

    expect(onShown.mock.results.map((result) => result.value)).toEqual(['light', 'dark']);
  });
});
