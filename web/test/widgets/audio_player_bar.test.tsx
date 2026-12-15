// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { AudioState } from '@gyo-community/audio';
import { AudioPlayerBar } from '../../src/widgets/audio_player_bar';

const url = 'https://meditation.su.or.kr/meditation_mp3/2026/20261213.mp3';

const ready = (change: Partial<AudioState> = {}): AudioState => ({
  status: 'paused',
  reason: 'load',
  positionMs: 0,
  durationMs: 940_000,
  url,
  speed: 1,
  sleepMs: 0,
  ...change,
});

const bar = (status: 'idle' | 'loading' | 'ready' | 'failed', playback: AudioState | null) => ({
  status,
  playback,
  speed: 1,
  sleepUntil: null,
  onToggle: vi.fn(),
  onSeek: vi.fn(),
  onRetry: vi.fn(),
  onSpeed: vi.fn(),
  onSleep: vi.fn(),
  adjustable: true,
});

describe('AudioPlayerBar', () => {
  it('says that the audio could not be loaded, and offers to try again', () => {
    const props = bar('failed', null);
    render(<AudioPlayerBar {...props} />);

    expect(screen.getByRole('alert').textContent).toContain('불러오지 못했어요');
    fireEvent.click(screen.getByRole('button', { name: '다시 시도' }));

    expect(props.onRetry).toHaveBeenCalledTimes(1);
  });

  it('waits while the audio is prepared: the button does nothing, and the length is not said', () => {
    const props = bar('loading', null);
    render(<AudioPlayerBar {...props} />);

    expect((screen.getByRole('button', { name: '재생' }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText('00:00 / --:--')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '재생' }));

    expect(props.onToggle).not.toHaveBeenCalled();
  });

  it('offers to play what is ready, and tells where it is and how long it is', () => {
    const props = bar('ready', ready());
    render(<AudioPlayerBar {...props} />);

    expect((screen.getByRole('button', { name: '재생' }) as HTMLButtonElement).disabled).toBe(
      false
    );
    expect(screen.getByText('00:00 / 15:40')).toBeTruthy();
  });

  it('offers to pause what plays, where it is', () => {
    const props = bar('ready', ready({ status: 'playing', reason: 'play', positionMs: 61_000 }));
    render(<AudioPlayerBar {...props} />);

    fireEvent.click(screen.getByRole('button', { name: '일시정지' }));

    expect(props.onToggle).toHaveBeenCalledTimes(1);
    expect(screen.getByText('01:01 / 15:40')).toBeTruthy();
  });

  it('plays on from where the reader lets go', () => {
    const props = bar('ready', ready());
    render(<AudioPlayerBar {...props} />);

    const thumb = screen.getByRole('slider', { name: '재생 위치' });
    thumb.focus();
    fireEvent.keyDown(thumb, { key: 'ArrowRight' });

    expect(props.onSeek).toHaveBeenCalledWith(1000);
  });

  it('goes through the speeds, one tap at a time', () => {
    const props = { ...bar('ready', ready()), speed: 1.5 };
    render(<AudioPlayerBar {...props} />);

    expect(screen.getByRole('button', { name: '재생 속도 1.5배' }).textContent).toBe('1.5×');
    fireEvent.click(screen.getByRole('button', { name: '재생 속도 1.5배' }));

    expect(props.onSpeed).toHaveBeenCalledExactlyOnceWith(2);
  });

  it('starts again from the first speed after the last', () => {
    const props = { ...bar('ready', ready()), speed: 2 };
    render(<AudioPlayerBar {...props} />);

    fireEvent.click(screen.getByRole('button', { name: '재생 속도 2배' }));

    expect(props.onSpeed).toHaveBeenCalledExactlyOnceWith(1);
  });

  it('says how long the sleep timer has left, and offers a time for it', () => {
    const until = Date.now() + 29 * 60_000 + 59_500;
    const props = { ...bar('ready', ready()), sleepUntil: until };
    render(<AudioPlayerBar {...props} />);
    const timer = screen.getByRole('button', { name: '수면 타이머, 29:59 남음' });

    fireEvent.click(timer);

    expect(screen.getByRole('dialog', { name: '수면 타이머' })).toBeTruthy();
    expect(screen.getByRole('radio', { name: '30분' }).getAttribute('aria-checked')).toBe('true');
    fireEvent.click(screen.getByRole('radio', { name: '끄기' }));

    expect(props.onSleep).toHaveBeenCalledExactlyOnceWith(null);
  });

  it('offers the times of the sleep timer, with none chosen while there is no timer', () => {
    const props = bar('ready', ready());
    render(<AudioPlayerBar {...props} />);

    expect(screen.getByRole('button', { name: '수면 타이머' }).textContent).not.toMatch(/\d/);
    fireEvent.click(screen.getByRole('button', { name: '수면 타이머' }));

    expect(screen.getByRole('radio', { name: '끄기' }).getAttribute('aria-checked')).toBe('true');
    fireEvent.click(screen.getByRole('radio', { name: '15분' }));

    const [at] = props.onSleep.mock.calls[0] as [number];
    expect(at - Date.now()).toBeGreaterThan(14 * 60_000);
    expect(at - Date.now()).toBeLessThanOrEqual(15 * 60_000);
  });

  it('offers neither the timer nor the speed where the player takes neither', () => {
    const props = { ...bar('ready', ready()), adjustable: false };
    render(<AudioPlayerBar {...props} />);

    expect(screen.queryByRole('button', { name: '수면 타이머' })).toBeNull();
    expect(screen.queryByRole('button', { name: /^재생 속도/ })).toBeNull();
    expect(screen.getByRole('button', { name: '재생' })).toBeTruthy();
  });
});
