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
  ...change,
});

const bar = (status: 'idle' | 'loading' | 'ready' | 'failed', playback: AudioState | null) => ({
  status,
  playback,
  onToggle: vi.fn(),
  onSeek: vi.fn(),
  onRetry: vi.fn(),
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
});
