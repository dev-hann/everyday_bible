import { describe, expect, it, vi } from 'vitest';
import type { BibleBook } from '../../src/model/bible';
import { ParseFailure } from '../../src/model/failures';
import type { BiblePlace } from '../../src/model/bible_place';
import type { Result } from '../../src/model/result';
import { BibleNotifier } from '../../src/provider/bible_notifier';
import type { BiblePlaceUseCase } from '../../src/use_case/bible_place_use_case';
import type { BibleUseCase } from '../../src/use_case/bible_use_case';

const books = (): BibleBook[] => [
  {
    index: 'GEN',
    name: '창세기',
    chapters: [
      { number: 1, verses: ['태초에', '땅이'] },
      { number: 2, verses: ['천지가'] },
    ],
  },
  { index: 'EXO', name: '출애굽기', chapters: [{ number: 1, verses: ['이름을'] }] },
];

const failed = (): Result<BibleBook[]> => ({
  ok: false,
  failure: new ParseFailure('성경 데이터에 책이 없습니다'),
});

function useCase() {
  return { load: vi.fn<() => Promise<Result<BibleBook[]>>>() };
}

function place(kept: BiblePlace | null = null) {
  return { load: vi.fn(() => kept), save: vi.fn<BiblePlaceUseCase['save']>() };
}

/** The notifier over a use case stub and a place repository stub, typed as the notifier takes them. */
function opening(stub: ReturnType<typeof useCase>, kept: ReturnType<typeof place>) {
  return new BibleNotifier(stub as unknown as BibleUseCase, kept as unknown as BiblePlaceUseCase);
}

/** The notifier with the Bible stub answers, kept nowhere, once it is ready. */
async function opened(stub: ReturnType<typeof useCase>) {
  stub.load.mockResolvedValue({ ok: true, value: books() });
  const kept = place();
  const notifier = opening(stub, kept);
  await vi.waitFor(() => expect(notifier.getState().status).toBe('ready'));
  return { notifier, kept };
}

