import { parseBible, type BibleBook } from '../../model/bible';
import { ServerFailure } from '../../model/failures';
import type { BibleRepo } from './bible_repo';

/** The whole Bible, read from where the web app keeps it: the same origin, so no relay is needed. */
export class BibleImpl implements BibleRepo {
  private readonly fetchPage: typeof fetch;
  private readonly url: string;

  constructor(fetchPage: typeof fetch = fetch, url = '/data/bible.json') {
    this.fetchPage = fetchPage;
    this.url = url;
  }

  async load(): Promise<BibleBook[]> {
    // Not through `this`: the page's fetch is called on nothing, or it refuses.
    const fetchPage = this.fetchPage;
    const response = await fetchPage(this.url);
    if (!response.ok) {
      throw new ServerFailure(`HTTP ${response.status}`, {
        statusCode: response.status,
        headers: {},
        bodySnippet: '',
        requestPath: this.url,
      });
    }
    return parseBible(await response.json());
  }
}
