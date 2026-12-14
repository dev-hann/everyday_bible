import type { BibleBook } from '../model/bible';
import type { Result } from '../model/result';
import type { BibleRepo } from '../repository/bible/bible_repo';
import { BaseUseCase } from './base_use_case';

/** The books of the Bible. */
export class BibleUseCase extends BaseUseCase {
  private readonly repo: BibleRepo;

  constructor(repo: BibleRepo) {
    super();
    this.repo = repo;
  }

  /** Every book with its chapters. */
  load(): Promise<Result<BibleBook[]>> {
    return this.guard(() => this.repo.load());
  }
}
