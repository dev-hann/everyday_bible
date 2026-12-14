import { describe, expect, it, vi } from 'vitest';
import { ServerFailure } from '../../src/model/failures';
import type { QuietTimeData } from '../../src/model/quiet_time';
import type { Result } from '../../src/model/result';
import { QuietTimeDashboardNotifier } from '../../src/provider/quiet_time_dashboard_notifier';
import type { QuietTimeUseCase } from '../../src/use_case/quiet_time_use_case';

const TODAY = '2026-12-13';

const day = (date: string): QuietTimeData => ({
  type: 'QT1',
  date,
  bibleName: '창세기',
  chapter: '1:1-31',
  title: `${date}의 제목`,
  summary: '',
});

const refused = (): Result<QuietTimeData> => ({
  ok: false,
  failure: new ServerFailure('HTTP 404', { statusCode: 404, headers: {}, bodySnippet: '' }),
});

function useCase() {
  return { data: vi.fn<(date: string) => Promise<Result<QuietTimeData>>>() };
}

const read = (stub: ReturnType<typeof useCase>, date: string) =>
  stub.data.mockResolvedValueOnce({ ok: true, value: day(date) });

describe('QuietTimeDashboardNotifier', () => {
  it('shows today, and reads it', async () => {
    const stub = useCase();
    read(stub, TODAY);

    const notifier = new QuietTimeDashboardNotifier(stub as unknown as QuietTimeUseCase, TODAY);

    expect(notifier.getState().date).toBe(TODAY);
    expect(notifier.getState().days[TODAY]?.status).toBe('loading');
    await vi.waitFor(() => expect(notifier.getState().days[TODAY]?.status).toBe('ready'));
    expect(notifier.getState().days[TODAY]?.data).toEqual(day(TODAY));
  });

  it('reads a day once, however often it is picked', async () => {
    const stub = useCase();
    read(stub, TODAY);
    const notifier = new QuietTimeDashboardNotifier(stub as unknown as QuietTimeUseCase, TODAY);
    await vi.waitFor(() => expect(notifier.getState().days[TODAY]?.status).toBe('ready'));

    notifier.select(TODAY);
    notifier.select(TODAY);

    expect(stub.data).toHaveBeenCalledTimes(1);
  });

  it('keeps what was read of a day when another is picked', async () => {
    const stub = useCase();
    read(stub, TODAY);
    const notifier = new QuietTimeDashboardNotifier(stub as unknown as QuietTimeUseCase, TODAY);
    await vi.waitFor(() => expect(notifier.getState().days[TODAY]?.status).toBe('ready'));
    read(stub, '2026-12-12');

    notifier.select('2026-12-12');
    await vi.waitFor(() => expect(notifier.getState().days['2026-12-12']?.status).toBe('ready'));

    expect(notifier.getState().date).toBe('2026-12-12');
    expect(notifier.getState().days[TODAY]?.data).toEqual(day(TODAY));
  });

  it('shows a day that could not be read as failed, and asks again when told to', async () => {
    const stub = useCase();
    stub.data.mockResolvedValueOnce(refused());
    const notifier = new QuietTimeDashboardNotifier(stub as unknown as QuietTimeUseCase, TODAY);
    await vi.waitFor(() => expect(notifier.getState().days[TODAY]?.status).toBe('failed'));

    read(stub, TODAY);
    notifier.retry();
    await vi.waitFor(() => expect(notifier.getState().days[TODAY]?.status).toBe('ready'));

    expect(stub.data).toHaveBeenCalledTimes(2);
  });

  it('asks nothing again for a day that was read', async () => {
    const stub = useCase();
    read(stub, TODAY);
    const notifier = new QuietTimeDashboardNotifier(stub as unknown as QuietTimeUseCase, TODAY);
    await vi.waitFor(() => expect(notifier.getState().days[TODAY]?.status).toBe('ready'));

    notifier.retry();

    expect(stub.data).toHaveBeenCalledTimes(1);
  });

  it('shows a year before today, ending today', () => {
    const stub = useCase();
    read(stub, TODAY);
    const notifier = new QuietTimeDashboardNotifier(stub as unknown as QuietTimeUseCase, TODAY);

    expect(notifier.firstDay()).toBe('2025-12-13');
    expect(notifier.lastDay()).toBe('2026-12-13');
  });
});
