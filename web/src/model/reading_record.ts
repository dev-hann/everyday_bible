import { shiftDate } from '../utils/local_date';

/** The days whose Quiet Time was read, as `2026-12-13`. */
export type ReadDays = readonly string[];

const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** The days out of what was stored: only what is a day, each once. What is not a list is nothing. */
export function parseReadDays(json: unknown): string[] {
  if (!Array.isArray(json)) return [];
  return [
    ...new Set(json.filter((day): day is string => typeof day === 'string' && DAY.test(day))),
  ];
}

/** Whether the Quiet Time of `date` was read. */
export function isRead(days: ReadDays, date: string): boolean {
  return days.includes(date);
}

/**
 * How many days in a row were read, up to today. A day that is not over is not
 * missed: when today is not read yet, the count starts from yesterday.
 */
export function streakOf(days: ReadDays, today: string): number {
  let count = 0;
  let day = isRead(days, today) ? today : shiftDate(today, -1);
  while (isRead(days, day)) {
    count += 1;
    day = shiftDate(day, -1);
  }
  return count;
}
