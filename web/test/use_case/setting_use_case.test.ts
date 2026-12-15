import { describe, expect, it, vi } from 'vitest';
import { defaultSetting, type Setting } from '../../src/model/setting';
import type { SettingRepo } from '../../src/repository/setting/setting_repo';
import { SettingUseCase } from '../../src/use_case/setting_use_case';

function repo(stored: Setting = { ...defaultSetting }) {
  return {
    load: vi.fn(() => stored),
    save: vi.fn<SettingRepo['save']>(),
  };
}

describe('SettingUseCase', () => {
  it('reads what the repository has', () => {
    const stored: Setting = { ...defaultSetting, themeMode: 'light', textSize: 'large' };

    expect(new SettingUseCase(repo(stored) satisfies SettingRepo).load()).toEqual(stored);
  });

  it('keeps a change through the repository', () => {
    const stub = repo();
    const changed: Setting = { ...defaultSetting, themeMode: 'system', textSize: 'small' };

    new SettingUseCase(stub satisfies SettingRepo).save(changed);

    expect(stub.save).toHaveBeenCalledExactlyOnceWith(changed);
  });
});
