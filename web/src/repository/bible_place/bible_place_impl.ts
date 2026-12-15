import { parseBiblePlace, type BiblePlace } from '../../model/bible_place';
import type { LocalStorageService } from '../../service/local_storage_service';
import type { BiblePlaceRepo } from './bible_place_repo';

const KEY = 'biblePlace';

/** Where the reader was in the Bible, kept in the storage of the page's origin. What is stored wrongly reads as nothing. */
export class BiblePlaceImpl implements BiblePlaceRepo {
  private readonly storage: Pick<LocalStorageService, 'getString' | 'setString'>;

  constructor(storage: Pick<LocalStorageService, 'getString' | 'setString'>) {
    this.storage = storage;
  }

  load(): BiblePlace | null {
    const stored = this.storage.getString(KEY);
    if (stored === null) return null;
    try {
      return parseBiblePlace(JSON.parse(stored) as unknown);
    } catch {
      return null;
    }
  }

  save(place: BiblePlace): void {
    this.storage.setString(KEY, JSON.stringify(place));
  }
}
