import { isRead } from '../model/reading_record';
import type { Result } from '../model/result';
import type { ReadingRecordRepo } from '../repository/reading_record/reading_record_repo';
import { BaseUseCase } from './base_use_case';

/** The record of the days whose Quiet Time was read. */
export class ReadingRecordUseCase extends BaseUseCase {
  private readonly repo: ReadingRecordRepo;

  constructor(repo: ReadingRecordRepo) {
    super();
    this.repo = repo;
  }

  /** The days read so far. Reading them cannot fail. */
  load(): string[] {
    return this.repo.load();
  }

  /** Notes that `date` was read, once however often it is asked. Answers every day read afterwards. */
  async markRead(date: string): Promise<Result<string[]>> {
    return this.guard(async () => {
      const days = this.repo.load();
      if (isRead(days, date)) return days;
      const read = [...days, date];
      this.repo.save(read);
      return read;
    });
  }
}
