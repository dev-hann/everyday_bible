import type { VersePlace } from '../model/bible';
import { versePlaceIn, type BiblePlace } from '../model/bible_place';
import { indexVerses, type IndexedVerse } from '../model/bible_search';
import { biblePlaceUseCase, bibleUseCase } from '../service/service_locator';
import type { BiblePlaceUseCase } from '../use_case/bible_place_use_case';
import type { BibleUseCase } from '../use_case/bible_use_case';
import type { BibleBook } from '../model/bible';
import { StateNotifier, useNotifierState } from './state_notifier';

export type BibleStatus = 'loading' | 'ready' | 'failed';

/** The books of the Bible, and the chapter the reader is on. */
export interface BibleState {
  status: BibleStatus;
  books: BibleBook[];
  /** Where the book shown is among `books`. */
  bookIndex: number;
  /** The chapter shown, 1-based in its book. */
  chapterNumber: number;
  /** The verse the chapter was last taken to: 1 when it was shown from its start. */
  verseNumber: number;
  /** Whether the reader was taken to `verseNumber` by something that named it — a search, a passage — so that it is pointed out. */
  sought: boolean;
}

/**
 * Reads the Bible, and keeps where the reader is: the chapter, and in it the verse they are on.
 * It opens there, in this opening of the app and in the next; where nothing was kept, on the
 * first book and chapter. Every verse can be searched, and the reader can be taken to one by name.
 */
export class BibleNotifier extends StateNotifier<BibleState> {
  private readonly useCase: BibleUseCase;
  private readonly place: BiblePlaceUseCase;
  private run = 0;
  /**
   * The verse the reader is on, the first one in view: where the chapter opens again. Kept out
   * of the state: it changes with every scroll, and nothing on the page shows it.
   */
  private at = 1;
  /** Where the reader was when the app was last open, until the Bible says whether it is a place it has. */
  private was: BiblePlace | null;
  /** Every verse as it can be searched, made the first time it is asked for. */
  private index: readonly IndexedVerse[] | null = null;

  constructor(useCase: BibleUseCase, place: BiblePlaceUseCase) {
    super({
      status: 'loading',
      books: [],
      bookIndex: 0,
      chapterNumber: 1,
      verseNumber: 1,
      sought: false,
    });
    this.useCase = useCase;
    this.place = place;
    this.was = place.load();
    void this.load();
  }

  /** Reads the Bible. Asked again after it failed: where the reader was, or the first book and chapter. */
  async load(): Promise<void> {
    const run = ++this.run;
    this.state = { ...this.state, status: 'loading' };
    const result = await this.useCase.load();
    // A load asked for while this one ran has the say.
    if (run !== this.run) return;
    this.state = result.ok ? this.opened(result.value) : { ...this.state, status: 'failed' };
  }

  /** Shows chapter `chapterNumber` of the book at `bookIndex`, from its first verse. Nothing before the Bible is read. */
  showChapter(bookIndex: number, chapterNumber: number): void {
    if (this.state.status !== 'ready') return;
    this.state = { ...this.state, bookIndex, chapterNumber, verseNumber: 1, sought: false };
    this.at = 1;
    this.keep();
  }

  /** Takes the reader to the verse at `place`, to be pointed out. Nothing before the Bible is read, or for a verse it does not have. */
  showVerse({ bookIndex, chapterNumber, verseNumber }: VersePlace): void {
    const chapter = this.state.books[bookIndex]?.chapters[chapterNumber - 1];
    if (this.state.status !== 'ready' || chapter === undefined) return;
    if (verseNumber < 1 || verseNumber > chapter.verses.length) return;
    this.state = { ...this.state, bookIndex, chapterNumber, verseNumber, sought: true };
    this.at = verseNumber;
    this.keep();
  }

  /** Every verse of the Bible as it can be searched, made the first time it is asked for: a search costs nothing until one is made. Nothing before the Bible is read. */
  verseIndex(): readonly IndexedVerse[] {
    if (this.state.status !== 'ready') return [];
    this.index ??= indexVerses(this.state.books);
    return this.index;
  }

  /** The verse the reader is on: the first one in view, where the chapter opens again. */
  verseAt(): number {
    return this.at;
  }

  /** Says that the reader went on, and that verse `verseNumber` is the first one in view. Nothing before the Bible is read. */
  readTo(verseNumber: number): void {
    if (this.state.status !== 'ready' || verseNumber === this.at) return;
    this.at = verseNumber;
    this.keep();
  }

  /** The Bible read, where the reader was when the app was last open, if the Bible has that place. */
  private opened(books: BibleBook[]): BibleState {
    const was = this.was === null ? null : versePlaceIn(books, this.was);
    this.was = null;
    this.at = was?.verseNumber ?? 1;
    return {
      status: 'ready',
      books,
      bookIndex: was?.bookIndex ?? 0,
      chapterNumber: was?.chapterNumber ?? 1,
      verseNumber: this.at,
      sought: false,
    };
  }

  /** Keeps where the reader is, for the next time the app is opened. */
  private keep(): void {
    const book = this.state.books[this.state.bookIndex];
    if (book === undefined) return;
    this.place.save({ book: book.index, chapter: this.state.chapterNumber, verse: this.at });
  }
}

let bible: BibleNotifier | undefined;

/** The one Bible notifier of the app, made the first time the reader is shown. */
export function bibleNotifier(): BibleNotifier {
  bible ??= new BibleNotifier(bibleUseCase(), biblePlaceUseCase());
  return bible;
}

/** The books of the Bible, and the chapter the reader is on. */
export function useBible(): BibleState {
  return useNotifierState(bibleNotifier());
}
