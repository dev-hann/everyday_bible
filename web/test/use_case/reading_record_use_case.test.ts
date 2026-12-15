import { describe, expect, it, vi } from 'vitest';
import type { ReadingRecordRepo } from '../../src/repository/reading_record/reading_record_repo';
import { ReadingRecordUseCase } from '../../src/use_case/reading_record_use_case';

function repo(stored: string[] = []) {
  return {
    load: vi.fn(() => stored),
    save: vi.fn<ReadingRecordRepo['save']>(),
  };
}

describe('ReadingRecordUseCase', () => {
  it('reads the days the repository has', () => {
    expect(
      new ReadingRecordUseCase(repo(['2026-12-13']) satisfies ReadingRecordRepo).load()
    ).toEqual(['2026-12-13']);
  });

  it('notes a day once, and answers every day read afterwards', async () => {
    const stub = repo(['2026-12-13']);

    const result = await new ReadingRecordUseCase(stub satisfies ReadingRecordRepo).markRead(
      '2026-12-14'
    );

    expect(result).toEqual({ ok: true, value: ['2026-12-13', '2026-12-14'] });
    expect(stub.save).toHaveBeenCalledExactlyOnceWith(['2026-12-13', '2026-12-14']);
  });

  it('keeps nothing for a day that is noted already', async () => {
    const stub = repo(['2026-12-13']);

    const result = await new ReadingRecordUseCase(stub satisfies ReadingRecordRepo).markRead(
      '2026-12-13'
    );

    expect(result).toEqual({ ok: true, value: ['2026-12-13'] });
    expect(stub.save).not.toHaveBeenCalled();
  });

  it('answers a failure when the repository throws, and throws nothing', async () => {
    const useCase = new ReadingRecordUseCase({
      load: () => {
        throw new Error('the storage is full');
      },
      save: () => undefined,
    } satisfies ReadingRecordRepo);

    const result = await useCase.markRead('2026-12-14');

    expect(result.ok).toBe(false);
  });
});
