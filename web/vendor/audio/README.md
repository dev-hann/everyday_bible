# @gyo-community/audio

Plays audio natively, so that it goes on in the background and follows the media controls of the system.

A page in the gyo WebView that plays through an audio element is stopped once Android counts the app as cached, about a minute after it went to the background, and the controls of the system know nothing of it. The plugin has a player of the app do the playing, in a foreground service with a media session: the audio goes on behind another app and with the screen off, and the notification, the lock screen and a headset act on it.

> See [PLUGINS.md](../../docs/PLUGINS.md#gyo-communityaudio) for the API contract.

## Install

```bash
npm install @gyo-community/audio
```

`gyo run`, `gyo build android` and `gyo install` include the plugin's Android module in the app and register the handler. Android only; the module brings its own Media3. Nothing to declare and no permission to ask: the module declares what the service needs, and the notification of a media session needs no notification permission.

## Play

The page gives the orders and reads what became of them. The player is the one that knows: the controls of the system give orders too.

```typescript
import { AudioPlayer } from '@gyo-community/audio';

const player = new AudioPlayer();
player.listen((state) => console.log(state.status, state.positionMs));

await player.load({ url: 'https://example.com/meditation.mp3', title: 'Meditation' });
await player.play();
// ...
await player.seek(90_000);
await player.pause();
await player.stop();
```

| Member | Role |
|--------|------|
| `load(request)` | Prepares the audio and resolves with its state once it can play. Nothing plays until `play()` is asked |
| `play()`, `pause()`, `seek(positionMs)` | The orders of the page; each resolves once the player did it |
| `stop()` | Ends the playback and unloads the audio: the notification goes with it |
| `listen(callback)` | The state on every change, and the position while the audio plays |
| `getState()` | The state as native has it now |

The state reaches the page as an event the native handler publishes: whenever the status changes, and at most every 250 ms in between while the audio plays. Pause pressed on the lock screen is told the same way as pause pressed in the page.
