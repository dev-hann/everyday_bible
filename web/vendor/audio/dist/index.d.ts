import { Unsubscribe } from '@gyo-framework/bridge';

/** Where the playback is. Native is the one that knows: the page reads it from the events. */
type AudioStatus = 
/** Nothing is loaded. */
'idle'
/** The audio is not ready yet: its first bytes are still to arrive. */
 | 'loading' | 'playing' | 'paused'
/** The audio played to its end. */
 | 'ended'
/** The audio could not be loaded, or failed while it played. `error` says why. */
 | 'error';
/** What changed the status. `load` and `buffer` are the two ways to `loading`: the first will be paused once ready, the second will play. */
type AudioReason = 'load' | 'buffer' | 'play' | 'pause' | 'end' | 'error' | 'stop';
interface AudioLoadRequest {
    /** Where the audio is: an `http` or `https` address. */
    url: string;
    /** What the notification and the lock screen show as the title. */
    title?: string;
    /** What they show under the title. */
    artist?: string;
    /** A picture they show, when the device can. */
    artworkUrl?: string;
}
interface AudioState {
    status: AudioStatus;
    reason: AudioReason;
    /** Where the playback is. */
    positionMs: number;
    /** How long the audio is; -1 while native does not know. */
    durationMs: number;
    /** The address of the audio loaded, or an empty string while nothing is. */
    url: string;
    /** Why it failed, with `status` `error` only. */
    error?: string;
}

/**
 * Plays audio natively: the page only gives the orders and reads what became
 * of them. The audio goes on when the app is behind another or the screen is
 * off, and follows the system's media controls.
 */
declare class AudioPlayer {
    private bridge;
    private listeners;
    private stopListening;
    constructor();
    /**
     * Prepares the audio at the address and replaces what was loaded before.
     * Resolves with the state once the audio can play, paused at its start;
     * it does not play by itself. Rejects when the audio cannot be loaded.
     */
    load(request: AudioLoadRequest): Promise<AudioState>;
    /** Plays, or goes on after a pause; after the end, from the start. Rejects when nothing is loaded. */
    play(): Promise<void>;
    /** Pauses and keeps the position. */
    pause(): Promise<void>;
    /** Plays from `positionMs` on. Rejects when nothing is loaded. */
    seek(positionMs: number): Promise<void>;
    /** Ends the playback and unloads the audio: the notification goes with it. */
    stop(): Promise<void>;
    /** The state as native has it now, for a page that was not told: one that was just loaded while the audio played. */
    getState(): Promise<AudioState>;
    /** Called with each state native publishes: every change of status, and the position while it plays. */
    listen(callback: (state: AudioState) => void): Unsubscribe;
    isAvailable(): boolean;
    /** Stops nothing that plays: rejects the calls native has not answered and stops listening for the state. */
    destroy(): void;
    private onEvent;
}

export { AudioPlayer };
export type { AudioLoadRequest, AudioReason, AudioState, AudioStatus };
