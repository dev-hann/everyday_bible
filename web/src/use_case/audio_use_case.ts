import type { AudioLoadRequest, AudioState } from '@gyo-community/audio';
import type { AudioRepo } from '../repository/audio/audio_repo';

/** The meditation audio of a day. */
export class AudioUseCase {
  private readonly repo: AudioRepo;

  constructor(repo: AudioRepo) {
    this.repo = repo;
  }

  available(): boolean {
    return this.repo.available();
  }

  load(request: AudioLoadRequest): Promise<AudioState> {
    return this.repo.load(request);
  }

  play(): Promise<void> {
    return this.repo.play();
  }

  pause(): Promise<void> {
    return this.repo.pause();
  }

  seek(positionMs: number): Promise<void> {
    return this.repo.seek(positionMs);
  }

  setSpeed(speed: number): Promise<void> {
    return this.repo.setSpeed(speed);
  }

  sleepAt(at: number | null): Promise<void> {
    return this.repo.sleepAt(at);
  }

  listen(callback: (state: AudioState) => void): () => void {
    return this.repo.listen(callback);
  }
}
