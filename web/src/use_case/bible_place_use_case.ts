import type { BiblePlace } from '../model/bible_place';
import type { BiblePlaceRepo } from '../repository/bible_place/bible_place_repo';

/** Where the reader was in the Bible. Reading it and keeping it cannot fail. */
export class BiblePlaceUseCase {
  private readonly repo: BiblePlaceRepo;

  constructor(repo: BiblePlaceRepo) {
    this.repo = repo;
  }

  load(): BiblePlace | null {
    return this.repo.load();
  }

  save(place: BiblePlace): void {
    this.repo.save(place);
  }
}
