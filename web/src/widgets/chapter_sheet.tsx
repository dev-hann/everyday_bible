import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
import { cn } from 'cn';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '../components/ui/sheet';
import { Button } from '../components/ui/button';
import { testamentOf, type BibleBook, type ChapterPlace, type VersePlace } from '../model/bible';
import { bookIsNamed, findBooks } from '../model/bible_books';
import { searchVerses, type IndexedVerse } from '../model/bible_search';
import { useHistoryBack } from '../utils/use_history_back';
import { Segmented } from './segmented';
import { VerseSearchResults } from './verse_search_results';

interface ChapterSheetProps {
  open: boolean;
  onClose: () => void;
  books: BibleBook[];
  /** Every verse of the Bible, to be searched. */
  verses: readonly IndexedVerse[];
  bookIndex: number;
  chapterNumber: number;
  /** The reader goes to a chapter: the sheet closes itself. */
  onSelectChapter: (place: ChapterPlace) => void;
  /** The reader goes to a verse a search found: the sheet closes itself. */
  onSelectVerse: (place: VersePlace) => void;
}

/**
 * The way to every verse of the Bible, in a sheet from below: the chapters of
 * the book the reader is on, every book of the part of the Bible chosen, and
 * a search through the books and the verses. Shown from the reader's page, and
 * closed by its own button, by Back, or by a chapter or a verse chosen.
 */
export function ChapterSheet({
  open,
  onClose,
  books,
  verses,
  bookIndex,
  chapterNumber,
  onSelectChapter,
  onSelectVerse,
}: ChapterSheetProps) {
  const requestClose = useHistoryBack(open, onClose);

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (!next) requestClose();
      }}
    >
      {/* As tall as what it shows, and no taller than the screen lets: `h-auto` is the sheet's own, and wins over a plain height. */}
      <SheetContent side="bottom" className="max-h-[88dvh] gap-0 p-0" showCloseButton={false}>
        <SheetHeader className="sr-only">
          <SheetTitle>성경 찾기</SheetTitle>
          <SheetDescription>책과 장을 골라요</SheetDescription>
        </SheetHeader>
        {/* Made anew each time the sheet is shown: it starts with the book the reader is on. */}
        <ChapterPicker
          books={books}
          verses={verses}
          bookIndex={bookIndex}
          chapterNumber={chapterNumber}
          onClose={requestClose}
          onPickChapter={(place) => {
            onSelectChapter(place);
            requestClose();
          }}
          onPickVerse={(place) => {
            onSelectVerse(place);
            requestClose();
          }}
        />
      </SheetContent>
    </Sheet>
  );
}

type Testament = '구약' | '신약';

interface ChapterPickerProps {
  books: BibleBook[];
  verses: readonly IndexedVerse[];
  bookIndex: number;
  chapterNumber: number;
  onClose: () => void;
  onPickChapter: (place: ChapterPlace) => void;
  onPickVerse: (place: VersePlace) => void;
}

