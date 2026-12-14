import { defaultSetting, parseSetting, type Setting } from '../../model/setting';
import type { LocalStorageService } from '../../service/local_storage_service';
import type { SettingRepo } from './setting_repo';

const KEY = 'setting';

/** The reader's choices, kept in the storage of the page's origin. What is stored wrongly reads as the default. */
export class SettingImpl implements SettingRepo {
  private readonly storage: Pick<LocalStorageService, 'getString' | 'setString'>;

  constructor(storage: Pick<LocalStorageService, 'getString' | 'setString'>) {
    this.storage = storage;
  }

  load(): Setting {
    const stored = this.storage.getString(KEY);
    if (stored === null) return { ...defaultSetting };
    try {
      return parseSetting(JSON.parse(stored) as unknown);
    } catch {
      return { ...defaultSetting };
    }
  }

  save(setting: Setting): void {
    this.storage.setString(KEY, JSON.stringify(setting));
  }
}
