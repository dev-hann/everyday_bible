import { describe, expect, it, vi } from 'vitest';
import { NetworkFailure } from '../../src/model/failures';
import { SystemBarsUseCase } from '../../src/use_case/system_bars_use_case';

describe('SystemBarsUseCase', () => {
  const colors = { statusBar: '#171b22', navigationBar: '#171b22' };

  it('paints the bars through the repository', async () => {
    const setColors = vi.fn(() => Promise.resolve());

    const result = await new SystemBarsUseCase({ setColors }).paint(colors);

    expect(result).toEqual({ ok: true, value: undefined });
    expect(setColors).toHaveBeenCalledExactlyOnceWith(colors);
  });

  it('answers a failure of the repository, and throws nothing', async () => {
    const failure = new NetworkFailure('the relay is gone');

    const result = await new SystemBarsUseCase({
      setColors: () => Promise.reject(failure),
    }).paint(colors);

    expect(result).toEqual({ ok: false, failure });
  });
});
