import { useEffect, useState } from 'react';
import { ChevronLeft, Search, X } from 'lucide-react';
import { cn } from 'cn';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '../components/ui/sheet';
import { Button } from '../components/ui/button';
import { testamentOf, type BibleBook } from '../model/bible';
import { useHistoryBack } from '../utils/use_history_back';
import { Segmented } from './segmented';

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
 * The chapter picker of the Bible reader, in a sheet from below: every book
 * of the part of the Bible chosen, and the chapters of the one opened. Shown
 * from its page, and closed by its own button, by Back, or by a chapter chosen.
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
      <SheetContent side="bottom" className="h-[88dvh] gap-0 p-0" showCloseButton={false}>
        <SheetHeader className="sr-only">
          <SheetTitle>성경 찾기</SheetTitle>
          <SheetDescription>책과 장을 골라요</SheetDescription>
        </SheetHeader>
        {/* Made anew each time the sheet is shown: it starts with the book the reader is on. */}
        <ChapterPicker
          books={books}
          bookIndex={bookIndex}
          chapterNumber={chapterNumber}
          onClose={requestClose}
          onPick={(index, number) => {
            onSelect(index, number);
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
  bookIndex: number;
  chapterNumber: number;
  onClose: () => void;
  onPick: (bookIndex: number, chapterNumber: number) => void;
}

/** What the sheet shows while it is open: a search, the books of a part of the Bible, and the chapters of the one opened. */
function ChapterPicker({ books, bookIndex, chapterNumber, onClose, onPick }: ChapterPickerProps) {
  const [query, setQuery] = useState('');
  const [testament, setTestament] = useState<Testament>(testamentOf(bookIndex));
  // It opens on the chapters of the book the reader is on: the chapter beside it is the one most wanted.
  const [opened, setOpened] = useState<number | null>(bookIndex);

  // The chapter the reader is on is in view.
  useEffect(() => {
    document
      .querySelector('[data-slot="sheet-content"] [data-here="true"]')
      ?.scrollIntoView({ block: 'center' });
  }, [opened]);

  const searched = query.trim();
  // A search looks through both parts of the Bible, wherever the sheet was.
  const showingChapters = opened !== null && searched === '';
  const shown = books
    .map((book, index) => ({ book, index }))
    .filter(
      ({ book, index }) =>
        book.name.includes(searched) && (searched !== '' || testamentOf(index) === testament)
    );
  const book = opened !== null ? books[opened] : undefined;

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
      <div className="flex-1 overflow-y-auto px-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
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
                  onClick={() => onPick(opened ?? 0, chapter.number)}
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
        ) : (
          <ul className="grid grid-cols-3 gap-2">
            {shown.map(({ book, index }) => {
              const here = index === bookIndex;
              return (
                <li key={book.index}>
                  <button
                    type="button"
                    aria-current={here ? 'true' : undefined}
                    onClick={() => {
                      // A book found by a search opens its chapters, as one browsed to does.
                      setQuery('');
                      setOpened(index);
                    }}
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
        )}
        {!showingChapters && shown.length === 0 && (
          <p role="status" className="py-8 text-center text-muted-foreground">
            찾는 책이 없어요
          </p>
        )}
      </div>
    </div>
  );
}
