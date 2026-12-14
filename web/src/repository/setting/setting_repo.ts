import type { Setting } from '../../model/setting';

/** What the reader chose for the screen. */
export interface SettingRepo {
  load(): Setting;
  save(setting: Setting): void;
}
