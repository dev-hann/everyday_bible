import type { QuietTime, QuietTimeData } from '../../model/quiet_time';

/** One day's Quiet Time. */
export interface QuietTimeRepo {
  /** What the dashboard shows of `date` (`2026-12-13`). Rejects when the day cannot be read. */
  getData(date: string): Promise<QuietTimeData>;
  /** The same, with the passage of the day. */
  getQuietTime(date: string): Promise<QuietTime>;
}
