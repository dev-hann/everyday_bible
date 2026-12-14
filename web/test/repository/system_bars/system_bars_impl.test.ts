import { describe, expect, it, vi } from 'vitest';
import { SystemBarsImpl } from '../../../src/repository/system_bars/system_bars_impl';

describe('SystemBarsImpl', () => {
  const colors = { statusBar: '#171b22', navigationBar: '#171b22' };

  it('paints through the plugin the colors it is given', async () => {
    const setColors = vi.fn(() => Promise.resolve(true));

    await new SystemBarsImpl({ isAvailable: () => true, setColors }).setColors(colors);

    expect(setColors).toHaveBeenCalledExactlyOnceWith(colors);
  });

  it('asks nothing where there is no plugin, as in a browser, and nothing fails', async () => {
    const setColors = vi.fn(() => Promise.resolve(false));

    await new SystemBarsImpl({ isAvailable: () => false, setColors }).setColors(colors);

    expect(setColors).not.toHaveBeenCalled();
  });

  it('lets what the plugin refuses propagate', async () => {
    const impl = new SystemBarsImpl({
      isAvailable: () => true,
      setColors: () => Promise.reject(new Error('no window to paint in')),
    });

    await expect(impl.setColors(colors)).rejects.toThrow('no window to paint in');
  });
});
