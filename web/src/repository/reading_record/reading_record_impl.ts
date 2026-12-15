import { parseReadDays } from '../../model/reading_record';
import type { LocalStorageService } from '../../service/local_storage_service';
import type { ReadingRecordRepo } from './reading_record_repo';

const KEY = 'readDays';

/** The days read, kept in the storage of the page's origin. What is stored wrongly reads as nothing. */
export class ReadingRecordImpl implements ReadingRecordRepo {
  private readonly storage: Pick<LocalStorageService, 'getStringList' | 'setStringList'>;

  constructor(storage: Pick<LocalStorageService, 'getStringList' | 'setStringList'>) {
    this.storage = storage;
  }

  load(): string[] {
    return parseReadDays(this.storage.getStringList(KEY));
  }

  save(days: readonly string[]): void {
    this.storage.setStringList(KEY, [...days]);
  }
}
