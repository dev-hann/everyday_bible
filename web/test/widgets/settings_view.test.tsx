// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AppRelease, UpdateState } from '../../src/model/app_update';
import { defaultSetting, type Setting } from '../../src/model/setting';
import { StateNotifier, useNotifierState } from '../../src/provider/state_notifier';
import { tabProps } from '../helpers/tab_props';

/** The settings notifier as the test has it. */
class FakeSettings extends StateNotifier<Setting> {
  constructor(setting: Setting) {
    super(setting);
  }

  readonly setThemeMode = vi.fn();
  readonly setTextSize = vi.fn();
}

let SettingsView: typeof import('../../src/pages/settings_view').SettingsView;
let settings: FakeSettings;
let update: UpdateState;
const updater = {
  download: vi.fn(),
  cancel: vi.fn(),
  retry: vi.fn(),
  install: vi.fn(),
  openInstallSettings: vi.fn(),
};

async function loadView(stored: Setting, state: UpdateState): Promise<void> {
  vi.resetModules();
  settings = new FakeSettings(stored);
  update = state;
  vi.doMock('../../src/provider/settings_notifier', () => ({
    useSettings: () => useNotifierState(settings),
    settingsNotifier: () => settings,
  }));
  vi.doMock('../../src/provider/update_provider', () => ({
    useUpdate: () => update,
    updateNotifier: () => updater,
  }));
  ({ SettingsView } = await import('../../src/pages/settings_view'));
}

const idle = (): UpdateState => ({
  status: 'idle',
  version: '4.0.0',
  support: 'native',
  release: null,
  percent: null,
});

const release = (version: string): AppRelease => ({
  tag: `v${version}`,
  version,
  pageUrl: `https://github.com/dev-hann/everyday_bible/releases/tag/v${version}`,
  apkUrl: `https://github.com/dev-hann/everyday_bible/releases/download/v${version}/everyday-bible.apk`,
});

const show = () => render(<SettingsView {...tabProps()} />);

describe('SettingsView', () => {
  beforeEach(() => {
    updater.download.mockClear();
  });

  afterEach(() => updater.download.mockClear());

  it('is the settings tab, with the tabs under it', async () => {
    await loadView({ ...defaultSetting }, idle());
    show();

    expect(screen.getByRole('heading', { level: 1, name: 'Settings' })).toBeTruthy();
    expect(screen.getByRole('navigation', { name: '탭' })).toBeTruthy();
  });

  it('offers the three themes and the three text sizes, with the ones chosen marked', async () => {
    await loadView({ themeMode: 'system', textSize: 'large' }, idle());
    show();

    const theme = screen.getByRole('radiogroup', { name: '테마' });
    expect([...theme.querySelectorAll('[role="radio"]')].map((radio) => radio.textContent)).toEqual(
      ['라이트', '다크', '시스템']
    );
    expect(screen.getByRole('radio', { name: '시스템' }).getAttribute('aria-checked')).toBe('true');
    expect(screen.getByRole('radio', { name: '크게' }).getAttribute('aria-checked')).toBe('true');
  });

  it('tells the settings of a theme chosen', async () => {
    await loadView({ ...defaultSetting }, idle());
    show();

    fireEvent.click(screen.getByRole('radio', { name: '라이트' }));

    expect(settings.setThemeMode).toHaveBeenCalledExactlyOnceWith('light');
  });

  it('tells the settings of a text size chosen', async () => {
    await loadView({ ...defaultSetting }, idle());
    show();

    fireEvent.click(screen.getByRole('radio', { name: '작게' }));

    expect(settings.setTextSize).toHaveBeenCalledExactlyOnceWith('small');
  });

  it('names the version installed, and says it is the newest', async () => {
    await loadView({ ...defaultSetting }, { ...idle(), status: 'upToDate' });
    show();

    expect(screen.getByText(/v4\.0\.0/)).toBeTruthy();
    expect(screen.getByText('최신 버전')).toBeTruthy();
  });

  it('downloads a newer version when asked', async () => {
    await loadView(
      { ...defaultSetting },
      { ...idle(), status: 'available', release: release('4.1.0') }
    );
    show();

    expect(screen.getByText('v4.1.0 사용 가능')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '업데이트' }));

    expect(updater.download).toHaveBeenCalledTimes(1);
  });

  it('names the version of the web app, and where its source is', async () => {
    await loadView({ ...defaultSetting }, idle());
    show();

    expect(screen.getByText(`v${__WEB_VERSION__}`)).toBeTruthy();
    expect(screen.getByRole('link', { name: /소스 코드/ }).getAttribute('href')).toBe(
      'https://github.com/dev-hann/everyday_bible'
    );
  });
});
