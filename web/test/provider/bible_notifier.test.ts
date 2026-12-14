import { describe, expect, it, vi } from 'vitest';
import type { BibleBook } from '../../src/model/bible';
import { ParseFailure } from '../../src/model/failures';
import type { Result } from '../../src/model/result';
import { BibleNotifier } from '../../src/provider/bible_notifier';
import type { BibleUseCase } from '../../src/use_case/bible_use_case';

const books = (): BibleBook[] => [
  {
    index: 'GEN',
    name: '창세기',
    chapters: [
      { number: 1, verses: ['태초에'] },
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

describe('BibleNotifier', () => {
  it('starts reading, and shows the first book and chapter once they are read', async () => {
    const stub = useCase();
    stub.load.mockResolvedValue({ ok: true, value: books() });

    const notifier = new BibleNotifier(stub as unknown as BibleUseCase);
    expect(notifier.getState().status).toBe('loading');

    await vi.waitFor(() => expect(notifier.getState().status).toBe('ready'));
    expect(notifier.getState()).toMatchObject({ bookIndex: 0, chapterNumber: 1 });
    expect(stub.load).toHaveBeenCalledTimes(1);
  });

  it('fails when the Bible cannot be read, and reads again when asked', async () => {
    const stub = useCase();
    stub.load.mockResolvedValueOnce(failed());
    const notifier = new BibleNotifier(stub as unknown as BibleUseCase);
    await vi.waitFor(() => expect(notifier.getState().status).toBe('failed'));

    stub.load.mockResolvedValue({ ok: true, value: books() });
    await notifier.load();

    expect(notifier.getState().status).toBe('ready');
  });

  it('goes to a chapter once the Bible is read, and not before', async () => {
    const stub = useCase();
    stub.load.mockResolvedValue({ ok: true, value: books() });
    const notifier = new BibleNotifier(stub as unknown as BibleUseCase);

    notifier.showChapter(1, 1);
    expect(notifier.getState()).toMatchObject({ bookIndex: 0, chapterNumber: 1 });

    await vi.waitFor(() => expect(notifier.getState().status).toBe('ready'));
    notifier.showChapter(1, 1);

    expect(notifier.getState()).toMatchObject({ status: 'ready', bookIndex: 1, chapterNumber: 1 });
  });

  it('tells its listeners when the chapter changes', async () => {
    const stub = useCase();
    stub.load.mockResolvedValue({ ok: true, value: books() });
    const notifier = new BibleNotifier(stub as unknown as BibleUseCase);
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
    const notifier = new BibleNotifier(stub as unknown as BibleUseCase);

    stub.load.mockResolvedValueOnce({ ok: true, value: books() });
    await notifier.load();
    answerFirst(failed());
    await Promise.resolve();

    expect(notifier.getState().status).toBe('ready');
  });
});
