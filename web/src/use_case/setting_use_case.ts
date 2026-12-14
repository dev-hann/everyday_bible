import type { Setting } from '../model/setting';
import type { SettingRepo } from '../repository/setting/setting_repo';

/** What the reader chose for the screen. Reading it and keeping it cannot fail. */
export class SettingUseCase {
  private readonly repo: SettingRepo;

  constructor(repo: SettingRepo) {
    this.repo = repo;
  }

  load(): Setting {
    return this.repo.load();
  }

  save(setting: Setting): void {
    this.repo.save(setting);
  }
}
