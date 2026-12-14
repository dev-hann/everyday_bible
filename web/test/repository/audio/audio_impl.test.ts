// @vitest-environment jsdom
import { createBridgeMock, type BridgeMock } from '@gyo-framework/bridge/testing';
import type { AudioState } from '@gyo-community/audio';
import { AudioPlayer } from '@gyo-community/audio';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AudioImpl } from '../../../src/repository/audio/audio_impl';

const url = 'https://meditation.su.or.kr/meditation_mp3/2026/20261213.mp3';

const ready: AudioState = {
  status: 'paused',
  reason: 'load',
  positionMs: 0,
  durationMs: 940_000,
  url,
};

/** What was posted to the native side, once the bridge has had a turn to send it. */
async function posted(mock: BridgeMock, count = 1) {
  for (let turn = 0; turn < 10 && mock.requests().length < count; turn++) {
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
  return mock.requests();
}

describe('AudioImpl', () => {
  let mock: BridgeMock;
  let repo: AudioImpl;

  beforeEach(() => {
    mock = createBridgeMock('audio');
    repo = new AudioImpl(new AudioPlayer());
  });

  afterEach(() => mock.restore());

  it('says whether there is a player', () => {
    expect(repo.available()).toBe(true);
  });

  it('loads an audio natively, and answers with its state once it can play', async () => {
    const pending = repo.load({ url, title: '묵상' });
    const [request] = await posted(mock);

    expect(request).toMatchObject({ methodName: 'load', data: { url, title: '묵상' } });
    mock.resolve(ready, request);

    await expect(pending).resolves.toEqual(ready);
  });

  it('gives the orders of the page to the player', async () => {
    void repo.play();
    void repo.pause();
    void repo.seek(90_000);
    const requests = await posted(mock, 3);

    expect(requests.map((request) => request.methodName)).toEqual(['play', 'pause', 'seek']);
    expect(requests[2].data).toEqual({ positionMs: 90_000 });
  });

  it('tells a listener what native tells, until it is told to stop', () => {
    const listener = vi.fn();
    const stop = repo.listen(listener);

    mock.emitEvent({ type: 'state', ...ready });
    stop();
    mock.emitEvent({ type: 'state', ...ready, status: 'playing' });

    expect(listener).toHaveBeenCalledExactlyOnceWith(ready);
  });
});
