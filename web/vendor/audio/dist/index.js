// src/AudioPlayer.ts
import { Bridge } from "@gyo-framework/bridge";
var BRIDGE_NAME = "audio";
var TIMEOUT_MS = 6e4;
var AudioPlayer = class {
  constructor() {
    this.listeners = /* @__PURE__ */ new Set();
    this.stopListening = null;
    this.bridge = new Bridge(BRIDGE_NAME, { timeout: TIMEOUT_MS });
    this.stopListening = this.bridge.listen((event) => this.onEvent(event));
  }
  /**
   * Prepares the audio at the address and replaces what was loaded before.
   * Resolves with the state once the audio can play, paused at its start;
   * it does not play by itself. Rejects when the audio cannot be loaded.
   */
  load(request) {
    return this.bridge.invoke("load", request);
  }
  /** Plays, or goes on after a pause; after the end, from the start. Rejects when nothing is loaded. */
  play() {
    return this.bridge.invoke("play");
  }
  /** Pauses and keeps the position. */
  pause() {
    return this.bridge.invoke("pause");
  }
  /** Plays from `positionMs` on. Rejects when nothing is loaded. */
  seek(positionMs) {
    return this.bridge.invoke("seek", { positionMs });
  }
  /** Ends the playback and unloads the audio: the notification goes with it. */
  stop() {
    return this.bridge.invoke("stop");
  }
  /** The state as native has it now, for a page that was not told: one that was just loaded while the audio played. */
  getState() {
    return this.bridge.invoke("get_state");
  }
  /** Called with each state native publishes: every change of status, and the position while it plays. */
  listen(callback) {
    this.listeners.add(callback);
    return () => {
      this.listeners.delete(callback);
    };
  }
  isAvailable() {
    return this.bridge.isAvailable();
  }
  /** Stops nothing that plays: rejects the calls native has not answered and stops listening for the state. */
  destroy() {
    this.listeners.clear();
    this.stopListening?.();
    this.stopListening = null;
    this.bridge.destroy();
  }
  onEvent(event) {
    const { type, ...state } = event ?? {};
    if (type !== "state" || state.status === void 0) return;
    for (const listener of this.listeners) {
      try {
        listener(state);
      } catch {
      }
    }
  }
};
export {
  AudioPlayer
};
