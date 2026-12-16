import { describe, expect, it, vi } from 'vitest';
import { LastTabImpl } from '../../../src/repository/last_tab/last_tab_impl';

function storage(stored: string | null = null) {
  return {
    getString: vi.fn(() => stored),
    setString: vi.fn((_key: string, value: string) => {
      stored = value;
    }),
  };
}

describe('LastTabImpl', () => {
  it('reads nothing when nothing was kept', () => {
    const stored = storage();

    expect(new LastTabImpl(stored).load()).toBeNull();
    expect(stored.getString).toHaveBeenCalledWith('lastTab');
  });

  it('reads the tab kept under lastTab', () => {
    expect(new LastTabImpl(storage('"/quiet-time"')).load()).toBe('/quiet-time');
  });

  it('reads nothing into what is kept wrongly, or is no tab to open on', () => {
    expect(new LastTabImpl(storage('not a tab')).load()).toBeNull();
    expect(new LastTabImpl(storage('"/settings"')).load()).toBeNull();
  });

  it('keeps a tab under lastTab, as JSON', () => {
    const stored = storage();

    new LastTabImpl(stored).save('/quiet-time');

    expect(stored.setString).toHaveBeenCalledWith('lastTab', '"/quiet-time"');
  });
});
