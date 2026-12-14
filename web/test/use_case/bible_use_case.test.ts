import { describe, expect, it, vi } from 'vitest';
import type { BibleBook } from '../../src/model/bible';
import { ParseFailure } from '../../src/model/failures';
import type { BibleRepo } from '../../src/repository/bible/bible_repo';
import { BibleUseCase } from '../../src/use_case/bible_use_case';

const books = (): BibleBook[] => [{ index: 'GEN', name: '창세기', chapters: [] }];

function repo() {
  return { load: vi.fn<() => Promise<BibleBook[]>>() };
}

describe('BibleUseCase', () => {
  it('answers the books the repository read', async () => {
    const stub = repo();
    stub.load.mockResolvedValue(books());

    const result = await new BibleUseCase(stub satisfies BibleRepo).load();

    expect(result).toEqual({ ok: true, value: books() });
  });

  it('answers the failure that stopped the reading', async () => {
    const stub = repo();
    stub.load.mockRejectedValue(new ParseFailure('성경 데이터에 책이 없습니다'));

    const result = await new BibleUseCase(stub satisfies BibleRepo).load();

    expect(result).toEqual({ ok: false, failure: expect.any(ParseFailure) });
  });

  it('answers as a failure what was thrown and is not one', async () => {
    const stub = repo();
    stub.load.mockRejectedValue(new TypeError('fetch is not a function'));

    const result = await new BibleUseCase(stub satisfies BibleRepo).load();

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.failure.kind).toBe('ServerFailure');
  });
});
