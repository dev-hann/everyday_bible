import { describe, expect, it, vi } from 'vitest';
import { ParseFailure, ServerFailure } from '../../../src/model/failures';
import { BibleImpl } from '../../../src/repository/bible/bible_impl';

const bible = {
  GEN: { name: '창세기', chapterList: [{ verseList: ['태초에 하나님이 천지를 창조하시니라'] }] },
};

const answering = (status: number, body: string) =>
  vi.fn(async () => new Response(body, { status }));

describe('BibleImpl', () => {
  it('reads the Bible from where the web app keeps it', async () => {
    const fetchPage = answering(200, JSON.stringify(bible));

    const books = await new BibleImpl(fetchPage).load();

    expect(fetchPage).toHaveBeenCalledWith('/data/bible.json');
    expect(books).toHaveLength(1);
    expect(books[0]).toMatchObject({ index: 'GEN', name: '창세기' });
    expect(books[0].chapters[0].verses).toEqual(['태초에 하나님이 천지를 창조하시니라']);
  });

  it('calls the page its own way, bound to nothing, as a browser insists', async () => {
    // The fetch of a page throws when it is called on another object.
    const strictFetch = function (this: unknown) {
      if (this !== undefined) throw new TypeError('Illegal invocation');
      return Promise.resolve(new Response(JSON.stringify(bible), { status: 200 }));
    };

    const books = await new BibleImpl(strictFetch as typeof fetch).load();

    expect(books[0].name).toBe('창세기');
  });

  it('reads from another address when told to', async () => {
    const fetchPage = answering(200, JSON.stringify(bible));

    await new BibleImpl(fetchPage, '/elsewhere/bible.json').load();

    expect(fetchPage).toHaveBeenCalledWith('/elsewhere/bible.json');
  });

  it('fails with the status when the Bible cannot be fetched', async () => {
    const repo = new BibleImpl(answering(404, ''));

    const failed = repo.load().catch((error: unknown) => error);

    expect(await failed).toBeInstanceOf(ServerFailure);
    expect(await failed).toMatchObject({ message: 'HTTP 404', http: { statusCode: 404 } });
  });

  it('fails when what came is not the Bible', async () => {
    const repo = new BibleImpl(answering(200, '{}'));

    await expect(repo.load()).rejects.toBeInstanceOf(ParseFailure);
  });
});
