import { AudioPlayer, type AudioLoadRequest, type AudioState } from '@gyo-community/audio';
import type { AudioRepo } from './audio_repo';

/**
 * The player of the app, through the audio plugin. It plays outside the
 * WebView, so that the audio goes on in the background.
 */
export class AudioImpl implements AudioRepo {
  private readonly player: Pick<
    AudioPlayer,
    'isAvailable' | 'load' | 'play' | 'pause' | 'seek' | 'listen'
  >;

  constructor(
    player: Pick<AudioPlayer, 'isAvailable' | 'load' | 'play' | 'pause' | 'seek' | 'listen'>
  ) {
    this.player = player;
  }

  available(): boolean {
    return this.player.isAvailable();
  }

  load(request: AudioLoadRequest): Promise<AudioState> {
    return this.player.load(request);
  }

  play(): Promise<void> {
    return this.player.play();
  }

  pause(): Promise<void> {
    return this.player.pause();
  }

  seek(positionMs: number): Promise<void> {
    return this.player.seek(positionMs);
  }

  listen(callback: (state: AudioState) => void): () => void {
    return this.player.listen(callback);
  }
}
