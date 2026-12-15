import { useState } from 'react';
import { ChevronLeft, ChevronRight, List } from 'lucide-react';
import { chapterAfter, chapterBefore, type ChapterPlace } from '../model/bible';
import { Button } from '../components/ui/button';
import { bibleNotifier, useBible } from '../provider/bible_notifier';
import { AppBar } from '../widgets/app_bar';
import { ChapterSheet } from '../widgets/chapter_sheet';
import { ErrorStateView } from '../widgets/error_state_view';
import { Loading } from '../widgets/loading';
import { BottomTabs } from '../widgets/bottom_tabs';
import { VerseText } from '../widgets/verse_text';

/** What a tab needs to open the other tabs. */
export interface TabProps {
  onOpenBible: () => void;
  onOpenQuietTime: () => void;
  onOpenSettings: () => void;
}

/** The Bible reader: one chapter, the chapters around it, and the way to every other. */
export function BibleView(tabs: TabProps) {
  const bible = useBible();
  const notifier = bibleNotifier();
  const [picking, setPicking] = useState(false);
  const book = bible.books[bible.bookIndex];
  const chapter = book?.chapters[bible.chapterNumber - 1];
  const shown: ChapterPlace = { bookIndex: bible.bookIndex, chapterNumber: bible.chapterNumber };
  const ready = bible.status === 'ready' && book !== undefined && chapter !== undefined;
  const before = ready ? chapterBefore(bible.books, shown) : null;
  const after = ready ? chapterAfter(bible.books, shown) : null;

  // Another chapter is read from its first verse, wherever this one was read to.
  const show = (place: ChapterPlace): void => {
    notifier.showChapter(place.bookIndex, place.chapterNumber);
    window.scrollTo(0, 0);
  };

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
          <div>
            {chapter.verses.map((verse, at) => (
              <VerseText key={at} number={at + 1} text={verse} />
            ))}
          </div>
        )}
      </main>
      {ready && (
        <ChapterSheet
          open={picking}
          onClose={() => setPicking(false)}
          books={bible.books}
          bookIndex={bible.bookIndex}
          chapterNumber={bible.chapterNumber}
          onSelect={(bookIndex, chapterNumber) => show({ bookIndex, chapterNumber })}
        />
      )}
      <BottomTabs current="bible" {...tabs} />
    </>
  );
}
