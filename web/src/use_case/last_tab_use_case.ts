import type { LastTab } from '../model/last_tab';
import type { LastTabRepo } from '../repository/last_tab/last_tab_repo';

/** The tab the app opens on: the one shown last. Reading it and keeping it cannot fail. */
export class LastTabUseCase {
  private readonly repo: LastTabRepo;

  constructor(repo: LastTabRepo) {
    this.repo = repo;
  }

  /** The tab shown last. Reading it cannot fail. */
  load(): LastTab | null {
    return this.repo.load();
  }

  /** Says that `tab` was shown, and is to be opened on. Nothing for null: no tab was shown. */
  note(tab: LastTab | null): void {
    if (tab !== null) this.repo.save(tab);
  }
}
