import type { QuietTime } from '../model/quiet_time';
import { quietTimeUseCase } from '../service/service_locator';
import type { QuietTimeUseCase } from '../use_case/quiet_time_use_case';
import { StateNotifier, useNotifierState } from './state_notifier';

export type QuietTimeStatus = 'loading' | 'ready' | 'failed';

/** One day's Quiet Time as the reader shows it. */
export interface QuietTimeState {
  status: QuietTimeStatus;
  date: string;
  quietTime: QuietTime | null;
}

/** Reads one day's Quiet Time with its passage. */
export class QuietTimeNotifier extends StateNotifier<QuietTimeState> {
  private readonly useCase: QuietTimeUseCase;
  private run = 0;

  constructor(useCase: QuietTimeUseCase, date: string) {
    super({ status: 'loading', date, quietTime: null });
    this.useCase = useCase;
    void this.load();
  }

  /** Reads the day. Asked again after it failed. */
  async load(): Promise<void> {
    const run = ++this.run;
    this.state = { ...this.state, status: 'loading' };
    const result = await this.useCase.quietTime(this.state.date);
    if (run !== this.run) return;
    this.state = result.ok
      ? { status: 'ready', date: this.state.date, quietTime: result.value }
      : { ...this.state, status: 'failed' };
  }

  retry(): void {
    if (this.state.status === 'failed') void this.load();
  }
}

const readers = new Map<string, QuietTimeNotifier>();

/** The reader of `date` (`2026-12-13`), made the first time the day is shown. */
export function quietTimeNotifier(date: string): QuietTimeNotifier {
  let reader = readers.get(date);
  if (reader === undefined) {
    reader = new QuietTimeNotifier(quietTimeUseCase(), date);
    readers.set(date, reader);
  }
  return reader;
}

/** One day's Quiet Time as the reader shows it. */
export function useQuietTime(date: string): QuietTimeState {
  return useNotifierState(quietTimeNotifier(date));
}
