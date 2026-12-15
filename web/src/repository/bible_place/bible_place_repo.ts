import type { BiblePlace } from '../../model/bible_place';

/** Where the reader was in the Bible, kept for the next time the app is opened. */
export interface BiblePlaceRepo {
  /** The place kept, or null where none was, or none that reads. */
  load(): BiblePlace | null;
  save(place: BiblePlace): void;
}
