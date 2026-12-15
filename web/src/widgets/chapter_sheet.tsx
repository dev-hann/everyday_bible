import { useEffect, useState } from 'react';
import { ChevronDown, Search } from 'lucide-react';
import { cn } from 'cn';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '../components/ui/sheet';
import type { BibleBook } from '../model/bible';
import { useHistoryBack } from '../utils/use_history_back';

interface ChapterSheetProps {
  open: boolean;
  onClose: () => void;
  books: BibleBook[];
  bookIndex: number;
  chapterNumber: number;
  /** The reader goes to a chapter: the sheet closes itself. */
  onSelect: (bookIndex: number, chapterNumber: number) => void;
}

/**
 * The chapter picker of the Bible reader, in a sheet from the side: every
 * book, and the chapters of the ones opened. Shown from its page, and closed
 * by its own button, by Back, or by a chapter chosen.
 */
export function ChapterSheet({
  open,
  onClose,
  books,
  bookIndex,
  chapterNumber,
  onSelect,
}: ChapterSheetProps) {
  const requestClose = useHistoryBack(open, onClose);

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (!next) requestClose();
      }}
    >
      <SheetContent side="left" className="w-[85%] max-w-sm gap-0 p-0" showCloseButton={false}>
        <SheetHeader className="sr-only">
          <SheetTitle>성경 찾기</SheetTitle>
          <SheetDescription>책과 장을 골라요</SheetDescription>
        </SheetHeader>
        {/* Made anew each time the sheet is shown: it starts with the book the reader is on. */}
        <ChapterPicker
          books={books}
          bookIndex={bookIndex}
          chapterNumber={chapterNumber}
          onPick={(index, number) => {
            onSelect(index, number);
            requestClose();
          }}
        />
      </SheetContent>
    </Sheet>
  );
}

interface ChapterPickerProps {
  books: BibleBook[];
  bookIndex: number;
  chapterNumber: number;
  onPick: (bookIndex: number, chapterNumber: number) => void;
}

/** What the sheet shows while it is open: a search, the books, and the chapters of the ones opened. */
function ChapterPicker({ books, bookIndex, chapterNumber, onPick }: ChapterPickerProps) {
  const [query, setQuery] = useState('');
  const [opened, setOpened] = useState<ReadonlySet<number>>(() => new Set([bookIndex]));

  // The chapter the reader is on is in view.
  useEffect(() => {
    document
      .querySelector('[data-slot="sheet-content"] [data-here="true"]')
      ?.scrollIntoView({ block: 'center' });
  }, []);

  const searched = query.trim();
  const searching = searched !== '';
  const shown = books
    .map((book, index) => ({ book, index }))
    .filter(({ book }) => book.name.includes(searched));
  const toggle = (index: number): void => {
    setOpened((before) => {
      const next = new Set(before);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  };

  return (
    <>
      <div className="p-4">
        <label className="flex h-11 items-center gap-2 rounded-lg bg-muted px-3">
          <Search aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
          <span className="sr-only">책 찾기</span>
          <input
            type="search"
            placeholder="책 이름"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
          />
        </label>
      </div>
      <div className="flex-1 overflow-y-auto px-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
        <ul>
          {shown.map(({ book, index }) => {
            const spread = searching || opened.has(index);
            return (
              <li key={book.index}>
                <button
                  type="button"
                  aria-expanded={spread}
                  onClick={() => toggle(index)}
                  className="flex min-h-11 w-full items-center justify-between rounded-lg px-3 text-left text-base transition-colors duration-150 hover:bg-muted active:bg-muted"
                >
                  <span className={cn(index === bookIndex && 'font-semibold')}>{book.name}</span>
                  {!searching && (
                    <ChevronDown
                      aria-hidden="true"
                      className={cn(
                        'size-4 text-muted-foreground transition-transform',
                        spread && 'rotate-180'
                      )}
                    />
                  )}
                </button>
                {spread && (
                  // A grid, not a wrapping row: the chapters of a column keep their place, whatever a chip's width.
                  <div className="grid grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))] gap-1.5 pb-3">
                    {book.chapters.map((chapter) => {
                      const here = index === bookIndex && chapter.number === chapterNumber;
                      return (
                        <button
                          key={chapter.number}
                          type="button"
                          data-here={here || undefined}
                          aria-label={`${book.name} ${chapter.number}장`}
                          aria-current={here ? 'true' : undefined}
                          onClick={() => onPick(index, chapter.number)}
                          className={cn(
                            // 44px and more in either direction: a column is never narrower than 2.75rem.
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
                )}
              </li>
            );
          })}
        </ul>
        {shown.length === 0 && (
          <p role="status" className="py-8 text-center text-muted-foreground">
            찾는 책이 없어요
          </p>
        )}
      </div>
    </>
  );
}
