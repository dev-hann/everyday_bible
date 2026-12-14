package gyo.plugins.audio

import androidx.media3.common.AudioAttributes
import androidx.media3.common.C
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.session.MediaSession
import androidx.media3.session.MediaSessionService

/**
 * The player, in a service of its own so that the audio goes on while the
 * app is behind another or the screen is off: the service comes to the
 * foreground while the audio plays, with the media notification the system
 * makes for the session, and the controls of the notification, of the lock
 * screen and of a headset act on the session. The orders of the page come
 * through [AudioBridge], the one controller the app has.
 */
class PlaybackService : MediaSessionService() {

    private var player: ExoPlayer? = null
    private var session: MediaSession? = null

    override fun onCreate() {
        super.onCreate()
        val audio = ExoPlayer.Builder(this)
            // Media that takes audio focus: another app's audio pauses for it, and it pauses for a call.
            .setAudioAttributes(
                AudioAttributes.Builder()
                    .setUsage(C.USAGE_MEDIA)
                    .setContentType(C.AUDIO_CONTENT_TYPE_MUSIC)
                    .build(),
                /* handleAudioFocus= */ true
            )
            // Headphones taken out: the audio pauses, as a listener expects.
            .setHandleAudioBecomingNoisy(true)
            // A stream is fetched while the device may sleep: the player keeps it awake.
            .setWakeMode(C.WAKE_MODE_NETWORK)
            .build()
        player = audio
        session = MediaSession.Builder(this, audio).build()
    }

    override fun onGetSession(controllerInfo: MediaSession.ControllerInfo): MediaSession? = session

    override fun onDestroy() {
        session?.release()
        session = null
        player?.release()
        player = null
        super.onDestroy()
    }
}
