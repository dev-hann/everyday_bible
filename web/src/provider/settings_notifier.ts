import {
  themeModes,
  textSizes,
  type Setting,
  type TextSize,
  type ThemeMode,
} from '../model/setting';
import { settingUseCase } from '../service/service_locator';
import type { SettingUseCase } from '../use_case/setting_use_case';
import { applyAppearance } from '../utils/appearance';
import { StateNotifier, useNotifierState } from './state_notifier';

/** What the reader chose for the screen, put on the page as it changes and kept for the next start. */
export class SettingsNotifier extends StateNotifier<Setting> {
  private readonly useCase: SettingUseCase;
  private readonly root: HTMLElement;
  private stopAppearance: (() => void) | null = null;

  constructor(useCase: SettingUseCase, root: HTMLElement = document.documentElement) {
    super(useCase.load());
    this.useCase = useCase;
    this.root = root;
    this.show(this.state);
  }

  setThemeMode(themeMode: ThemeMode): void {
    if (!themeModes.includes(themeMode)) return;
    this.changed({ ...this.state, themeMode });
  }

  setTextSize(textSize: TextSize): void {
    if (!textSizes.includes(textSize)) return;
    this.changed({ ...this.state, textSize });
  }

  private changed(setting: Setting): void {
    this.state = setting;
    this.useCase.save(setting);
    this.show(setting);
  }

  private show(setting: Setting): void {
    this.stopAppearance?.();
    this.stopAppearance = applyAppearance(this.root, setting);
  }
}

let settings: SettingsNotifier | undefined;

/** The one settings notifier of the app, made the first time it is asked for: the app makes it before its first frame. */
export function settingsNotifier(): SettingsNotifier {
  settings ??= new SettingsNotifier(settingUseCase());
  return settings;
}

/** What the reader chose for the screen. */
export function useSettings(): Setting {
  return useNotifierState(settingsNotifier());
}
