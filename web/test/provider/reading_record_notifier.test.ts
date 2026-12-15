import { describe, expect, it, vi } from 'vitest';
import { ServerFailure } from '../../src/model/failures';
import { ReadingRecordNotifier } from '../../src/provider/reading_record_notifier';

describe('ReadingRecordNotifier', () => {
  it('starts from the days that were kept', () => {
    expect(new ReadingRecordNotifier({ markRead: vi.fn() }, ['2026-12-13']).getState()).toEqual({
      days: ['2026-12-13'],
    });
  });

  it('notes a day once, however often it is asked', async () => {
    const useCase = { markRead: vi.fn(async () => ({ ok: true as const, value: ['2026-12-13'] })) };
    const notifier = new ReadingRecordNotifier(useCase, []);

    notifier.markRead('2026-12-13');
    notifier.markRead('2026-12-13');
    await Promise.resolve();

    expect(useCase.markRead).toHaveBeenCalledTimes(1);
    expect(notifier.getState()).toEqual({ days: ['2026-12-13'] });
  });

  it('asks nothing for a day that is noted already', () => {
    const useCase = { markRead: vi.fn() };
    const notifier = new ReadingRecordNotifier(useCase, ['2026-12-13']);

    notifier.markRead('2026-12-13');

    expect(useCase.markRead).not.toHaveBeenCalled();
    expect(notifier.getState().days).toEqual(['2026-12-13']);
  });

  it('keeps what it had when the day cannot be kept', async () => {
    const useCase = {
      markRead: vi.fn(async () => ({
        ok: false as const,
        failure: new ServerFailure('the storage is full'),
      })),
    };
    const notifier = new ReadingRecordNotifier(useCase, []);

    notifier.markRead('2026-12-13');
    await Promise.resolve();

    expect(notifier.getState().days).toEqual([]);
  });
});