/** What the sheet shows while it is open: a search, the books of a part of the Bible, and the chapters of the one opened. */
function ChapterPicker({
  books,
  verses,
  bookIndex,
  chapterNumber,
  onClose,
  onPickChapter,
  onPickVerse,
}: ChapterPickerProps) {
  const [query, setQuery] = useState('');
  const [testament, setTestament] = useState<Testament>(testamentOf(bookIndex));
  // It opens on the chapters of the book the reader is on: the chapter beside it is the one most wanted.
  const [opened, setOpened] = useState<number | null>(bookIndex);
  // The search whose verses were asked for, when its query named a book.
  const [askedVersesOf, setAskedVersesOf] = useState('');
  // Searched as the typing lets go: a look through every verse must not hold the next letter up.
  const typed = useDeferredValue(query);
  const hits = useMemo(() => searchVerses(verses, typed), [verses, typed]);

  /** Opens the chapters of the book at `index`, in the part of the Bible it is in. */
  const open = (index: number): void => {
    setQuery('');
    setTestament(testamentOf(index));
    // A book of one chapter is that chapter: there is nothing to choose.
    if (books[index]?.chapters.length === 1) onPickChapter({ bookIndex: index, chapterNumber: 1 });
    else setOpened(index);
  };

  // The chapter, or the book, the reader is on is in view.
  useEffect(() => {
    document
      .querySelector('[data-slot="sheet-content"] [data-here="true"]')
      ?.scrollIntoView({ block: 'center' });
  }, [opened]);

  const searched = query.trim();
  // A search looks through both parts of the Bible, wherever the sheet was.
  const showingChapters = opened !== null && searched === '';
  const found = findBooks(books, searched);
  const shown =
    searched === '' ? found.filter(({ index }) => testamentOf(index) === testament) : found;
  const book = opened !== null ? books[opened] : undefined;
  // A query that names a book is the book looked for: what it finds in the verses waits behind one more tap.
  const namesBook = found.some(({ book: named }) => bookIsNamed(named, searched));
  const versesWait = namesBook && askedVersesOf !== searched;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center gap-1 px-2 pt-2">
        {showingChapters && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="책 목록"
            className="size-11"
            onClick={() => setOpened(null)}
          >
            <ChevronLeft aria-hidden="true" className="size-5" />
          </Button>
        )}
        {/* Not a heading: the dialog is named 성경 찾기 for a screen reader once, by its title. */}
        <p className="min-w-0 flex-1 truncate px-2 text-lg font-semibold">
          {showingChapters && book !== undefined ? book.name : '성경 찾기'}
        </p>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="닫기"
          className="size-11"
          onClick={onClose}
        >
          <X aria-hidden="true" className="size-5" />
        </Button>
      </div>
      <div className="px-4 pt-1 pb-3">
        <label className="flex h-11 items-center gap-2 rounded-full bg-muted px-4">
          <Search aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
          <span className="sr-only">책 이름이나 말씀</span>
          <input
            type="search"
            placeholder="책 이름이나 말씀"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
          />
        </label>
      </div>
      {!showingChapters && searched === '' && (
        // The two parts of the Bible share the row, as the tabs they are.
        <div className="px-4 pb-3 [&_[role=radiogroup]>button]:flex-1">
          <Segmented<Testament>
            label="성경"
            options={[
              { value: '구약', label: '구약' },
              { value: '신약', label: '신약' },
            ]}
            value={testament}
            onChange={setTestament}
          />
        </div>
      )}
      {/* Made anew for every search, so that its results are shown from their first. */}
      <div
        key={searched}
        className="flex-1 overflow-y-auto px-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))"
      >
        {showingChapters && book !== undefined ? (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(44px,1fr))] gap-1.5">
            {book.chapters.map((chapter) => {
              const here = opened === bookIndex && chapter.number === chapterNumber;
              return (
                <button
                  key={chapter.number}
                  type="button"
                  data-here={here || undefined}
                  aria-label={`${book.name} ${chapter.number}장`}
                  aria-current={here ? 'true' : undefined}
                  onClick={() => {
                    if (opened !== null) {
                      onPickChapter({ bookIndex: opened, chapterNumber: chapter.number });
                    }
                  }}
                  className={cn(
                    // 44px and more in either direction: a column is never narrower than 44px, whatever the text size.
                    'min-h-11 rounded-full px-1 text-sm transition-opacity duration-150 active:opacity-75',
                    here
                      ? 'bg-primary font-medium text-primary-foreground'
                      : 'bg-secondary text-secondary-foreground'
                  )}
                >
                  {chapter.number}장
                </button>
              );
            })}
          </div>
        ) : searched === '' ? (
          <BookTiles shown={shown} bookIndex={bookIndex} onOpen={open} />
        ) : (
          <>
            {shown.length > 0 && <BookTiles shown={shown} bookIndex={bookIndex} onOpen={open} />}
            {hits.length > 0 && versesWait && (
              <button
                type="button"
                onClick={() => setAskedVersesOf(searched)}
                className="flex min-h-11 w-full items-center justify-center gap-1 rounded-lg px-3 text-sm text-muted-foreground active:bg-muted"
              >
                말씀 속에 {hits.length.toLocaleString('ko-KR')}절
                <ChevronRight aria-hidden="true" className="size-4" />
              </button>
            )}
            {hits.length > 0 && !versesWait && (
              <VerseSearchResults
                // Shown anew for every search, with its books shut again.
                key={searched}
                books={books}
                hits={hits}
                onPick={onPickVerse}
              />
            )}
            {shown.length === 0 && hits.length === 0 && (
              <p role="status" className="py-8 text-center text-muted-foreground">
                찾는 것이 없어요
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}

/** The books as tiles, three on a row: the one the reader is on is marked, and is in view. */
function BookTiles({
  shown,
  bookIndex,
  onOpen,
}: {
  shown: readonly { book: BibleBook; index: number }[];
  bookIndex: number;
  onOpen: (index: number) => void;
}) {
  return (
    <ul className="grid grid-cols-3 gap-2">
      {shown.map(({ book, index }) => {
        const here = index === bookIndex;
        return (
          <li key={book.index}>
            <button
              type="button"
              data-here={here || undefined}
              aria-current={here ? 'true' : undefined}
              onClick={() => onOpen(index)}
              className={cn(
                'min-h-11 w-full rounded-xl px-2 py-2.5 text-center text-sm leading-tight transition-colors duration-150 active:opacity-75',
                here
                  ? 'bg-primary font-medium text-primary-foreground'
                  : 'bg-secondary text-secondary-foreground'
              )}
            >
              {book.name}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
