import {
  readingFonts,
  readingLeadings,
  themeModes,
  textSizes,
  verseFlows,
  type ReadingFont,
  type ReadingLeading,
  type Setting,
  type TextSize,
  type ThemeMode,
  type VerseFlow,
} from '../model/setting';
import { settingUseCase, systemBarsUseCase } from '../service/service_locator';
import type { SettingUseCase } from '../use_case/setting_use_case';
import type { SystemBarsUseCase } from '../use_case/system_bars_use_case';
import { applyAppearance } from '../utils/appearance';
import { barColorsOf } from '../utils/bar_colors';
import { StateNotifier, useNotifierState } from './state_notifier';

/**
 * What the reader chose for the screen and for reading, put on the page as it
 * changes and kept for the next start. The system bars take the colors of the page with it.
 */
export class SettingsNotifier extends StateNotifier<Setting> {
  private readonly useCase: SettingUseCase;
  private readonly bars: Pick<SystemBarsUseCase, 'paint'>;
  private readonly root: HTMLElement;
  private stopAppearance: (() => void) | null = null;

  constructor(
    useCase: SettingUseCase,
    bars: Pick<SystemBarsUseCase, 'paint'>,
    root: HTMLElement = document.documentElement
  ) {
    super(useCase.load());
    this.useCase = useCase;
    this.bars = bars;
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

  setFont(font: ReadingFont): void {
    if (!readingFonts.includes(font)) return;
    this.changed({ ...this.state, font });
  }

  setLeading(leading: ReadingLeading): void {
    if (!readingLeadings.includes(leading)) return;
    this.changed({ ...this.state, leading });
  }

  setVerses(verses: VerseFlow): void {
    if (!verseFlows.includes(verses)) return;
    this.changed({ ...this.state, verses });
  }

  private changed(setting: Setting): void {
    this.state = setting;
    this.useCase.save(setting);
    this.show(setting);
  }

  private show(setting: Setting): void {
    this.stopAppearance?.();
    // Each time the page has its theme, the system's change included, the bars take its colors.
    // What goes wrong with them is not said: there is nothing on the page to do about it.
    this.stopAppearance = applyAppearance(this.root, setting, () => {
      const colors = barColorsOf(this.root);
      if (colors !== null) void this.bars.paint(colors);
    });
  }
}

let settings: SettingsNotifier | undefined;

/** The one settings notifier of the app, made the first time it is asked for: the app makes it before its first frame. */
export function settingsNotifier(): SettingsNotifier {
  settings ??= new SettingsNotifier(settingUseCase(), systemBarsUseCase());
  return settings;
}

/** What the reader chose for the screen. */
export function useSettings(): Setting {
  return useNotifierState(settingsNotifier());
}
