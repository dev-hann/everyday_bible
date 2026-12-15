import { cn } from 'cn';
import { isRead, type ReadDays } from '../model/reading_record';
import { dayLabel, dayOfMonth, weekdayLabel } from '../utils/date_label';

interface WeekStripProps {
  /** The days on the row, oldest first, as `2026-12-09`. */
  days: readonly string[];
  /** The day chosen, as `2026-12-13`. */
  selected: string;
  /** Today, as `2026-12-13`: it is named, where the others have their weekday. */
  today: string;
  /** The days whose Quiet Time was read: they have a mark under the day. */
  read?: ReadDays;
  onSelect: (date: string) => void;
}

/** The last days on a row, to pick one of them in a tap. The day chosen is filled. */
export function WeekStrip({ days, selected, today, read = [], onSelect }: WeekStripProps) {
  return (
    // Seven days in the width of a 360px page, 44px each: the gap is 4px, and the row may bleed 4px into the padding.
    <div role="group" aria-label="최근 7일" className="-mx-1 grid grid-cols-7 gap-1">
      {days.map((date) => {
        const here = date === selected;
        const wasRead = isRead(read, date);
        return (
          <button
            key={date}
            type="button"
            aria-pressed={here}
            aria-label={wasRead ? `${dayLabel(date)}, 읽음` : dayLabel(date)}
            onClick={() => onSelect(date)}
            className={cn(
              'flex h-[72px] flex-col items-center justify-center gap-1 rounded-2xl transition-colors duration-150',
              here
                ? 'bg-primary text-primary-foreground'
                : 'bg-card text-foreground ring-1 ring-foreground/10 hover:bg-muted active:bg-muted'
            )}
          >
            <span className="text-[length:max(0.75rem,11px)] leading-4">
              {date === today ? '오늘' : weekdayLabel(date)}
            </span>
            <span className="text-lg leading-6 font-semibold tabular-nums">{dayOfMonth(date)}</span>
            {/* The mark is a shape as well as a colour: it tells a day read apart without one. */}
            <span
              aria-hidden="true"
              className={cn(
                'mt-0.5 size-1 rounded-full',
                wasRead ? 'bg-current' : 'bg-transparent'
              )}
            />
          </button>
        );
      })}
    </div>
  );
}
