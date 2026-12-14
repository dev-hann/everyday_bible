# Changelog

## [0.1.0] - 2026-12-13

### Added

- `AudioPlayer.load({ url, title, artist, artworkUrl })`: an audio prepared by a player of the app, a Media3
  `ExoPlayer` in a `MediaSessionService`, so that it goes on in the background and follows the media controls of
  the system. Resolves with the state once the audio can play
- `AudioPlayer.play()`, `pause()`, `seek(positionMs)` and `stop()`: the orders of the page, each resolved once the
  player did it
- `AudioPlayer.listen(callback)`: the state `{ status, reason, positionMs, durationMs, url }`, published whenever
  the status changes and at most every 250 ms while the audio plays, for what the page asked and for what the
  controls of the system did
- `AudioPlayer.getState()`: the state as native has it now
- Android handler `AudioBridge` and the service `PlaybackService`, in an `android/` Gradle library module that
  declares its own Media3 dependencies and the permissions of the service
