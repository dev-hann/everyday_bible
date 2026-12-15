import type { AudioLoadRequest, AudioState } from '@gyo-community/audio';

/** The meditation audio of a day, played by the app's own player. */
export interface AudioRepo {
  /** Whether there is a player: in the shell of the app there is, in a plain browser there is not. */
  available(): boolean;
  /** Prepares an audio, taking the place of the one loaded before. Resolves with its state once it can play. */
  load(request: AudioLoadRequest): Promise<AudioState>;
  play(): Promise<void>;
  pause(): Promise<void>;
  seek(positionMs: number): Promise<void>;
  /** Plays at `speed`, 0.5 to 3; the player keeps it for what is loaded afterwards. */
  setSpeed(speed: number): Promise<void>;
  /** Pauses at `at`, a time in milliseconds; takes the timer away for null. */
  sleepAt(at: number | null): Promise<void>;
  /** Called with the state on every change, and the position while the audio plays. Returns what stops it. */
  listen(callback: (state: AudioState) => void): () => void;
}
