import { describe, expect, it, vi } from 'vitest';
import type { LastTabRepo } from '../../src/repository/last_tab/last_tab_repo';
import { LastTabUseCase } from '../../src/use_case/last_tab_use_case';

function repo(kept: '/quiet-time' | null = null) {
  return {
    load: vi.fn(() => kept),
    save: vi.fn<LastTabRepo['save']>(),
  };
}

describe('LastTabUseCase', () => {
  it('reads the tab the repository has', () => {
    expect(new LastTabUseCase(repo('/quiet-time') satisfies LastTabRepo).load()).toBe(
      '/quiet-time'
    );
  });

  it('keeps a tab that was shown, and nothing for no tab', () => {
    const stub = repo();
    const useCase = new LastTabUseCase(stub satisfies LastTabRepo);

    useCase.note('/');
    useCase.note(null);

    expect(stub.save).toHaveBeenCalledExactlyOnceWith('/');
  });
});
