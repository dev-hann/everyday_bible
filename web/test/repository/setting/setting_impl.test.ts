import { describe, expect, it, vi } from 'vitest';
import { defaultSetting } from '../../../src/model/setting';
import { SettingImpl } from '../../../src/repository/setting/setting_impl';

function storage(stored: string | null = null) {
  return {
    getString: vi.fn(() => stored),
    setString: vi.fn((_key: string, value: string) => {
      stored = value;
    }),
  };
}

const changed = { ...defaultSetting, themeMode: 'light', textSize: 'large' } as const;

describe('SettingImpl', () => {
  it('reads the defaults when nothing was stored', () => {
    expect(new SettingImpl(storage()).load()).toEqual(defaultSetting);
  });

  it('reads what was stored', () => {
    const stored = storage(JSON.stringify({ ...defaultSetting, font: 'serif', verses: 'flow' }));

    expect(new SettingImpl(stored).load()).toEqual({
      ...defaultSetting,
      font: 'serif',
      verses: 'flow',
    });
  });

  it('reads the defaults of reading from what was stored before there was a choice for it', () => {
    const stored = storage(JSON.stringify({ themeMode: 'system', textSize: 'small' }));

    expect(new SettingImpl(stored).load()).toEqual({
      ...defaultSetting,
      themeMode: 'system',
      textSize: 'small',
    });
  });

  it('reads the defaults when what was stored is not JSON', () => {
    expect(new SettingImpl(storage('{themeMode:')).load()).toEqual(defaultSetting);
  });

  it('keeps a choice under the key setting, as JSON', () => {
    const stored = storage();

    new SettingImpl(stored).save(changed);

    expect(stored.setString).toHaveBeenCalledWith('setting', JSON.stringify(changed));
  });

  it('reads back what it kept', () => {
    const stored = storage();
    const repo = new SettingImpl(stored);

    repo.save(changed);

    expect(repo.load()).toEqual(changed);
  });
});
