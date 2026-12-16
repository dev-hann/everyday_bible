import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, List } from 'lucide-react';
import { chapterAfter, chapterBefore, type ChapterPlace, type VersePlace } from '../model/bible';
import type { IndexedVerse } from '../model/bible_search';
import { Button } from '../components/ui/button';
import { bibleNotifier, useBible } from '../provider/bible_notifier';
import { AppBar } from '../widgets/app_bar';
import { ChapterSheet } from '../widgets/chapter_sheet';
import { ErrorStateView } from '../widgets/error_state_view';
import { Loading } from '../widgets/loading';
import { BottomTabs } from '../widgets/bottom_tabs';
import { VerseText } from '../widgets/verse_text';
import { homePath, setScrollPosition } from '../utils/router';

/** What a tab needs to open the other tabs. */
export interface TabProps {
  onOpenBible: () => void;
  onOpenQuietTime: () => void;
  onOpenSettings: () => void;
}

const NONE: readonly IndexedVerse[] = [];

/** The app bar over the verses, 56px high, and the air a verse comes back under it with. */
const BAR = 56;
const AIR = 8;

/**
 * The verse the reader is on: the first that begins under the app bar, so that it is read from its
 * start. The last verse when every verse has begun above the bar.
 */
function firstInView(verses: HTMLElement): number {
  for (let at = 0; at < verses.children.length; at++) {
    if ((verses.children[at] as HTMLElement).getBoundingClientRect().top >= BAR) return at + 1;
  }
  return verses.children.length;
}

/** The Bible reader: one chapter, the chapters around it, and the way to every other. */
export function BibleView(tabs: TabProps) {
  const bible = useBible();
  const notifier = bibleNotifier();
  const [picking, setPicking] = useState(false);
  // A verse the reader was taken to by name is pointed out for a moment, so that it is found: one
  // picked in the sheet, and one the reader was taken to before this page was shown, as from the
  // Quiet Time.
  const [marked, setMarked] = useState<number | null>(() =>
    bible.status === 'ready' && bible.sought ? bible.verseNumber : null
  );
  const verses = useRef<HTMLDivElement>(null);
  const { bookIndex, chapterNumber } = bible;
  const book = bible.books[bookIndex];
  const chapter = book?.chapters[chapterNumber - 1];
  const shown: ChapterPlace = { bookIndex, chapterNumber };
  const ready = bible.status === 'ready' && book !== undefined && chapter !== undefined;
  const before = ready ? chapterBefore(bible.books, shown) : null;
  const after = ready ? chapterAfter(bible.books, shown) : null;

  // Another chapter is read from its first verse, wherever this one was read to.
  const show = (place: ChapterPlace): void => {
    setMarked(null);
    notifier.showChapter(place.bookIndex, place.chapterNumber);
  };
  // A verse a search found is gone to, and pointed out for a moment so that it is found there.
  const goTo = (place: VersePlace): void => {
    notifier.showVerse(place);
    setMarked(place.verseNumber);
  };

  // The chapter opens where the reader is in it: under the verse they were on, or at its top for its
  // first verse. `App` scrolls a page to where it was left once its parts have run their own effects,
  // so that scroll is told where this one went.
  useLayoutEffect(() => {
    if (!ready) return;
    const verse = notifier.verseAt();
    const element = verses.current?.children.item(verse - 1);
    // Where the verse is in the page; the first verse of a chapter is the top of the page.
    const top =
      verse > 1 && element instanceof HTMLElement
        ? element.getBoundingClientRect().top + window.scrollY
        : BAR + AIR;
    const offset = Math.max(0, top - BAR - AIR);
    setScrollPosition(homePath, offset);
    window.scrollTo(0, offset);
    // The verse the chapter was last taken to is among what this waits for: a verse of the chapter
    // shown takes the reader there without the chapter changing.
  }, [ready, notifier, bookIndex, chapterNumber, bible.verseNumber]);

  // The verse in view is where the reader is, told as they go: it is what is kept, and where the chapter
  // opens again. Only a scroll moves the reader on — a chapter shown, or a verse gone to, is told by the
  // notifier itself — and a page that is gone has no verses left to read the place from.
  useEffect(() => {
    if (!ready) return;
    const onScroll = (): void => {
      if (verses.current !== null) notifier.readTo(firstInView(verses.current));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [ready, notifier]);

  // The verse pointed out stops being so after a moment.
  useEffect(() => {
    if (marked === null) return;
    const timer = window.setTimeout(() => setMarked(null), 2500);
    return () => window.clearTimeout(timer);
  }, [marked]);

  return (
    <>
      <AppBar
        title={ready ? `${book.name} ${chapter.number}장` : '성경'}
        actions={
          <>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="이전 장"
              disabled={before === null}
              className="size-11"
              onClick={() => {
                if (before !== null) show(before);
              }}
            >
              <ChevronLeft aria-hidden="true" className="size-5" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="다음 장"
              disabled={after === null}
              className="size-11"
              onClick={() => {
                if (after !== null) show(after);
              }}
            >
              <ChevronRight aria-hidden="true" className="size-5" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="성경 찾기"
              disabled={!ready}
              className="mr-1 size-11"
              onClick={() => setPicking(true)}
            >
              <List aria-hidden="true" className="size-5" />
            </Button>
          </>
        }
      />
      <main className="mx-auto w-full max-w-2xl flex-1 px-5 pt-4 pb-[calc(88px+env(safe-area-inset-bottom))]">
        {bible.status === 'loading' && <Loading />}
        {bible.status === 'failed' && (
          <ErrorStateView message="성경을 불러오지 못했어요" onRetry={() => void notifier.load()} />
        )}
        {ready && (
          <div ref={verses}>
            {chapter.verses.map((verse, at) => (
              <VerseText key={at} number={at + 1} text={verse} marked={marked === at + 1} />
            ))}
          </div>
        )}
        {ready && after !== null && (
          <div className="pt-8">
            {/* Where the chapter ends, the next is one tap away: the bar's arrow is far above by then. */}
            <Button
              type="button"
              variant="outline"
              className="h-11 w-full"
              onClick={() => {
                if (after !== null) show(after);
              }}
            >
              <ChevronRight aria-hidden="true" />
              다음 장: {bible.books[after.bookIndex]?.name} {after.chapterNumber}장
            </Button>
          </div>
        )}
      </main>
      {ready && (
        <ChapterSheet
          open={picking}
          onClose={() => setPicking(false)}
          books={bible.books}
          // Made to be searched the first time the sheet is shown: a search costs nothing until one is made.
          verses={picking ? notifier.verseIndex() : NONE}
          bookIndex={bible.bookIndex}
          chapterNumber={bible.chapterNumber}
          onSelectChapter={(place) => notifier.showChapter(place.bookIndex, place.chapterNumber)}
          onSelectVerse={goTo}
        />
      )}
      <BottomTabs current="bible" {...tabs} />
    </>
  );
}
