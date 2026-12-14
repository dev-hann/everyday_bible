// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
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

describe('SettingsNotifier', () => {
  let root: HTMLElement;

  beforeEach(() => {
    root = document.createElement('html');
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const notifierOf = (stub: ReturnType<typeof useCase>) =>
    new SettingsNotifier(stub as unknown as SettingUseCase, root);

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

  it('follows the system under the system theme', () => {
    const listeners = new Set<() => void>();
    window.matchMedia = vi.fn().mockReturnValue({
      matches: false,
      addEventListener: (_type: string, listener: () => void) => listeners.add(listener),
      removeEventListener: (_type: string, listener: () => void) => listeners.delete(listener),
    });
    notifierOf(useCase({ themeMode: 'system', textSize: 'medium' }));
    expect(root.classList.contains('dark')).toBe(false);

    Object.assign(window.matchMedia('(prefers-color-scheme: dark)'), { matches: true });
    listeners.forEach((listener) => listener());

    expect(root.classList.contains('dark')).toBe(true);
  });

  it('tells its listeners of a change', () => {
    const notifier = notifierOf(useCase());
    const listener = vi.fn();
    notifier.subscribe(listener);

    notifier.setThemeMode('system');

    expect(listener).toHaveBeenCalledTimes(1);
  });
});
