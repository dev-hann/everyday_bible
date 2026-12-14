import { useState } from 'react';
import { LoaderCircle, Pause, Play } from 'lucide-react';
import type { AudioState } from '@gyo-community/audio';
import { Button } from '../components/ui/button';
import { Card, CardContent } from '../components/ui/card';
import { Skeleton } from '../components/ui/skeleton';
import { Slider } from '../components/ui/slider';
import type { AudioStatus } from '../provider/audio_notifier';
import { clock } from '../utils/clock';

interface AudioPlayerBarProps {
  status: AudioStatus;
  playback: AudioState | null;
  onToggle: () => void;
  onSeek: (positionMs: number) => void;
  onRetry: () => void;
}

/**
 * The bar at the bottom of the reader: play or pause, where the audio is and
 * how long it is, and the way to another place in it.
 */
export function AudioPlayerBar({
  status,
  playback,
  onToggle,
  onSeek,
  onRetry,
}: AudioPlayerBarProps) {
  // Where the reader holds the thumb, until it is let go: only then is the player asked to go there.
  const [holding, setHolding] = useState<number | null>(null);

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
          <div className="text-[length:max(0.75rem,11px)] leading-4 tabular-nums text-muted-foreground">
            {clock(holding ?? position)} / {duration > 0 ? clock(duration) : '--:--'}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
