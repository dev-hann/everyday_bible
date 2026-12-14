import { LoaderCircle } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card, CardContent } from '../components/ui/card';
import type { QuietTimeDay } from '../provider/quiet_time_dashboard_notifier';

interface QuietTimeCardProps {
  day: QuietTimeDay;
  onRetry: () => void;
  /** Opens the Quiet Time of the day. */
  onRead: () => void;
}

/** The card under the calendar: the day's title and passage, which opens the reader of the day. */
export function QuietTimeCard({ day, onRetry, onRead }: QuietTimeCardProps) {
  if (day.status === 'loading') {
    return (
      <Card>
        <CardContent role="status" aria-label="불러오는 중" className="flex justify-center py-8">
          <LoaderCircle
            aria-hidden="true"
            className="size-7 animate-spin text-primary motion-reduce:animate-none"
          />
        </CardContent>
      </Card>
    );
  }
  if (day.status === 'failed' || day.data === null) {
    return (
      <Card>
        <CardContent className="flex items-center justify-between gap-3 py-2">
          <span role="alert">이 날의 큐티를 불러오지 못했어요</span>
          <Button type="button" variant="outline" className="h-11" onClick={onRetry}>
            다시 시도
          </Button>
        </CardContent>
      </Card>
    );
  }
  const { title, bibleName, chapter, summary } = day.data;
  return (
    <Card className="py-0">
      <CardContent className="p-0">
        <button
          type="button"
          onClick={onRead}
          className="flex min-h-11 w-full flex-col items-start gap-1 rounded-xl p-4 text-left hover:bg-muted/50"
        >
          <span className="text-lg font-semibold">{title}</span>
          <span className="text-sm text-muted-foreground">
            {bibleName} {chapter}
          </span>
          {summary && <span className="pt-1 text-base">{summary}</span>}
          <span className="pt-2 text-sm text-primary">자세히 보기..</span>
        </button>
      </CardContent>
    </Card>
  );
}
