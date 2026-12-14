import { endOfDay, parseISO, startOfDay } from 'date-fns';
import { ko } from 'date-fns/locale';
import { Calendar } from '../components/ui/calendar';
import { AppBar } from '../widgets/app_bar';
import { BottomTabs } from '../widgets/bottom_tabs';
import { QuietTimeCard } from '../widgets/quiet_time_card';
import {
  quietTimeDashboardNotifier,
  useQuietTimeDashboard,
} from '../provider/quiet_time_dashboard_notifier';
import { localDateOf } from '../utils/local_date';
import type { TabProps } from './bible_view';

interface QuietTimeDashboardViewProps extends TabProps {
  /** Opens the Quiet Time of `date` (`2026-12-13`). */
  onRead: (date: string) => void;
}

/** The Quiet Time tab: a calendar to pick a day, and the card of that day. */
export function QuietTimeDashboardView({ onRead, ...tabs }: QuietTimeDashboardViewProps) {
  const dashboard = quietTimeDashboardNotifier();
  const { date, days } = useQuietTimeDashboard();
  const day = days[date];

  return (
    <div className="flex min-h-dvh flex-col">
      <AppBar title="Quite Time" />
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 px-4 pt-4 pb-[calc(80px+env(safe-area-inset-bottom))]">
        <Calendar
          // The grid fills the width, so that a day is 44px and more to the finger; the arrows and the caption as well.
          className="[--cell-size:--spacing(11)]"
          classNames={{
            root: 'w-full',
            weekday:
              'flex-1 rounded-(--cell-radius) text-center text-[0.8rem] font-normal text-muted-foreground select-none',
          }}
          mode="single"
          locale={ko}
          selected={parseISO(date)}
          defaultMonth={parseISO(date)}
          today={parseISO(dashboard.lastDay())}
          startMonth={parseISO(dashboard.firstDay())}
          endMonth={parseISO(dashboard.lastDay())}
          disabled={{
            before: startOfDay(parseISO(dashboard.firstDay())),
            after: endOfDay(parseISO(dashboard.lastDay())),
          }}
          labels={{ labelPrevious: () => '지난 달', labelNext: () => '다음 달' }}
          onDayClick={(day) => dashboard.select(localDateOf(day))}
        />
        {day !== undefined && (
          <QuietTimeCard day={day} onRetry={() => dashboard.retry()} onRead={() => onRead(date)} />
        )}
      </main>
      <BottomTabs current="quiet-time" {...tabs} />
    </div>
  );
}
