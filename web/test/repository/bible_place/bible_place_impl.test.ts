import { describe, expect, it, vi } from 'vitest';
import { BiblePlaceImpl } from '../../../src/repository/bible_place/bible_place_impl';

function storage(stored: string | null = null) {
  return {
    getString: vi.fn(() => stored),
    setString: vi.fn((_key: string, value: string) => {
      stored = value;
    }),
  };
}

describe('BiblePlaceImpl', () => {
  it('reads nothing when nothing was kept', () => {
    const stored = storage();

    expect(new BiblePlaceImpl(stored).load()).toBeNull();
    expect(stored.getString).toHaveBeenCalledWith('biblePlace');
  });

  it('reads the place kept under biblePlace', () => {
    expect(new BiblePlaceImpl(storage('{"book":"GEN","chapter":3,"verse":16}')).load()).toEqual({
      book: 'GEN',
      chapter: 3,
      verse: 16,
    });
  });

  it('reads nothing into what is kept wrongly', () => {
    expect(new BiblePlaceImpl(storage('not a place')).load()).toBeNull();
    expect(new BiblePlaceImpl(storage('{"book":3,"chapter":3,"verse":16}')).load()).toBeNull();
  });

  it('keeps the place under biblePlace, as JSON', () => {
    const stored = storage();

    new BiblePlaceImpl(stored).save({ book: 'GEN', chapter: 3, verse: 16 });

    expect(stored.setString).toHaveBeenCalledWith(
      'biblePlace',
      '{"book":"GEN","chapter":3,"verse":16}'
    );
  });
});
