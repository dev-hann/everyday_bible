import { describe, expect, it, vi } from 'vitest';
import type { BiblePlace } from '../../src/model/bible_place';
import type { BiblePlaceRepo } from '../../src/repository/bible_place/bible_place_repo';
import { BiblePlaceUseCase } from '../../src/use_case/bible_place_use_case';

function repo(kept: BiblePlace | null = null) {
  return {
    load: vi.fn(() => kept),
    save: vi.fn<BiblePlaceRepo['save']>(),
  };
}

describe('BiblePlaceUseCase', () => {
  it('reads the place the repository has', () => {
    const kept = { book: 'GEN', chapter: 3, verse: 16 };

    expect(new BiblePlaceUseCase(repo(kept) satisfies BiblePlaceRepo).load()).toEqual(kept);
  });

  it('keeps a place', () => {
    const stub = repo();

    new BiblePlaceUseCase(stub satisfies BiblePlaceRepo).save({
      book: 'EXO',
      chapter: 1,
      verse: 1,
    });

    expect(stub.save).toHaveBeenCalledExactlyOnceWith({ book: 'EXO', chapter: 1, verse: 1 });
  });
});
