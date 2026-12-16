import type { LastTab } from '../../model/last_tab';

/** The tab the app is to open on: the one shown last. */
export interface LastTabRepo {
  /** The tab kept, or null where none was, or none that reads. */
  load(): LastTab | null;
  save(tab: LastTab): void;
}
