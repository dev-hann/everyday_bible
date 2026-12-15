import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { endOfDay, parseISO, startOfDay } from 'date-fns';
import { ko } from 'date-fns/locale';
import { cn } from 'cn';
import { Calendar } from '../components/ui/calendar';
import { AppBar } from '../widgets/app_bar';
import { BottomTabs } from '../widgets/bottom_tabs';
import { QuietTimeCard } from '../widgets/quiet_time_card';
import { WeekStrip } from '../widgets/week_strip';
import {
  quietTimeDashboardNotifier,
  useQuietTimeDashboard,
} from '../provider/quiet_time_dashboard_notifier';
import { localDateOf, shiftDate } from '../utils/local_date';
import type { TabProps } from './bible_view';

interface QuietTimeDashboardViewProps extends TabProps {
  /** Opens the Quiet Time of `date` (`2026-12-13`). */
  onRead: (date: string) => void;
}

/** The Quiet Time tab: the day chosen on top, the last days under it to hop between, and the calendar for the rest. */
export function QuietTimeDashboardView({ onRead, ...tabs }: QuietTimeDashboardViewProps) {
  const dashboard = quietTimeDashboardNotifier();
  const { date, days } = useQuietTimeDashboard();
  const day = days[date];
  const [calendarOpen, setCalendarOpen] = useState(false);
  const today = dashboard.lastDay();
  const week = Array.from({ length: 7 }, (_, at) => shiftDate(today, at - 6)).filter(
    (day) => day >= dashboard.firstDay()
  );

  return (
    <>
      <AppBar title="Quiet Time" />
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 px-4 pt-4 pb-[calc(88px+env(safe-area-inset-bottom))]">
        {day !== undefined && (
          <QuietTimeCard day={day} onRetry={() => dashboard.retry()} onRead={() => onRead(date)} />
        )}
        <WeekStrip
          days={week}
          selected={date}
          today={today}
          onSelect={(day) => dashboard.select(day)}
        />
        <div>
          <button
            type="button"
            aria-expanded={calendarOpen}
            onClick={() => setCalendarOpen((open) => !open)}
            className="flex h-11 w-full items-center justify-between rounded-xl px-4 text-left text-base font-medium transition-colors duration-150 hover:bg-muted active:bg-muted"
          >
            <span>달력</span>
            <ChevronDown
              aria-hidden="true"
              className={cn(
                'size-4 text-muted-foreground transition-transform duration-150',
                calendarOpen && 'rotate-180'
              )}
            />
          </button>
          {calendarOpen && (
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
              today={parseISO(today)}
              startMonth={parseISO(dashboard.firstDay())}
              endMonth={parseISO(today)}
              disabled={{
                before: startOfDay(parseISO(dashboard.firstDay())),
                after: endOfDay(parseISO(today)),
              }}
              labels={{ labelPrevious: () => '지난 달', labelNext: () => '다음 달' }}
              onDayClick={(day) => dashboard.select(localDateOf(day))}
            />
          )}
        </div>
      </main>
      <BottomTabs current="quiet-time" {...tabs} />
    </>
  );
}
