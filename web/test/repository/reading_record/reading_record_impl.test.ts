import { describe, expect, it, vi } from 'vitest';
import { ReadingRecordImpl } from '../../../src/repository/reading_record/reading_record_impl';

function storage(stored: string[] | null = null) {
  return {
    getStringList: vi.fn(() => stored),
    setStringList: vi.fn((_key: string, value: string[]) => {
      stored = value;
    }),
  };
}

describe('ReadingRecordImpl', () => {
  it('reads nothing when nothing was kept', () => {
    expect(new ReadingRecordImpl(storage()).load()).toEqual([]);
  });

  it('reads the days kept under readDays', () => {
    const stored = storage(['2026-12-13', 'not a day']);

    expect(new ReadingRecordImpl(stored).load()).toEqual(['2026-12-13']);
    expect(stored.getStringList).toHaveBeenCalledWith('readDays');
  });

  it('keeps the days under readDays, as a list', () => {
    const stored = storage();

    new ReadingRecordImpl(stored).save(['2026-12-13', '2026-12-14']);

    expect(stored.setStringList).toHaveBeenCalledWith('readDays', ['2026-12-13', '2026-12-14']);
  });
});
