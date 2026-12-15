import { describe, expect, it, vi } from 'vitest';
import { ServerFailure } from '../../src/model/failures';
import type { QuietTime } from '../../src/model/quiet_time';
import type { Result } from '../../src/model/result';
import { QuietTimeNotifier } from '../../src/provider/quiet_time_notifier';
import type { QuietTimeUseCase } from '../../src/use_case/quiet_time_use_case';

const DAY = '2026-12-13';

const quietTime = (): QuietTime => ({
  data: {
    type: 'QT1',
    date: DAY,
    bibleName: '창세기',
    chapter: '1:1-31',
    title: '하나님의 창조',
    summary: '',
  },
  bookCode: 1,
  verses: [{ chapter: 1, verse: 1, text: '태초에 하나님이 천지를 창조하시니라' }],
});

const refused = (): Result<QuietTime> => ({
  ok: false,
  failure: new ServerFailure('HTTP 404', { statusCode: 404, headers: {}, bodySnippet: '' }),
});

function useCase() {
  return { quietTime: vi.fn<(date: string) => Promise<Result<QuietTime>>>() };
}

describe('QuietTimeNotifier', () => {
  it('reads the day it is made for, and answers it with its passage', async () => {
    const stub = useCase();
    stub.quietTime.mockResolvedValue({ ok: true, value: quietTime() });

    const notifier = new QuietTimeNotifier(stub as unknown as QuietTimeUseCase, DAY);

    expect(notifier.getState()).toMatchObject({ status: 'loading', date: DAY, quietTime: null });
    await vi.waitFor(() => expect(notifier.getState().status).toBe('ready'));
    expect(stub.quietTime).toHaveBeenCalledExactlyOnceWith(DAY);
    expect(notifier.getState().quietTime).toEqual(quietTime());
  });

  it('fails when the day cannot be read, and reads again when asked', async () => {
    const stub = useCase();
    stub.quietTime.mockResolvedValueOnce(refused());
    const notifier = new QuietTimeNotifier(stub as unknown as QuietTimeUseCase, DAY);
    await vi.waitFor(() => expect(notifier.getState().status).toBe('failed'));

    stub.quietTime.mockResolvedValue({ ok: true, value: quietTime() });
    notifier.retry();
    await vi.waitFor(() => expect(notifier.getState().status).toBe('ready'));

    expect(stub.quietTime).toHaveBeenCalledTimes(2);
  });

  it('asks nothing again while the day reads, or once it is read', async () => {
    const stub = useCase();
    stub.quietTime.mockResolvedValue({ ok: true, value: quietTime() });
    const notifier = new QuietTimeNotifier(stub as unknown as QuietTimeUseCase, DAY);

    notifier.retry();
    await vi.waitFor(() => expect(notifier.getState().status).toBe('ready'));
    notifier.retry();

    expect(stub.quietTime).toHaveBeenCalledTimes(1);
  });
});
