import { format, parseISO } from 'date-fns';
import { ko } from 'date-fns/locale';

/** A day as it is read aloud: `2026-12-13` is `12월 13일 토요일`. */
export function dayLabel(date: string): string {
  return format(parseISO(date), 'MMMM d일 EEEE', { locale: ko });
}

/** The day of the month alone, `13`, in figures that line up. */
export function dayOfMonth(date: string): string {
  return format(parseISO(date), 'd');
}

/** The weekday alone, `토`. */
export function weekdayLabel(date: string): string {
  return format(parseISO(date), 'EEE', { locale: ko });
}
