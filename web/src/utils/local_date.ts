const pad = (value: number) => String(value).padStart(2, '0');

/** The day of `date` where the device is, as `2026-12-13`. */
export function localDateOf(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/**
 * The day `days` from `date` (`2026-12-13`), as `2026-12-14`; a negative count goes back.
 * Noon is taken for the hour, so that a day the clock is changed on is as long as any other.
 */
export function shiftDate(date: string, days: number): string {
  const shifted = new Date(`${date}T12:00:00`);
  shifted.setDate(shifted.getDate() + days);
  return localDateOf(shifted);
}
