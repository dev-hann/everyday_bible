import type { BibleBook } from '../../model/bible';

/** The books of the Bible. */
export interface BibleRepo {
  /** Reads every book with its chapters, in the order of the Bible. Rejects when they cannot be read. */
  load(): Promise<BibleBook[]>;
}
