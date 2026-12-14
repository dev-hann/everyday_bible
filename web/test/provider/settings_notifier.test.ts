// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { canvasPainting } from '../helpers/canvas';
import { defaultSetting, type Setting } from '../../src/model/setting';
import { SettingsNotifier } from '../../src/provider/settings_notifier';
import type { SettingUseCase } from '../../src/use_case/setting_use_case';

function useCase(stored: Setting = { ...defaultSetting }) {
  return {
    load: vi.fn(() => ({ ...stored })),
    save: vi.fn((setting: Setting) => {
      stored = { ...setting };
    }),
  };
}

/** The system bars of a test: they answer, and what they were asked is kept. */
function bars() {
  return { paint: vi.fn(() => Promise.resolve({ ok: true as const, value: undefined })) };
}

const dark = { statusBar: '#171b22', navigationBar: '#171b22' };
const light = { statusBar: '#ffffff', navigationBar: '#ffffff' };

describe('SettingsNotifier', () => {
  let root: HTMLElement;
  let stopCanvas = (): void => undefined;

  beforeEach(() => {
    root = document.createElement('html');
    // On the page, as the app has it: jsdom reads a computed style only from an element that is in the document.
    document.replaceChild(root, document.documentElement);
    // The page reads the colors of its bars on a canvas, as a test has none of its own.
    stopCanvas = canvasPainting({
      'oklch(0.22 0.015 262)': [23, 27, 34, 255],
      'oklch(1 0 0)': [255, 255, 255, 255],
    });
    root.style.setProperty('--card', 'oklch(0.22 0.015 262)');
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    stopCanvas();
  });

  const notifierOf = (stub: ReturnType<typeof useCase>, systemBars = bars()) =>
    new SettingsNotifier(stub as unknown as SettingUseCase, systemBars, root);

  it('starts from what is stored, and puts it on the page', () => {
    const stored: Setting = { themeMode: 'light', textSize: 'small' };

    const notifier = notifierOf(useCase(stored));

    expect(notifier.getState()).toEqual(stored);
    expect(root.dataset.theme).toBe('light');
    expect(root.dataset.textSize).toBe('small');
  });

  it('puts the default theme on the page: dark, and text as the page has it', () => {
    notifierOf(useCase());

    expect(root.classList.contains('dark')).toBe(true);
    expect(root.dataset.textSize).toBe('medium');
  });

  it('changes the theme, keeps it, and shows it', () => {
    const stub = useCase();
    const notifier = notifierOf(stub);

    notifier.setThemeMode('light');

    expect(notifier.getState().themeMode).toBe('light');
    expect(stub.save).toHaveBeenCalledExactlyOnceWith({ themeMode: 'light', textSize: 'medium' });
    expect(root.classList.contains('dark')).toBe(false);
  });

  it('changes the text size, keeps it, and shows it', () => {
    const stub = useCase();
    const notifier = notifierOf(stub);

    notifier.setTextSize('large');

    expect(stub.save).toHaveBeenCalledExactlyOnceWith({ themeMode: 'dark', textSize: 'large' });
    expect(root.dataset.textSize).toBe('large');
  });

  it('ignores what is not a choice', () => {
    const stub = useCase();
    const notifier = notifierOf(stub);

    notifier.setThemeMode('blue' as never);
    notifier.setTextSize(2 as never);

    expect(notifier.getState()).toEqual(defaultSetting);
    expect(stub.save).not.toHaveBeenCalled();
  });

  it('follows the system under the system theme, and the system bars follow with it', () => {
    const listeners = new Set<() => void>();
    window.matchMedia = vi.fn().mockReturnValue({
      matches: false,
      addEventListener: (_type: string, listener: () => void) => listeners.add(listener),
      removeEventListener: (_type: string, listener: () => void) => listeners.delete(listener),
    });
    const systemBars = bars();
    notifierOf(useCase({ themeMode: 'system', textSize: 'medium' }), systemBars);
    expect(root.classList.contains('dark')).toBe(false);

    Object.assign(window.matchMedia('(prefers-color-scheme: dark)'), { matches: true });
    listeners.forEach((listener) => listener());

    expect(root.classList.contains('dark')).toBe(true);
    expect(systemBars.paint).toHaveBeenCalledTimes(2);
  });

  it('shows the system bars in the colors of the page at its start, and again at each change', () => {
    const systemBars = bars();
    const notifier = notifierOf(useCase(), systemBars);
    expect(systemBars.paint).toHaveBeenCalledExactlyOnceWith(dark);

    root.style.setProperty('--card', 'oklch(1 0 0)');
    notifier.setThemeMode('light');

    expect(systemBars.paint).toHaveBeenLastCalledWith(light);
    expect(systemBars.paint).toHaveBeenCalledTimes(2);
  });

  it('asks the system bars nothing where the page cannot read its own color', () => {
    stopCanvas();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    const systemBars = bars();

    notifierOf(useCase(), systemBars);

    expect(systemBars.paint).not.toHaveBeenCalled();
  });

  it('tells its listeners of a change', () => {
    const notifier = notifierOf(useCase());
    const listener = vi.fn();
    notifier.subscribe(listener);

    notifier.setThemeMode('system');

    expect(listener).toHaveBeenCalledTimes(1);
  });
});
