import type { AudioLoadRequest, AudioState } from '@gyo-community/audio';
import { describe, expect, it, vi } from 'vitest';
import { AudioNotifier } from '../../src/provider/audio_notifier';
import type { AudioUseCase } from '../../src/use_case/audio_use_case';
import { meditationUrl } from '../../src/utils/quiet_time_url';

const DAY = '2026-12-13';
const OTHER = '2026-12-12';

const ready = (date: string): AudioState => ({
  status: 'paused',
  reason: 'load',
  positionMs: 0,
  durationMs: 940_000,
  url: meditationUrl(date),
});

/** A use case with a player that answers at once, and that the test speaks for. */
function useCase(available = true) {
  const listeners = new Set<(state: AudioState) => void>();
  return {
    available: vi.fn(() => available),
    load: vi
      .fn<(request: AudioLoadRequest) => Promise<AudioState>>()
      .mockImplementation(async (request) => {
        const date = request.url.includes('20261213') ? DAY : OTHER;
        return ready(date);
      }),
    play: vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
    pause: vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
    seek: vi.fn<(positionMs: number) => Promise<void>>().mockResolvedValue(undefined),
    listen: vi.fn((callback: (state: AudioState) => void) => {
      listeners.add(callback);
      return () => listeners.delete(callback);
    }),
    tell: (state: AudioState) => listeners.forEach((listener) => listener(state)),
  };
}

type Stub = ReturnType<typeof useCase>;

const opened = async (stub: Stub, date = DAY) => {
  const notifier = new AudioNotifier(stub as unknown as AudioUseCase);
  await notifier.open(date, '손바닥에 새기신 이름');
  return notifier;
};

describe('AudioNotifier', () => {
  it('starts with nothing loaded', () => {
    expect(new AudioNotifier(useCase() as unknown as AudioUseCase).getState()).toEqual({
      status: 'idle',
      playback: null,
      date: null,
    });
  });

  it('prepares the meditation of a day, named for the notification', async () => {
    const stub = useCase();

    const notifier = await opened(stub);

    expect(stub.load).toHaveBeenCalledExactlyOnceWith({
      url: meditationUrl(DAY),
      title: '손바닥에 새기신 이름',
    });
    expect(notifier.getState()).toEqual({ status: 'ready', playback: ready(DAY), date: DAY });
  });

  it('fails where there is no player', async () => {
    const stub = useCase(false);

    const notifier = await opened(stub);

    expect(notifier.getState()).toMatchObject({ status: 'failed', date: DAY });
    expect(stub.load).not.toHaveBeenCalled();
  });

  it('fails when the audio cannot be loaded', async () => {
    const stub = useCase();
    stub.load.mockRejectedValueOnce(new Error('Source error: Response code: 404'));

    const notifier = await opened(stub);

    expect(notifier.getState()).toMatchObject({ status: 'failed', playback: null });
  });

  it('keeps the meditation of the day that is there, however often asked', async () => {
    const stub = useCase();
    const notifier = await opened(stub);

    await notifier.open(DAY, '손바닥에 새기신 이름');

    expect(stub.load).toHaveBeenCalledTimes(1);
    expect(notifier.getState().status).toBe('ready');
  });

  it('takes the meditation of another day in its place', async () => {
    const stub = useCase();
    const notifier = await opened(stub);

    await notifier.open(OTHER, '다른 제목');

    expect(notifier.getState()).toMatchObject({ status: 'ready', date: OTHER });
    expect(stub.load).toHaveBeenLastCalledWith({ url: meditationUrl(OTHER), title: '다른 제목' });
  });

  it('follows the player: paused, playing, and where it is', async () => {
    const stub = useCase();
    const notifier = await opened(stub);
    const listener = vi.fn();
    notifier.subscribe(listener);

    stub.tell({ ...ready(DAY), status: 'playing', reason: 'play', positionMs: 250 });

    expect(listener).toHaveBeenCalledTimes(1);
    expect(notifier.getState().playback).toMatchObject({ status: 'playing', positionMs: 250 });
  });

  it('fails when the audio fails while it played', async () => {
    const stub = useCase();
    const notifier = await opened(stub);

    stub.tell({ ...ready(DAY), status: 'error', reason: 'error', error: 'Source error' });

    expect(notifier.getState()).toMatchObject({ status: 'failed', playback: null, date: DAY });
  });

  it('plays what is paused, and pauses what plays', async () => {
    const stub = useCase();
    const notifier = await opened(stub);

    notifier.toggle();
    stub.tell({ ...ready(DAY), status: 'playing', reason: 'play', positionMs: 250 });
    notifier.toggle();

    expect(stub.play).toHaveBeenCalledTimes(1);
    expect(stub.pause).toHaveBeenCalledTimes(1);
  });

  it('plays on from where it is asked to', async () => {
    const stub = useCase();
    const notifier = await opened(stub);

    notifier.seek(90_000);

    expect(stub.seek).toHaveBeenCalledExactlyOnceWith(90_000);
  });

  it('does nothing while nothing is loaded', () => {
    const stub = useCase();
    const notifier = new AudioNotifier(stub as unknown as AudioUseCase);

    notifier.toggle();
    notifier.seek(1000);

    expect(stub.play).not.toHaveBeenCalled();
    expect(stub.seek).not.toHaveBeenCalled();
  });

  it('ignores what the player tells of the audio before while another is on its way', async () => {
    const stub = useCase();
    const notifier = await opened(stub);
    let answer!: (state: AudioState) => void;
    stub.load.mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));

    const opening = notifier.open(OTHER, '다른 제목');
    stub.tell({ ...ready(DAY), status: 'playing', positionMs: 900_000 });

    expect(notifier.getState()).toMatchObject({ status: 'loading', playback: null, date: OTHER });

    answer(ready(OTHER));
    await opening;

    expect(notifier.getState()).toMatchObject({ status: 'ready', date: OTHER });
  });

  it('stops hearing the player when disposed', async () => {
    const stub = useCase();
    const notifier = await opened(stub);

    notifier.dispose();
    stub.tell({ ...ready(DAY), status: 'playing', positionMs: 250 });

    expect(notifier.getState().playback).toEqual(ready(DAY));
  });
});
