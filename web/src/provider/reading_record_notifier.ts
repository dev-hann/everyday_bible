import type { ReadDays } from '../model/reading_record';
import { isRead } from '../model/reading_record';
import { readingRecordUseCase } from '../service/service_locator';
import type { ReadingRecordUseCase } from '../use_case/reading_record_use_case';
import { StateNotifier, useNotifierState } from './state_notifier';

/** The days whose Quiet Time was read. */
export interface ReadingRecordState {
  days: ReadDays;
}

/** Keeps the record of the days read: a day is noted once, however often its Quiet Time is opened. */
export class ReadingRecordNotifier extends StateNotifier<ReadingRecordState> {
  private readonly useCase: Pick<ReadingRecordUseCase, 'markRead'>;
  private readonly noting = new Set<string>();

  constructor(useCase: Pick<ReadingRecordUseCase, 'markRead'>, days: ReadDays) {
    super({ days });
    this.useCase = useCase;
  }

  /** Notes that the Quiet Time of `date` was read. What cannot be kept is not said: a record is a nicety. */
  markRead(date: string): void {
    if (isRead(this.state.days, date) || this.noting.has(date)) return;
    this.noting.add(date);
    void this.note(date);
  }

  private async note(date: string): Promise<void> {
    const result = await this.useCase.markRead(date);
    this.noting.delete(date);
    if (result.ok) this.state = { days: result.value };
  }
}

let record: ReadingRecordNotifier | undefined;

/** The one record of the app, made the first time a day is read or the Quiet Time tab is shown. */
export function readingRecordNotifier(): ReadingRecordNotifier {
  const useCase = readingRecordUseCase();
  record ??= new ReadingRecordNotifier(useCase, useCase.load());
  return record;
}

/** The days whose Quiet Time was read. */
export function useReadingRecord(): ReadingRecordState {
  return useNotifierState(readingRecordNotifier());
}
