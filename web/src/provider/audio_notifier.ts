import type { AudioState } from '@gyo-community/audio';
import { audioUseCase } from '../service/service_locator';
import type { AudioUseCase } from '../use_case/audio_use_case';
import { meditationUrl } from '../utils/quiet_time_url';
import { StateNotifier, useNotifierState } from './state_notifier';

export type AudioStatus = 'idle' | 'loading' | 'ready' | 'failed';

/** The meditation audio: whether one is loaded, and where its playback is. */
export interface AudioView {
  status: AudioStatus;
  playback: AudioState | null;
  /** The day whose meditation is loaded (`2026-12-13`). */
  date: string | null;
}

/**
 * The meditation audio of the app. There is one player, for the whole app:
 * what plays goes on playing when the reader leaves the page of the day.
 * The player is the one that knows where the playback is, whoever moved it.
 */
export class AudioNotifier extends StateNotifier<AudioView> {
  private readonly useCase: AudioUseCase;
  private readonly stopListening: () => void;
  private run = 0;

  constructor(useCase: AudioUseCase) {
    super({ status: 'idle', playback: null, date: null });
    this.useCase = useCase;
    this.stopListening = useCase.listen((playback) => this.told(playback));
  }

  /** Prepares the meditation of `date`, taking the place of what was loaded. Nothing plays until asked. */
  async open(date: string, title: string): Promise<void> {
    if (!this.useCase.available()) {
      this.state = { status: 'failed', playback: null, date };
      return;
    }
    // The meditation of the day is there already: it may be playing.
    if (this.state.date === date && this.state.status === 'ready') return;
    const run = ++this.run;
    this.state = { status: 'loading', playback: null, date };
    try {
      const playback = await this.useCase.load({ url: meditationUrl(date), title });
      if (run === this.run) this.state = { status: 'ready', playback, date };
    } catch {
      if (run === this.run) this.state = { status: 'failed', playback: null, date };
    }
  }

  /** Plays what is loaded, or pauses it. */
  toggle(): void {
    if (this.state.status !== 'ready') return;
    if (this.state.playback?.status === 'playing') void this.useCase.pause();
    else void this.useCase.play();
  }

  /** Plays on from `positionMs`. */
  seek(positionMs: number): void {
    if (this.state.status === 'ready') void this.useCase.seek(positionMs);
  }

  dispose(): void {
    this.stopListening();
  }

  private told(playback: AudioState): void {
    if (this.state.status !== 'ready') return;
    // The audio failed while it played: nothing is left to play.
    this.state =
      playback.status === 'error'
        ? { status: 'failed', playback: null, date: this.state.date }
        : { ...this.state, playback };
  }
}

let audio: AudioNotifier | undefined;

/** The one audio notifier of the app, made the first time a meditation is opened. */
export function audioNotifier(): AudioNotifier {
  audio ??= new AudioNotifier(audioUseCase());
  return audio;
}

/** The meditation audio. */
export function useAudio(): AudioView {
  return useNotifierState(audioNotifier());
}
