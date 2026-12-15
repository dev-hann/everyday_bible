import type { AudioState } from '@gyo-community/audio';
import { audioUseCase } from '../service/service_locator';
import type { AudioUseCase } from '../use_case/audio_use_case';
import { meditationUrl } from '../utils/quiet_time_url';
import { StateNotifier, useNotifierState } from './state_notifier';

export type AudioStatus = 'idle' | 'loading' | 'ready' | 'failed';

/** The meditation audio: whether one is loaded, where its playback is, and how it plays. */
export interface AudioView {
  status: AudioStatus;
  playback: AudioState | null;
  /** The day whose meditation is loaded (`2026-12-13`). */
  date: string | null;
  /** How fast the audio plays: 1 as it was recorded. */
  speed: number;
  /** When the sleep timer pauses the audio, as a time in milliseconds; null with no timer. */
  sleepUntil: number | null;
  /**
   * Whether the player takes a speed and a sleep timer. The plugin of before 0.2.0 takes neither —
   * its state says no `speed` — and the bar offers neither there.
   */
  adjustable: boolean;
}

const idle: AudioView = {
  status: 'idle',
  playback: null,
  date: null,
  speed: 1,
  sleepUntil: null,
  adjustable: false,
};

/**
 * The meditation audio of the app. There is one player, for the whole app:
 * what plays goes on playing when the reader leaves the page of the day.
 * The player is the one that knows where the playback is, whoever moved it.
 */
export class AudioNotifier extends StateNotifier<AudioView> {
  private readonly useCase: AudioUseCase;
  private readonly stopListening: () => void;
  private run = 0;
  // A speed or a timer asked for and not yet the player's: what the player says of before is not its answer.
  private asking = 0;

  constructor(useCase: AudioUseCase) {
    super(idle);
    this.useCase = useCase;
    this.stopListening = useCase.listen((playback) => this.told(playback));
  }

  /** Prepares the meditation of `date`, taking the place of what was loaded. Nothing plays until asked. */
  async open(date: string, title: string): Promise<void> {
    if (!this.useCase.available()) {
      this.state = { ...this.state, status: 'failed', playback: null, date };
      return;
    }
    // The meditation of the day is there already: it may be playing.
    if (this.state.date === date && this.state.status === 'ready') return;
    const run = ++this.run;
    this.state = { ...this.state, status: 'loading', playback: null, date };
    try {
      const playback = await this.useCase.load({ url: meditationUrl(date), title });
      if (run === this.run) this.told(playback, 'ready');
    } catch {
      if (run === this.run) this.state = { ...this.state, status: 'failed', playback: null, date };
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

  /** Plays at `speed` from now on. The player keeps it for what is loaded afterwards. */
  setSpeed(speed: number): void {
    if (this.state.status !== 'ready' || speed === this.state.speed) return;
    const before = this.state.speed;
    this.state = { ...this.state, speed };
    void this.ask(
      () => this.useCase.setSpeed(speed),
      // Refused, the speed is what it was.
      () => ({ ...this.state, speed: before })
    );
  }

  /** Pauses the audio at `at`, a time in milliseconds; null takes the timer away. */
  sleepUntil(at: number | null): void {
    if (this.state.status !== 'ready' || at === this.state.sleepUntil) return;
    const before = this.state.sleepUntil;
    this.state = { ...this.state, sleepUntil: at };
    void this.ask(
      () => this.useCase.sleepAt(at),
      // Refused, the timer is what it was.
      () => ({ ...this.state, sleepUntil: before })
    );
  }

  dispose(): void {
    this.stopListening();
  }

  /** Asks the player for something, and puts it back if the player refuses. */
  private async ask(order: () => Promise<void>, refused: () => AudioView): Promise<void> {
    this.asking += 1;
    try {
      await order();
    } catch {
      this.state = refused();
    } finally {
      this.asking -= 1;
    }
  }

  private told(playback: AudioState, status: AudioStatus = this.state.status): void {
    if (status !== 'ready') return;
    // The audio failed while it played: nothing is left to play.
    if (playback.status === 'error') {
      this.state = { ...this.state, status: 'failed', playback: null };
      return;
    }
    this.state = {
      ...this.state,
      status,
      playback,
      // Read from what the player says of itself, not from the plugin the web app was built with: the
      // shell may be one of before.
      adjustable: typeof playback.speed === 'number',
      ...(this.asking === 0
        ? {
            speed: playback.speed,
            sleepUntil: playback.sleepMs > 0 ? Date.now() + playback.sleepMs : null,
          }
        : {}),
    };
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
