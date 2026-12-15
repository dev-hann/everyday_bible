import { useEffect, useState } from 'react';
import { Check, LoaderCircle, Moon, Pause, Play } from 'lucide-react';
import { cn } from 'cn';
import type { AudioState } from '@gyo-community/audio';
import { Button } from '../components/ui/button';
import { Card, CardContent } from '../components/ui/card';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '../components/ui/sheet';
import { Skeleton } from '../components/ui/skeleton';
import { Slider } from '../components/ui/slider';
import type { AudioStatus } from '../provider/audio_notifier';
import { clock } from '../utils/clock';
import { useHistoryBack } from '../utils/use_history_back';

interface AudioPlayerBarProps {
  status: AudioStatus;
  playback: AudioState | null;
  /** How fast the audio plays, 1 as it was recorded. */
  speed: number;
  /** When the sleep timer pauses the audio, as a time in milliseconds; null with no timer. */
  sleepUntil: number | null;
  onToggle: () => void;
  onSeek: (positionMs: number) => void;
  onRetry: () => void;
  onSpeed: (speed: number) => void;
  /** Sets the sleep timer to pause at `at`, or takes it away for null. */
  onSleep: (at: number | null) => void;
  /** Whether the player takes a speed and a sleep timer; where it takes neither, neither is offered. */
  adjustable: boolean;
}

/** The speeds a tap goes through, then from the first again. */
const SPEEDS = [1, 1.25, 1.5, 2] as const;

/** What the sleep timer offers, in minutes; the first takes it away. */
const SLEEP_MINUTES = [0, 15, 30, 45, 60] as const;

const minutesLabel = (minutes: number): string => (minutes === 0 ? '끄기' : `${minutes}분`);

/**
 * The bar at the bottom of the reader: play or pause, where the audio is and
 * how long it is, and the way to another place in it, to another speed, and to
 * a time for it to stop.
 */
export function AudioPlayerBar({
  status,
  playback,
  speed,
  sleepUntil,
  onToggle,
  onSeek,
  onRetry,
  onSpeed,
  onSleep,
  adjustable,
}: AudioPlayerBarProps) {
  // Where the reader holds the thumb, until it is let go: only then is the player asked to go there.
  const [holding, setHolding] = useState<number | null>(null);
  const [picking, setPicking] = useState(false);
  // Back closes the choice of a time before it can leave the reader.
  const requestClose = useHistoryBack(picking, () => setPicking(false));
  const now = useNow(sleepUntil !== null);
  const left = sleepUntil === null ? null : Math.max(0, sleepUntil - now);

  if (status === 'failed') {
    return (
      <Card>
        <CardContent className="flex items-center justify-between gap-3 py-2">
          <span role="alert">오디오를 불러오지 못했어요</span>
          <Button type="button" variant="outline" className="h-11" onClick={onRetry}>
            다시 시도
          </Button>
        </CardContent>
      </Card>
    );
  }
  // Loading what was asked for, or the first of it before it can sound.
  const loading =
    status !== 'ready' ||
    playback === null ||
    playback.status === 'loading' ||
    playback.status === 'idle';
  const playing = playback?.status === 'playing';
  const duration = playback?.durationMs ?? -1;
  const position = playback?.positionMs ?? 0;

  return (
    <>
      <Card>
        <CardContent className="flex items-center gap-3 py-3">
          <Button
            type="button"
            size="icon-lg"
            aria-label={playing ? '일시정지' : '재생'}
            disabled={loading}
            onClick={onToggle}
            className="size-11 rounded-full disabled:opacity-100"
          >
            {loading ? (
              <LoaderCircle
                aria-hidden="true"
                className="size-5 animate-spin motion-reduce:animate-none"
              />
            ) : playing ? (
              <Pause aria-hidden="true" className="size-5" />
            ) : (
              <Play aria-hidden="true" className="size-5" />
            )}
          </Button>
          <div className="min-w-0 flex-1">
            {duration > 0 ? (
              <Slider
                thumbProps={{ 'aria-label': '재생 위치' }}
                value={[holding ?? Math.min(position, duration)]}
                max={duration}
                step={1000}
                // 44px to the finger on the slider itself: its thumb is smaller than it takes to move it.
                className="py-4"
                onValueChange={([value]) => setHolding(value)}
                onValueCommit={([value]) => {
                  setHolding(null);
                  onSeek(value);
                }}
              />
            ) : (
              <Skeleton className="h-7 w-full" />
            )}
            <div className="flex items-center justify-between gap-2">
              <div className="text-[length:max(0.75rem,11px)] leading-4 tabular-nums text-muted-foreground">
                {clock(holding ?? position)} / {duration > 0 ? clock(duration) : '--:--'}
              </div>
              {adjustable && (
                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    aria-label={left === null ? '수면 타이머' : `수면 타이머, ${clock(left)} 남음`}
                    aria-haspopup="dialog"
                    onClick={() => setPicking(true)}
                    className={cn(
                      'h-11 min-w-11 rounded-full px-2.5',
                      left !== null && 'bg-accent text-primary hover:bg-accent'
                    )}
                  >
                    <Moon aria-hidden="true" className="size-4" />
                    {left !== null && <span className="tabular-nums">{clock(left)}</span>}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    aria-label={`재생 속도 ${speed}배`}
                    onClick={() =>
                      onSpeed(SPEEDS[(SPEEDS.indexOf(speed as never) + 1) % SPEEDS.length] ?? 1)
                    }
                    className="h-11 min-w-11 rounded-full px-2.5 text-sm tabular-nums"
                  >
                    {speed}×
                  </Button>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
      <Sheet
        open={picking}
        onOpenChange={(next) => {
          if (!next) requestClose();
        }}
      >
        <SheetContent
          side="bottom"
          className="gap-0 pb-[calc(0.5rem+env(safe-area-inset-bottom))]"
          showCloseButton={false}
        >
          <SheetHeader>
            <SheetTitle>수면 타이머</SheetTitle>
            <SheetDescription>그 시간이 지나면 오디오가 멈춰요</SheetDescription>
          </SheetHeader>
          <div role="radiogroup" aria-label="수면 타이머" className="flex flex-col gap-1 px-4">
            {SLEEP_MINUTES.map((minutes) => {
              const checked = minutes === chosenMinutes(left);
              return (
                <button
                  key={minutes}
                  type="button"
                  role="radio"
                  aria-checked={checked}
                  onClick={() => {
                    onSleep(minutes === 0 ? null : Date.now() + minutes * 60_000);
                    requestClose();
                  }}
                  className="flex h-12 items-center justify-between rounded-xl px-4 text-left text-base transition-colors duration-150 hover:bg-muted active:bg-muted"
                >
                  {minutesLabel(minutes)}
                  <Check
                    aria-hidden="true"
                    className={cn('size-5 text-primary', !checked && 'invisible')}
                  />
                </button>
              );
            })}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}

/** The choice the timer on was made as: the shortest of them that still has that much time left. */
function chosenMinutes(left: number | null): number {
  if (left === null) return 0;
  const minutes = Math.ceil(left / 60_000);
  return SLEEP_MINUTES.find((choice) => choice >= minutes) ?? SLEEP_MINUTES.at(-1) ?? 60;
}

/** Now, as often as every second while `ticking`, and once otherwise. */
function useNow(ticking: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!ticking) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [ticking]);
  return now;
}
