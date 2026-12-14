import { bibleUseCase } from '../service/service_locator';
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
}

/** Reads the Bible, and keeps the chapter the reader is on. It opens on the first book and chapter. */
export class BibleNotifier extends StateNotifier<BibleState> {
  private readonly useCase: BibleUseCase;
  private run = 0;

  constructor(useCase: BibleUseCase) {
    super({ status: 'loading', books: [], bookIndex: 0, chapterNumber: 1 });
    this.useCase = useCase;
    void this.load();
  }

  /** Reads the Bible. Asked again after it failed: the first book and chapter are shown. */
  async load(): Promise<void> {
    const run = ++this.run;
    this.state = { ...this.state, status: 'loading' };
    const result = await this.useCase.load();
    // A load asked for while this one ran has the say.
    if (run !== this.run) return;
    this.state = result.ok
      ? { status: 'ready', books: result.value, bookIndex: 0, chapterNumber: 1 }
      : { ...this.state, status: 'failed' };
  }

  /** Shows chapter `chapterNumber` of the book at `bookIndex`. Nothing before the Bible is read. */
  showChapter(bookIndex: number, chapterNumber: number): void {
    if (this.state.status !== 'ready') return;
    this.state = { ...this.state, bookIndex, chapterNumber };
  }
}

let bible: BibleNotifier | undefined;

/** The one Bible notifier of the app, made the first time the reader is shown. */
export function bibleNotifier(): BibleNotifier {
  bible ??= new BibleNotifier(bibleUseCase());
  return bible;
}

/** The books of the Bible, and the chapter the reader is on. */
export function useBible(): BibleState {
  return useNotifierState(bibleNotifier());
}
