import { describe, expect, it, vi } from 'vitest';
import { ParseFailure, ServerFailure } from '../../../src/model/failures';
import { QuietTimeImpl } from '../../../src/repository/quiet_time/quiet_time_impl';
import { readJson } from '../../helpers/fixtures';

/** One day as the API answered it; the fields the app reads, among the others it sends. */
const DETAIL = '/BodyMatterDetail?qt_ty=QT1&Base_de=2026-12-13';
const GOSPEL = '/BodyBible?qt_ty=QT1&Base_de=2026-12-13';
const detail = {
  Qt_id: 'QT-0000046637',
  Qt_ty: 'QT1',
  Qt_cd: null,
  Base_de: '2026-12-13',
  Date_name: null,
  Bible_name: '이사야(Isaiah)',
  Bible_chapter: '49:14 - 50:3',
  Qt_sj: '손바닥에 새기신 이름',
  Qt_Brf: '네 손바닥에 새기신 이름',
};
const gospel = [
  { Chapter: 49, Verse: 14, Bible_Cn: '오 시온이여 너는 잊어버렸느냐' },
  { Chapter: 49, Verse: 15, Bible_Cn: '여호와께서 그들을 잊어버리시겠느냐' },
];

/** The day of the samples, as the API answered it on 2026-12-14 for that day. */
describe('QuietTimeImpl over the samples of the API', () => {
  it('reads the day as the API sent it', async () => {
    const client = clientOf({
      '/BodyMatterDetail?qt_ty=QT1&Base_de=2026-12-14': readJson(
        'qt/body_matter_detail_2026-12-14.json'
      ),
      '/BodyBible?qt_ty=QT1&Base_de=2026-12-14': readJson('qt/body_bible_2026-12-14.json'),
    });

    const quietTime = await new QuietTimeImpl(client).getQuietTime('2026-12-14');

    expect(quietTime.data).toEqual({
      type: 'QT1',
      date: '2026-12-14',
      bibleName: '이사야(Isaiah)',
      chapter: '51:9 - 51:16',
      title: '위로하는 자, 나 곧 나이니라',
      summary:
        '바벨론의 포로가 된 백성이 깊은 절망 속에서 목 놓아 구원을 부르짖자, 하나님은 창조주의 권능으로 그들을 위로하시며 손 그늘로 덮어 회복시키십니다.',
    });
    expect(quietTime.verses).toHaveLength(8);
    expect(quietTime.verses[0]).toEqual({
      chapter: 51,
      verse: 9,
      text: '여호와의 팔이여 깨소서 깨소서 능력을 베푸소서 옛날 옛시대에 깨신 것 같이 하소서 라합을 저미시고 용을 찌르신 이가 어찌 주가 아니시며',
    });
    expect(quietTime.verses.at(-1)).toMatchObject({ chapter: 51, verse: 16 });
    expect(quietTime.bookCode).toBe(23);
  });
});

/** A relay that answers the paths it was told, and refuses the others as the API answers a day it has not. */
function clientOf(answers: Record<string, unknown>) {
  return {
    get: vi.fn(async (path: string) => {
      if (!(path in answers))
        throw new ServerFailure('HTTP 404', { statusCode: 404, headers: {}, bodySnippet: '' });
      const answer = answers[path];
      return typeof answer === 'string' ? answer : JSON.stringify(answer);
    }),
  };
}

describe('QuietTimeImpl', () => {
  it('asks the API for the day, as the Flutter app did', async () => {
    const client = clientOf({ [DETAIL]: detail });

    await new QuietTimeImpl(client).getData('2026-12-13');

    expect(client.get).toHaveBeenCalledExactlyOnceWith(DETAIL);
  });

  it('reads the day out of the answer', async () => {
    const data = await new QuietTimeImpl(clientOf({ [DETAIL]: detail })).getData('2026-12-13');

    expect(data).toEqual({
      type: 'QT1',
      date: '2026-12-13',
      bibleName: '이사야(Isaiah)',
      chapter: '49:14 - 50:3',
      title: '손바닥에 새기신 이름',
      summary: '네 손바닥에 새기신 이름',
    });
  });

  it('asks for the day and for its passage, and answers both', async () => {
    const client = clientOf({ [DETAIL]: detail, [GOSPEL]: gospel });

    const quietTime = await new QuietTimeImpl(client).getQuietTime('2026-12-13');

    expect(client.get.mock.calls.map(([path]) => path).sort()).toEqual([DETAIL, GOSPEL].sort());
    expect(quietTime.data.title).toBe('손바닥에 새기신 이름');
    expect(quietTime.verses).toEqual([
      { chapter: 49, verse: 14, text: '오 시온이여 너는 잊어버렸느냐' },
      { chapter: 49, verse: 15, text: '여호와께서 그들을 잊어버리시겠느냐' },
    ]);
  });

  it('fails when the day is not the one asked for', async () => {
    await expect(new QuietTimeImpl(clientOf({})).getData('2026-12-13')).rejects.toBeInstanceOf(
      ServerFailure
    );
  });

  it('fails when the answer is not JSON', async () => {
    const client = clientOf({ [DETAIL]: '<html>Object moved</html>' });

    await expect(new QuietTimeImpl(client).getData('2026-12-13')).rejects.toBeInstanceOf(
      ParseFailure
    );
  });

  it('asks nothing for what is not a day', async () => {
    const client = clientOf({});

    await expect(new QuietTimeImpl(client).getData('어제')).rejects.toBeInstanceOf(RangeError);
    expect(client.get).not.toHaveBeenCalled();
  });
});
