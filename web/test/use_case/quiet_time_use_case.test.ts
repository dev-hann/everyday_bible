import { describe, expect, it, vi } from 'vitest';
import { ServerFailure } from '../../src/model/failures';
import type { QuietTime, QuietTimeData } from '../../src/model/quiet_time';
import type { QuietTimeRepo } from '../../src/repository/quiet_time/quiet_time_repo';
import { QuietTimeUseCase } from '../../src/use_case/quiet_time_use_case';

const data = (): QuietTimeData => ({
  type: 'QT1',
  date: '2026-12-13',
  bibleName: '이사야(Isaiah)',
  chapter: '49:14 - 50:3',
  title: '손바닥에 새기신 이름',
  summary: '',
});

function repo() {
  return {
    getData: vi.fn<() => Promise<QuietTimeData>>(),
    getQuietTime: vi.fn<() => Promise<QuietTime>>(),
  };
}

describe('QuietTimeUseCase', () => {
  it('asks the repository for the day, and answers its data', async () => {
    const stub = repo();
    stub.getData.mockResolvedValue(data());

    const result = await new QuietTimeUseCase(stub satisfies QuietTimeRepo).data('2026-12-13');

    expect(stub.getData).toHaveBeenCalledExactlyOnceWith('2026-12-13');
    expect(result).toEqual({ ok: true, value: data() });
  });

  it('asks the repository for the day with its passage', async () => {
    const stub = repo();
    const quietTime: QuietTime = { data: data(), verses: [], bookCode: null };
    stub.getQuietTime.mockResolvedValue(quietTime);

    const result = await new QuietTimeUseCase(stub satisfies QuietTimeRepo).quietTime('2026-12-13');

    expect(result).toEqual({ ok: true, value: quietTime });
  });

  it('answers a refusal of the API as a failure, for either ask', async () => {
    const stub = repo();
    stub.getData.mockRejectedValue(
      new ServerFailure('HTTP 404', { statusCode: 404, headers: {}, bodySnippet: '' })
    );
    stub.getQuietTime.mockRejectedValue(
      new ServerFailure('HTTP 404', { statusCode: 404, headers: {}, bodySnippet: '' })
    );
    const useCase = new QuietTimeUseCase(stub satisfies QuietTimeRepo);

    const day = await useCase.data('2026-12-13');
    const passage = await useCase.quietTime('2026-12-13');

    expect(day.ok && passage.ok).toBe(false);
    if (!day.ok) expect(day.failure.kind).toBe('ServerFailure');
    if (!passage.ok) expect(passage.failure.kind).toBe('ServerFailure');
  });
});
