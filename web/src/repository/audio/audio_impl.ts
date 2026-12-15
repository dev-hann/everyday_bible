import { AudioPlayer, type AudioLoadRequest, type AudioState } from '@gyo-community/audio';
import type { AudioRepo } from './audio_repo';

type Player = Pick<
  AudioPlayer,
  'isAvailable' | 'load' | 'play' | 'pause' | 'seek' | 'setSpeed' | 'sleepAfter' | 'listen'
>;

/**
 * The player of the app, through the audio plugin. It plays outside the
 * WebView, so that the audio goes on in the background.
 */
export class AudioImpl implements AudioRepo {
  private readonly player: Player;

  constructor(player: Player) {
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

  setSpeed(speed: number): Promise<void> {
    return this.player.setSpeed(speed);
  }

  sleepAt(at: number | null): Promise<void> {
    return at === null
      ? this.player.sleepAfter()
      : this.player.sleepAfter(Math.max(0, at - Date.now()));
  }

  listen(callback: (state: AudioState) => void): () => void {
    return this.player.listen(callback);
  }
}
