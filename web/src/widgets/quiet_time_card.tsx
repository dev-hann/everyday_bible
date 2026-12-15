import { ArrowRight, Check } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card, CardContent } from '../components/ui/card';
import { Skeleton } from '../components/ui/skeleton';
import type { QuietTimeDay } from '../provider/quiet_time_dashboard_notifier';
import { dayLabel } from '../utils/date_label';

interface QuietTimeCardProps {
  day: QuietTimeDay;
  onRetry: () => void;
  /** Opens the Quiet Time of the day. */
  onRead: () => void;
  /** Whether the Quiet Time of the day was read. */
  read?: boolean;
}

/** The card of a day at the top of its tab: the day and its passage, its title and its summary, and the way into it. */
export function QuietTimeCard({ day, onRetry, onRead, read = false }: QuietTimeCardProps) {
  if (day.status === 'loading') {
    return (
      <Card className="gap-0 py-0">
        <CardContent role="status" aria-label="불러오는 중" className="flex flex-col gap-3 p-5">
          <Skeleton aria-hidden="true" className="h-4 w-40" />
          <Skeleton aria-hidden="true" className="h-7 w-4/5" />
          <Skeleton aria-hidden="true" className="h-4 w-full" />
          <Skeleton aria-hidden="true" className="h-4 w-11/12" />
          <Skeleton aria-hidden="true" className="h-4 w-2/3" />
          <Skeleton aria-hidden="true" className="h-11 w-24 rounded-full" />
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
  const { date, title, bibleName, chapter, summary } = day.data;
  return (
    <Card className="gap-0 py-0">
      <CardContent className="flex flex-col items-start gap-3 p-5">
        <div className="flex w-full items-start justify-between gap-3">
          <p className="text-sm text-muted-foreground">
            {dayLabel(date)} · {bibleName} {chapter}
          </p>
          {read && (
            <p className="flex shrink-0 items-center gap-1 text-sm text-primary">
              <Check aria-hidden="true" className="size-4" />
              읽음
            </p>
          )}
        </div>
        <h2 className="text-2xl leading-snug font-semibold">{title}</h2>
        {summary && <p className="text-base leading-relaxed text-muted-foreground">{summary}</p>}
        <Button type="button" className="mt-1 h-11 rounded-full px-5" onClick={onRead}>
          읽기
          <ArrowRight aria-hidden="true" className="size-4" />
        </Button>
      </CardContent>
    </Card>
  );
}
