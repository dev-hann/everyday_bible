import type { QuietTimeData } from '../model/quiet_time';
import { quietTimeUseCase } from '../service/service_locator';
import type { QuietTimeUseCase } from '../use_case/quiet_time_use_case';
import { localDateOf, shiftDate } from '../utils/local_date';
import { StateNotifier, useNotifierState } from './state_notifier';

export type DayStatus = 'loading' | 'ready' | 'failed';

/** What is known of one day's Quiet Time. */
export interface QuietTimeDay {
  status: DayStatus;
  data: QuietTimeData | null;
}

/** The Quiet Time dashboard: the day the calendar shows, and every day read so far. */
export interface QuietTimeDashboardState {
  date: string;
  days: Readonly<Record<string, QuietTimeDay>>;
}

/** Reads the Quiet Time of the days picked on the dashboard calendar, and keeps each one it read. */
export class QuietTimeDashboardNotifier extends StateNotifier<QuietTimeDashboardState> {
  private readonly useCase: QuietTimeUseCase;
  private readonly today: string;

  constructor(useCase: QuietTimeUseCase, today: string = localDateOf(new Date())) {
    super({ date: today, days: {} });
    this.useCase = useCase;
    this.today = today;
    this.select(today);
  }

  /** The first day the calendar shows: a year before today. */
  firstDay(): string {
    return shiftDate(this.today, -365);
  }

  /** The last day the calendar shows: today. */
  lastDay(): string {
    return this.today;
  }

  /** Shows `date` (`2026-12-13`). Its data is asked for once. */
  select(date: string): void {
    this.state = { ...this.state, date };
    if (this.state.days[date] === undefined) void this.read(date);
  }

  /** Asks again for the day shown, when its data could not be read. */
  retry(): void {
    if (this.state.days[this.state.date]?.status === 'failed') void this.read(this.state.date);
  }

  private async read(date: string): Promise<void> {
    this.patch(date, { status: 'loading', data: null });
    const result = await this.useCase.data(date);
    this.patch(
      date,
      result.ok ? { status: 'ready', data: result.value } : { status: 'failed', data: null }
    );
  }

  private patch(date: string, day: QuietTimeDay): void {
    this.state = { ...this.state, days: { ...this.state.days, [date]: day } };
  }
}

let dashboard: QuietTimeDashboardNotifier | undefined;

/** The one dashboard notifier of the app, made the first time the dashboard is shown. */
export function quietTimeDashboardNotifier(): QuietTimeDashboardNotifier {
  dashboard ??= new QuietTimeDashboardNotifier(quietTimeUseCase());
  return dashboard;
}

/** The Quiet Time dashboard. */
export function useQuietTimeDashboard(): QuietTimeDashboardState {
  return useNotifierState(quietTimeDashboardNotifier());
}
