import {
  bookCodeOf,
  parseQuietTimeData,
  parseQuietTimeVerses,
  type QuietTime,
  type QuietTimeData,
} from '../../model/quiet_time';
import { ParseFailure } from '../../model/failures';
import type { RelayClient } from '../../service/relay_client';
import type { QuietTimeRepo } from './quiet_time_repo';

const DAY = /^\d{4}-\d{2}-\d{2}$/;

/**
 * The Quiet Time of the Korean Scripture Union, read from its API. The page
 * cannot ask for it itself: the API answers another origin, so the request
 * goes through the native relay.
 */
export class QuietTimeImpl implements QuietTimeRepo {
  private readonly client: Pick<RelayClient, 'get'>;

  constructor(client: Pick<RelayClient, 'get'>) {
    this.client = client;
  }

  async getData(date: string): Promise<QuietTimeData> {
    return parseQuietTimeData(await this.answer('BodyMatterDetail', date));
  }

  async getQuietTime(date: string): Promise<QuietTime> {
    const [data, verses] = await Promise.all([
      this.answer('BodyMatterDetail', date),
      this.answer('BodyBible', date),
    ]);
    return {
      data: parseQuietTimeData(data),
      bookCode: bookCodeOf(verses),
      verses: parseQuietTimeVerses(verses),
    };
  }

  /** What the API answered at `path` about `date`, as JSON. */
  private async answer(path: string, date: string): Promise<unknown> {
    if (!DAY.test(date)) throw new RangeError(`Not a day: ${date}`);
    const body = await this.client.get(`/${path}?qt_ty=QT1&Base_de=${date}`);
    try {
      return JSON.parse(body) as unknown;
    } catch {
      throw new ParseFailure('큐티 데이터를 읽을 수 없습니다');
    }
  }
}
