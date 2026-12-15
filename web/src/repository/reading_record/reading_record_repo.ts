/** The days whose Quiet Time was read. */
export interface ReadingRecordRepo {
  load(): string[];
  save(days: readonly string[]): void;
}
