import { useEffect } from 'react';
import { BookOpen } from 'lucide-react';
import { Button } from '../components/ui/button';
import { passageStart } from '../model/quiet_time';
import { bibleNotifier, useBible } from '../provider/bible_notifier';
import { AppBar } from '../widgets/app_bar';
import { AudioPlayerBar } from '../widgets/audio_player_bar';
import { ErrorStateView } from '../widgets/error_state_view';
import { Loading } from '../widgets/loading';
import { VerseText } from '../widgets/verse_text';
import { audioNotifier, useAudio } from '../provider/audio_notifier';
import { readingRecordNotifier } from '../provider/reading_record_notifier';
import { quietTimeNotifier, useQuietTime } from '../provider/quiet_time_notifier';
import { dayLabel } from '../utils/date_label';

interface QuietTimeViewProps {
  /** The day shown, as `2026-12-13`. */
  date: string;
  onBack: () => void;
  /** Opens the Bible, where the passage of the day has been gone to ahead of it. */
  onOpenBible: () => void;
}

/** The Quiet Time of one day: its day and passage, its title and summary, its verses, the way to the passage in the Bible, and the meditation audio under them. */
export function QuietTimeView({ date, onBack, onOpenBible }: QuietTimeViewProps) {
  const { status, quietTime } = useQuietTime(date);
  const bible = useBible();
  // Where the passage begins in the Bible, once the Bible says it has it.
  const start = quietTime === null ? null : passageStart(bible.books, quietTime);
  const reader = quietTimeNotifier(date);
  const audio = useAudio();
  const player = audioNotifier();
  const record = readingRecordNotifier();
  const data = quietTime?.data;

  // The meditation of the day is prepared as soon as the day is read: its title names it.
  useEffect(() => {
    if (data !== undefined) void player.open(date, data.title);
  }, [date, data, player]);

  // The day is read once its Quiet Time is on the page: a day that could not be read is not.
  useEffect(() => {
    if (quietTime !== null) record.markRead(date);
  }, [date, quietTime, record]);

  return (
    <>
      <AppBar title="큐티" onBack={onBack} />
      <main className="mx-auto w-full max-w-2xl flex-1 px-5 pt-6 pb-[160px]">
        {status === 'loading' && <Loading />}
        {status === 'failed' && (
          <ErrorStateView message="큐티를 불러오지 못했어요" onRetry={() => reader.retry()} />
        )}
        {quietTime !== null && (
          <>
            <p className="text-center text-sm text-muted-foreground">
              {dayLabel(quietTime.data.date)} · {quietTime.data.bibleName} {quietTime.data.chapter}
            </p>
            <h2 className="pt-3 text-center text-2xl leading-snug font-semibold">
              {quietTime.data.title}
            </h2>
            {quietTime.data.summary && (
              <p className="pt-4 text-base leading-relaxed text-muted-foreground">
                {quietTime.data.summary}
              </p>
            )}
            <div className="pt-8">
              {quietTime.verses.map((verse, at) => (
                <VerseText key={at} number={verse.verse} text={verse.text} />
              ))}
            </div>
            {start !== null && (
              <div className="pt-8">
                <Button
                  type="button"
                  variant="outline"
                  className="h-11 w-full"
                  onClick={() => {
                    bibleNotifier().showVerse(start);
                    onOpenBible();
                  }}
                >
                  <BookOpen aria-hidden="true" />
                  성경에서 보기
                </Button>
              </div>
            )}
          </>
        )}
      </main>
      {audio.status !== 'idle' && (
        <div className="fixed inset-x-0 bottom-0 z-10 p-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))]">
          <div className="mx-auto max-w-2xl">
            <AudioPlayerBar
              status={audio.status}
              playback={audio.playback}
              speed={audio.speed}
              sleepUntil={audio.sleepUntil}
              onToggle={() => player.toggle()}
              onSeek={(positionMs) => player.seek(positionMs)}
              onRetry={() => void player.open(date, data?.title ?? '묵상')}
              onSpeed={(speed) => player.setSpeed(speed)}
              onSleep={(at) => player.sleepUntil(at)}
              adjustable={audio.adjustable}
            />
          </div>
        </div>
      )}
    </>
  );
}
