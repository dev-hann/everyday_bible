import { useState } from 'react';
import { List } from 'lucide-react';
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

/** The Bible reader: one chapter, and the way to every other. */
export function BibleView(tabs: TabProps) {
  const bible = useBible();
  const notifier = bibleNotifier();
  const [picking, setPicking] = useState(false);
  const book = bible.books[bible.bookIndex];
  const chapter = book?.chapters[bible.chapterNumber - 1];

  return (
    <div className="flex min-h-dvh flex-col">
      <AppBar
        title={
          book !== undefined && chapter !== undefined ? `${book.name} ${chapter.number}장` : '성경'
        }
        actions={
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="성경 찾기"
            disabled={bible.status !== 'ready'}
            className="mr-1 size-11"
            onClick={() => setPicking(true)}
          >
            <List aria-hidden="true" className="size-5" />
          </Button>
        }
      />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 pt-4 pb-[calc(5rem+env(safe-area-inset-bottom))]">
        {bible.status === 'loading' && <Loading />}
        {bible.status === 'failed' && (
          <ErrorStateView message="성경을 불러오지 못했어요" onRetry={() => void notifier.load()} />
        )}
        {bible.status === 'ready' && chapter !== undefined && (
          <div>
            {chapter.verses.map((verse, at) => (
              <VerseText key={at} number={at + 1} text={verse} />
            ))}
          </div>
        )}
      </main>
      {book !== undefined && chapter !== undefined && (
        <ChapterSheet
          open={picking}
          onClose={() => setPicking(false)}
          books={bible.books}
          bookIndex={bible.bookIndex}
          chapterNumber={bible.chapterNumber}
          onSelect={(bookIndex, chapterNumber) => notifier.showChapter(bookIndex, chapterNumber)}
        />
      )}
      <BottomTabs current="bible" {...tabs} />
    </div>
  );
}
