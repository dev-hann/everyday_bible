package gyo.plugins.audio

import androidx.media3.common.Player

/**
 * The status the page sees, the reason it changed, and what a failure says.
 * Apart from the constants of the player, nothing of Android is here, so
 * that the JVM tests cover it all.
 *
 * See [AudioBridge] for when the page is told.
 */
internal object PlaybackStatus {
    const val IDLE = "idle"
    const val LOADING = "loading"
    const val PLAYING = "playing"
    const val PAUSED = "paused"
    const val ENDED = "ended"
    const val ERROR = "error"

    /**
     * The status of a player: one that holds an audio or not, by its
     * playback state, by whether it wants to play, and by whether it failed.
     */
    fun of(hasItem: Boolean, playbackState: Int, playWhenReady: Boolean, failed: Boolean): String {
        if (!hasItem) return IDLE
        if (failed) return ERROR
        return when (playbackState) {
            Player.STATE_BUFFERING -> LOADING
            Player.STATE_READY -> if (playWhenReady) PLAYING else PAUSED
            Player.STATE_ENDED -> ENDED
            else -> IDLE
        }
    }

    /**
     * Why the status changed from `previous` to what it is. To [LOADING]
     * there are two ways: one that will play once the audio is ready, and
     * one that will be paused. Out of such a loading, [PAUSED] is an audio
     * that arrived, not one that was paused.
     */
    fun reason(status: String, playWhenReady: Boolean, previous: String): String = when (status) {
        LOADING -> if (playWhenReady) "buffer" else "load"
        PLAYING -> "play"
        PAUSED -> if (previous == LOADING) "load" else "pause"
        ENDED -> "end"
        ERROR -> "error"
        else -> "stop"
    }

    /**
     * What a failure says, down its causes: the message of the player alone
     * names little, and the reason is usually the cause of the cause.
     */
    fun describe(failure: Throwable): String {
        val said = mutableListOf<String>()
        var cause: Throwable? = failure
        // A cause that leads back to where it started is not followed: the first messages are enough.
        for (hop in 0 until MAX_CAUSES) {
            val current = cause ?: break
            val message = current.message
            if (!message.isNullOrBlank() && said.lastOrNull() != message) said += message
            cause = current.cause
        }
        return if (said.isEmpty()) failure.javaClass.simpleName else said.joinToString(": ")
    }

    private const val MAX_CAUSES = 4
}
