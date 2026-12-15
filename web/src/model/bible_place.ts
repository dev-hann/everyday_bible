import type { BibleBook, VersePlace } from './bible';

/** Where the reader was in the Bible, as it is kept from one opening of the app to the next. */
export interface BiblePlace {
  /** The key of the book in the Bible: `GEN`. */
  book: string;
  chapter: number;
  verse: number;
}

const whole = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 1;

/**
 * The place kept, out of what was stored. Nothing for what is not a place: it is read at every
 * opening of the app, and the Bible then opens at its start.
 */
export function parseBiblePlace(json: unknown): BiblePlace | null {
  if (typeof json !== 'object' || json === null) return null;
  const { book, chapter, verse } = json as Record<string, unknown>;
  if (typeof book !== 'string' || book === '' || !whole(chapter) || !whole(verse)) return null;
  return { book, chapter, verse };
}

/** `place` among `books`: null where it names a book, a chapter or a verse the Bible does not have. */
export function versePlaceIn(books: readonly BibleBook[], place: BiblePlace): VersePlace | null {
  const bookIndex = books.findIndex((book) => book.index === place.book);
  const chapter = books[bookIndex]?.chapters[place.chapter - 1];
  if (chapter === undefined || !whole(place.verse) || place.verse > chapter.verses.length) {
    return null;
  }
  return { bookIndex, chapterNumber: place.chapter, verseNumber: place.verse };
}
