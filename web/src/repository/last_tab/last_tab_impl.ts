import { parseLastTab, type LastTab } from '../../model/last_tab';
import type { LocalStorageService } from '../../service/local_storage_service';
import type { LastTabRepo } from './last_tab_repo';

const KEY = 'lastTab';

/** The tab shown last, kept in the storage of the page's origin. What is stored wrongly reads as nothing. */
export class LastTabImpl implements LastTabRepo {
  private readonly storage: Pick<LocalStorageService, 'getString' | 'setString'>;

  constructor(storage: Pick<LocalStorageService, 'getString' | 'setString'>) {
    this.storage = storage;
  }

  load(): LastTab | null {
    const stored = this.storage.getString(KEY);
    if (stored === null) return null;
    try {
      return parseLastTab(JSON.parse(stored) as unknown);
    } catch {
      return null;
    }
  }

  save(tab: LastTab): void {
    this.storage.setString(KEY, JSON.stringify(tab));
  }
}