describe('BibleNotifier', () => {
  it('starts reading, and shows the first book and chapter once they are read', async () => {
    const stub = useCase();
    stub.load.mockResolvedValue({ ok: true, value: books() });

    const notifier = opening(stub, place());
    expect(notifier.getState().status).toBe('loading');

    await vi.waitFor(() => expect(notifier.getState().status).toBe('ready'));
    expect(notifier.getState()).toMatchObject({ bookIndex: 0, chapterNumber: 1 });
    expect(stub.load).toHaveBeenCalledTimes(1);
  });

  it('fails when the Bible cannot be read, and reads again when asked', async () => {
    const stub = useCase();
    stub.load.mockResolvedValueOnce(failed());
    const notifier = opening(stub, place());
    await vi.waitFor(() => expect(notifier.getState().status).toBe('failed'));

    stub.load.mockResolvedValue({ ok: true, value: books() });
    await notifier.load();

    expect(notifier.getState().status).toBe('ready');
  });

  it('goes to a chapter once the Bible is read, and not before', async () => {
    const stub = useCase();
    stub.load.mockResolvedValue({ ok: true, value: books() });
    const notifier = opening(stub, place());

    notifier.showChapter(1, 1);
    expect(notifier.getState()).toMatchObject({ bookIndex: 0, chapterNumber: 1 });

    await vi.waitFor(() => expect(notifier.getState().status).toBe('ready'));
    notifier.showChapter(1, 1);

    expect(notifier.getState()).toMatchObject({ status: 'ready', bookIndex: 1, chapterNumber: 1 });
  });

  it('tells its listeners when the chapter changes', async () => {
    const stub = useCase();
    stub.load.mockResolvedValue({ ok: true, value: books() });
    const notifier = opening(stub, place());
    const listener = vi.fn();
    notifier.subscribe(listener);
    await vi.waitFor(() => expect(notifier.getState().status).toBe('ready'));
    listener.mockClear();

    notifier.showChapter(0, 2);

    expect(listener).toHaveBeenCalledTimes(1);
    expect(notifier.getState().chapterNumber).toBe(2);
  });

  it('gives the say to the reading asked for while another ran', async () => {
    const stub = useCase();
    let answerFirst!: (result: Result<BibleBook[]>) => void;
    stub.load.mockReturnValueOnce(new Promise((resolve) => (answerFirst = resolve)));
    const notifier = opening(stub, place());

    stub.load.mockResolvedValueOnce({ ok: true, value: books() });
    await notifier.load();
    answerFirst(failed());
    await Promise.resolve();

    expect(notifier.getState().status).toBe('ready');
  });

  it('opens where the reader was when the app was last open', async () => {
    const stub = useCase();
    stub.load.mockResolvedValue({ ok: true, value: books() });

    const notifier = opening(stub, place({ book: 'GEN', chapter: 2, verse: 1 }));
    await vi.waitFor(() => expect(notifier.getState().status).toBe('ready'));

    expect(notifier.getState()).toMatchObject({ bookIndex: 0, chapterNumber: 2 });
    expect(notifier.verseAt()).toBe(1);
  });

  it('opens at the start where what was kept is no place the Bible has', async () => {
    const stub = useCase();
    stub.load.mockResolvedValue({ ok: true, value: books() });

    const notifier = opening(stub, place({ book: 'REV', chapter: 22, verse: 21 }));
    await vi.waitFor(() => expect(notifier.getState().status).toBe('ready'));

    expect(notifier.getState()).toMatchObject({ bookIndex: 0, chapterNumber: 1 });
    expect(notifier.verseAt()).toBe(1);
  });

  it('keeps the verse the reader is on as they go, and asks nothing for the verse they are on already', async () => {
    const { notifier, kept } = await opened(useCase());

    notifier.readTo(2);

    expect(notifier.verseAt()).toBe(2);
    expect(kept.save).toHaveBeenCalledExactlyOnceWith({ book: 'GEN', chapter: 1, verse: 2 });

    notifier.readTo(2);

    expect(kept.save).toHaveBeenCalledTimes(1);
  });

  it('keeps the first verse of another chapter the reader goes to, whatever verse they were on', async () => {
    const { notifier, kept } = await opened(useCase());
    notifier.readTo(2);

    notifier.showChapter(0, 2);

    expect(notifier.verseAt()).toBe(1);
    expect(kept.save).toHaveBeenLastCalledWith({ book: 'GEN', chapter: 2, verse: 1 });
  });

  it('keeps nothing, and stays on the first verse, before the Bible is read', () => {
    const stub = useCase();
    // The Bible is still being read: the answer never comes.
    stub.load.mockReturnValue(new Promise(() => undefined));
    const kept = place();
    const notifier = opening(stub, kept);

    notifier.readTo(2);

    expect(notifier.verseAt()).toBe(1);
    expect(kept.save).not.toHaveBeenCalled();
  });

  it('tells its listeners nothing as the reader goes on', async () => {
    const { notifier } = await opened(useCase());
    const listener = vi.fn();
    notifier.subscribe(listener);

    notifier.readTo(2);

    expect(listener).not.toHaveBeenCalled();
  });

  it('takes the reader to a verse of the chapter shown, without changing the chapter, and keeps it', async () => {
    const { notifier, kept } = await opened(useCase());
    const listener = vi.fn();
    notifier.subscribe(listener);

    notifier.showVerse({ bookIndex: 0, chapterNumber: 1, verseNumber: 2 });

    expect(notifier.getState()).toMatchObject({
      bookIndex: 0,
      chapterNumber: 1,
      verseNumber: 2,
      sought: true,
    });
    expect(notifier.verseAt()).toBe(2);
    expect(kept.save).toHaveBeenLastCalledWith({ book: 'GEN', chapter: 1, verse: 2 });
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('takes the reader to a verse of another chapter, and a chapter shown after it is no longer pointed out', async () => {
    const { notifier } = await opened(useCase());

    notifier.showVerse({ bookIndex: 1, chapterNumber: 1, verseNumber: 1 });
    expect(notifier.getState()).toMatchObject({
      bookIndex: 1,
      chapterNumber: 1,
      verseNumber: 1,
      sought: true,
    });

    notifier.showChapter(0, 2);

    expect(notifier.getState()).toMatchObject({
      bookIndex: 0,
      chapterNumber: 2,
      verseNumber: 1,
      sought: false,
    });
  });

  it('goes nowhere for a verse the Bible does not have', async () => {
    const { notifier, kept } = await opened(useCase());
    const listener = vi.fn();
    notifier.subscribe(listener);
    kept.save.mockClear();

    // Past the verses of the chapter, a chapter the book does not have, a book the Bible does not
    // have, and before the first verse.
    notifier.showVerse({ bookIndex: 0, chapterNumber: 1, verseNumber: 3 });
    notifier.showVerse({ bookIndex: 0, chapterNumber: 3, verseNumber: 1 });
    notifier.showVerse({ bookIndex: 9, chapterNumber: 1, verseNumber: 1 });
    notifier.showVerse({ bookIndex: 0, chapterNumber: 1, verseNumber: 0 });

    expect(notifier.getState()).toMatchObject({
      status: 'ready',
      bookIndex: 0,
      chapterNumber: 1,
      verseNumber: 1,
      sought: false,
    });
    expect(notifier.verseAt()).toBe(1);
    expect(kept.save).not.toHaveBeenCalled();
    expect(listener).not.toHaveBeenCalled();
  });

  it('has every verse to be searched, made once, and none before the Bible is read', async () => {
    const stub = useCase();
    stub.load.mockReturnValue(new Promise(() => undefined));
    const kept = place();
    const notifier = opening(stub, kept);

    expect(notifier.verseIndex()).toEqual([]);

    stub.load.mockResolvedValue({ ok: true, value: books() });
    await notifier.load();

    expect(notifier.verseIndex()).toHaveLength(4);
    expect(notifier.verseIndex()).toBe(notifier.verseIndex());
  });
});
