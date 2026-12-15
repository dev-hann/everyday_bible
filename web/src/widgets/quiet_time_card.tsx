import { Button } from '../components/ui/button';
import { Card, CardContent } from '../components/ui/card';
import { Skeleton } from '../components/ui/skeleton';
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
        <CardContent role="status" aria-label="불러오는 중" className="flex flex-col gap-3 py-2">
          <Skeleton aria-hidden="true" className="h-3 w-32" />
          <Skeleton aria-hidden="true" className="h-6 w-4/5" />
          <Skeleton aria-hidden="true" className="h-4 w-full" />
          <Skeleton aria-hidden="true" className="h-4 w-11/12" />
          <Skeleton aria-hidden="true" className="h-4 w-2/3" />
          <Skeleton aria-hidden="true" className="h-3.5 w-20" />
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
          className="flex min-h-11 w-full flex-col items-start gap-1 rounded-xl p-4 text-left transition-colors duration-150 hover:bg-muted/50 active:bg-muted"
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
