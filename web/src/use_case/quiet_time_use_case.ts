import type { QuietTime, QuietTimeData } from '../model/quiet_time';
import type { Result } from '../model/result';
import type { QuietTimeRepo } from '../repository/quiet_time/quiet_time_repo';
import { BaseUseCase } from './base_use_case';

/** One day's Quiet Time. */
export class QuietTimeUseCase extends BaseUseCase {
  private readonly repo: QuietTimeRepo;

  constructor(repo: QuietTimeRepo) {
    super();
    this.repo = repo;
  }

  /** What the dashboard shows of `date` (`2026-12-13`). */
  data(date: string): Promise<Result<QuietTimeData>> {
    return this.guard(() => this.repo.getData(date));
  }

  /** The same, with the passage of the day. */
  quietTime(date: string): Promise<Result<QuietTime>> {
    return this.guard(() => this.repo.getQuietTime(date));
  }
}
