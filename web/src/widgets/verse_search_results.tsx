import { useMemo, useState, type ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';
import { cn } from 'cn';
import type { BibleBook, VersePlace } from '../model/bible';
import type { VerseHit } from '../model/bible_search';

/** Few enough to show every verse found at once, as a list to read down. More stand by their book, shut until opened. */
const A_LIST = 20;

interface VerseSearchResultsProps {
  /** The books of the Bible, to name the verses found. */
  books: readonly BibleBook[];
  hits: readonly VerseHit[];
  /** The reader goes to the verse picked. */
  onPick: (place: VersePlace) => void;
}

/**
 * The verses a search found: by their book, in the order of the Bible, with what was looked for
 * pointed out in each. Shown anew for every search, so that the books opened are the last search's.
 */
export function VerseSearchResults({ books, hits, onPick }: VerseSearchResultsProps) {
  const groups = useMemo(() => {
    const byBook = new Map<number, VerseHit[]>();
    for (const hit of hits) {
      byBook.set(hit.bookIndex, [...(byBook.get(hit.bookIndex) ?? []), hit]);
    }
    return [...byBook].map(([bookIndex, found]) => ({ bookIndex, found }));
  }, [hits]);
  const [opened, setOpened] = useState<ReadonlySet<number>>(
    () => new Set(hits.length <= A_LIST ? groups.map((group) => group.bookIndex) : [])
  );

  return (
    <div>
      <p className="px-3 pb-2 text-xs text-muted-foreground tabular-nums">
        {hits.length.toLocaleString('ko-KR')}절
      </p>
      <ul className="flex flex-col gap-1">
        {groups.map(({ bookIndex, found }) => {
          const book = books[bookIndex];
          const open = opened.has(bookIndex);
          return (
            <li key={bookIndex}>
              <button
                type="button"
                aria-expanded={open}
                aria-label={`${book?.name} ${found.length}절`}
                onClick={() =>
                  setOpened((before) => {
                    const after = new Set(before);
                    if (open) after.delete(bookIndex);
                    else after.add(bookIndex);
                    return after;
                  })
                }
                className="flex min-h-11 w-full items-center justify-between gap-2 rounded-lg px-3 text-left text-sm font-medium active:bg-muted"
              >
                <span className="min-w-0 truncate">{book?.name}</span>
                <span className="flex shrink-0 items-center gap-1 text-muted-foreground tabular-nums">
                  {found.length}절
                  <ChevronRight
                    aria-hidden="true"
                    className={cn('size-4 transition-transform', open && 'rotate-90')}
                  />
                </span>
              </button>
              {open && (
                <ul className="pb-1">
                  {found.map((hit) => (
                    <li key={`${hit.chapterNumber}:${hit.verseNumber}`}>
                      <button
                        type="button"
                        // Named as it reads: the reference, then the verse, whatever lies between its parts.
                        aria-label={`${book?.name} ${hit.chapterNumber}:${hit.verseNumber} ${hit.text}`}
                        onClick={() =>
                          onPick({
                            bookIndex: hit.bookIndex,
                            chapterNumber: hit.chapterNumber,
                            verseNumber: hit.verseNumber,
                          })
                        }
                        className="flex min-h-11 w-full flex-col items-stretch gap-0.5 rounded-lg px-3 py-2 text-left active:bg-muted"
                      >
                        <span className="text-xs leading-5 text-muted-foreground tabular-nums">
                          {book?.name} {hit.chapterNumber}:{hit.verseNumber}
                        </span>
                        <span className="text-sm leading-relaxed">{pointedOut(hit)}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** The text of a verse found, with what was looked for pointed out wherever it is in it. */
function pointedOut(hit: VerseHit): ReactNode {
  const parts: ReactNode[] = [];
  let from = 0;
  hit.matches.forEach((match, at) => {
    // One found inside another is left to it.
    if (match.from < from) return;
    parts.push(
      hit.text.slice(from, match.from),
      <mark key={at} className="rounded-xs bg-primary/20 text-foreground">
        {hit.text.slice(match.from, match.to)}
      </mark>
    );
    from = match.to;
  });
  parts.push(hit.text.slice(from));
  return parts;
}
