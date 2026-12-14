package gyo.plugins.audio

import android.content.ComponentName
import android.content.Context
import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.util.Log
import androidx.core.content.ContextCompat
import androidx.media3.common.C
import androidx.media3.common.MediaItem
import androidx.media3.common.MediaMetadata
import androidx.media3.common.PlaybackException
import androidx.media3.common.Player
import androidx.media3.session.MediaController
import androidx.media3.session.SessionToken
import com.google.common.util.concurrent.ListenableFuture
import gyo.plugins.bridge.BridgeHandler
import gyo.plugins.bridge.PendingCall
import org.json.JSONObject
import java.util.concurrent.Executor

/**
 * Audio for the web layer, played outside the WebView. A page that plays
 * through an audio element is stopped with the app once Android counts it as
 * cached, and the media controls of the system know nothing of it. Here a
 * player of the app does the playing, in [PlaybackService], and the page
 * only gives the orders and reads what became of them.
 *
 * method "load":
 *   data     { url: String, title?: String, artist?: String, artworkUrl?: String }
 *   returns  the state, once the audio can play
 * method "play", "pause", "stop":
 *   returns  null, once the player did it, or had it so already
 * method "seek":
 *   data     { positionMs: Long }
 *   returns  null, once the player was told
 * method "get_state":
 *   returns  the state as it is now
 *
 * The state is `{ status, reason, positionMs, durationMs, url, error? }`.
 * While a WebView serves the bridge, the event `{ type: "state", ...the
 * state }` is published for the page whenever the status changes, and at
 * most every 250 ms while the player wants to play. What the controls of
 * the system did reaches the page the same way: the player is the one that
 * knows, whatever hand gave the order.
 *
 * The page is answered by [BridgeHandler.handleAsync], on the main thread:
 * the player insists on the thread it was made on, and its orders take
 * effect after they are given, so the player itself says in [changed] when
 * one is done.
 */
class AudioBridge(context: Context) : BridgeHandler {

    private val appContext = context.applicationContext ?: context
    private val main = Handler(Looper.getMainLooper())
    private val onMain: Executor = ContextCompat.getMainExecutor(appContext)

    /** The way to the page the handler was given, or null while no WebView serves the bridge. */
    @Volatile
    private var events: ((data: Any?) -> Unit)? = null

    /**
     * What the player tells as it changes. An object of its own, so that the
     * app module, which registers the handler, needs nothing of the player:
     * to it this class is a [BridgeHandler] and no more.
     */
    private val listening = object : Player.Listener {
        override fun onPlayerError(error: PlaybackException) = failed(error)

        override fun onPositionDiscontinuity(oldPosition: Player.PositionInfo, newPosition: Player.PositionInfo, reason: Int) {
            // A seek, by the page or by the controls of the system: the audio goes on from elsewhere.
            if (newPosition.positionMs >= 0) toldPosition = newPosition.positionMs
        }

        override fun onEvents(current: Player, events: Player.Events) = changed(current, events)
    }

    // From here on the main thread alone: the player insists on the thread it was made on.
    private var player: MediaController? = null
    private var connecting: ListenableFuture<MediaController>? = null
    private val waiting = mutableListOf<(Player?) -> Unit>()

    /** The call of the load in flight: answered once the audio can play, or cannot. */
    private var loading: PendingCall? = null

    /** Whether the audio of that load is the player's yet. An event of the audio before may still be on its way. */
    private var loadingThere = false

    /** The call of the play, pause or stop in flight, and how the player says it did it. */
    private var command: PendingCall? = null
    private var done: ((Player) -> Boolean)? = null

    /** The status last told to the page, and the reason it gave for it. */
    private var told = ""
    private var toldWhy = ""

    /**
     * The position last told to the page. It is not taken back: between two
     * seeks the audio only goes on. While it plays the position is read off
     * the clock, and once paused off the audio, which is that far behind.
     */
    private var toldPosition = 0L
    private var counting = false

    private val count = object : Runnable {
        override fun run() {
            counting = false
            val current = player ?: return
            // No page to tell: nothing to count. The next change, or the next WebView, starts it again.
            if (events == null || !current.playWhenReady) return
            tell(current, event = true)
            count()
        }
    }

    override fun handle(method: String, data: JSONObject): Any? {
        throw IllegalArgumentException("Unknown method: $method")
    }

    override fun handleAsync(method: String, data: JSONObject, call: PendingCall): Boolean {
        if (method !in METHODS) return false
        main.post { serve(method, data, call) }
        return true
    }

    override fun attachEvents(publish: ((data: Any?) -> Unit)?) {
        events = publish
        if (publish == null) return
        // A page that just arrived is told where the playback is: it may have missed every event.
        main.post {
            player?.let { current ->
                tell(current, event = true)
                count()
            }
        }
    }

    private fun serve(method: String, data: JSONObject, call: PendingCall) {
        // Nothing was ever loaded, so nothing has to be started to say so.
        if (method == "get_state" && player == null && connecting == null) {
            call.resolve(state(idle = true))
            return
        }
        if (method == "load" && data.optString("url").isEmpty()) {
            call.reject("No url to load")
            return
        }
        // A player whose service the system stopped is not asked again: it went away.
        player?.takeIf { !it.isConnected }?.let { gone ->
            gone.removeListener(listening)
            gone.release()
            player = null
        }
        val current = player
        if (current != null) {
            run(method, data, call)
            return
        }
        waiting += { run(method, data, call) }
        connect()
    }

    private fun connect() {
        val pending = connecting
        if (pending != null) return
        val token = SessionToken(appContext, ComponentName(appContext, PlaybackService::class.java))
        val future = MediaController.Builder(appContext, token).buildAsync()
        connecting = future
        future.addListener(
            {
                val reached =
                    try {
                        future.get()
                    } catch (e: Exception) {
                        Log.w(TAG, "The playback service could not be reached", e)
                        null
                    }
                connecting = null
                reached?.addListener(listening)
                player = reached
                val orders = waiting.toList()
                waiting.clear()
                orders.forEach { it(reached) }
            },
            onMain
        )
    }

    private fun run(method: String, data: JSONObject, call: PendingCall) {
        val current = player
        if (current == null) {
            call.reject("The playback service could not be reached")
            return
        }
        when (method) {
            "load" -> load(current, data, call)
            "play" -> play(current, call)
            "pause" -> pause(current, call)
            "seek" -> seek(current, data, call)
            "stop" -> stop(current, call)
            "get_state" -> call.resolve(state())
        }
    }

    private fun load(current: Player, data: JSONObject, call: PendingCall) {
        // A load in flight is replaced: the page asked for another audio.
        loading?.reject("Replaced by another load")
        loading = call
        loadingThere = false
        val url = data.getString("url")
        val metadata = MediaMetadata.Builder()
            .setTitle(data.optional("title"))
            .setArtist(data.optional("artist"))
            .setArtworkUri(data.optional("artworkUrl")?.let(Uri::parse))
            .build()
        // The address is the id of the item: it is what the page is told the audio is.
        val audio = MediaItem.Builder().setUri(url).setMediaId(url).setMediaMetadata(metadata).build()
        // Loaded paused: to play is for the page to ask, once it is told that the audio is ready.
        current.playWhenReady = false
        current.setMediaItem(audio, /* startPositionMs= */ 0)
        current.prepare()
    }

    private fun play(current: Player, call: PendingCall) {
        if (current.mediaItemCount == 0) {
            call.reject("Nothing is loaded")
            return
        }
        // After the end there is nothing left to play: from the start, then.
        if (current.playbackState == Player.STATE_ENDED) current.seekTo(0)
        current.play()
        expect(current, call) { it.playWhenReady }
    }

    private fun pause(current: Player, call: PendingCall) {
        current.pause()
        expect(current, call) { !it.playWhenReady }
    }

    private fun seek(current: Player, data: JSONObject, call: PendingCall) {
        if (current.mediaItemCount == 0) {
            call.reject("Nothing is loaded")
            return
        }
        val position = data.optLong("positionMs", -1L)
        if (position < 0) {
            call.reject("positionMs must be 0 or more")
            return
        }
        current.seekTo(position)
        call.resolve(null)
    }

    private fun stop(current: Player, call: PendingCall) {
        loading?.reject("Stopped before it could play")
        loading = null
        loadingThere = false
        // What was asked for before is overtaken: the state that follows tells what became of it.
        command?.resolve(null)
        current.stop()
        // The audio taken out of the player: the notification goes with it.
        current.clearMediaItems()
        expect(current, call) { it.mediaItemCount == 0 }
    }

    /** Answers `call` once the player itself says `done` of it, in [changed]; at once when it already had. */
    private fun expect(current: Player, call: PendingCall, done: (Player) -> Boolean) {
        // Asked to play and at once to pause: the first order is overtaken, not refused.
        command?.resolve(null)
        // Asked for what is already so, the player changes and says nothing. What is read here is the
        // state from before the order took effect: the order itself is still to be told of.
        if (done(current)) {
            call.resolve(null)
            return
        }
        command = call
        this.done = done
    }

    private fun failed(error: PlaybackException) {
        loading?.reject(PlaybackStatus.describe(error))
        loading = null
        loadingThere = false
    }

    private fun changed(current: Player, events: Player.Events) {
        val asked = command
        val did = done
        if (asked != null && did != null && did(current)) {
            command = null
            done = null
            asked.resolve(null)
        }
        if (loading != null) {
            // The audio asked for became the player's with its timeline, or it would be ready before it arrived.
            if (events.contains(Player.EVENT_TIMELINE_CHANGED) || events.contains(Player.EVENT_MEDIA_ITEM_TRANSITION)) {
                loadingThere = true
            }
            if (loadingThere && current.playbackState == Player.STATE_READY) {
                loading?.resolve(state())
                loading = null
            }
        }
        if (current.mediaItemCount == 0) toldPosition = 0
        val status = statusOf(current)
        // Not for every event: a page redrawn that often would scroll badly.
        if (status != told) tell(current, event = true)
        count()
    }

    private fun statusOf(current: Player): String =
        PlaybackStatus.of(
            hasItem = current.mediaItemCount > 0,
            playbackState = current.playbackState,
            playWhenReady = current.playWhenReady,
            failed = current.playerError != null,
        )

    /** The state of the player as a JSON value; the event carries it with the way to tell it. */
    private fun state(event: Boolean = false, idle: Boolean = false): JSONObject {
        val current = player
        val status = if (idle) PlaybackStatus.IDLE else statusOf(checkNotNull(current))
        val duration = if (current == null) C.TIME_UNSET else current.duration
        // The reason of a status is given once, when it arrives: asked for again, it is the same.
        val why =
            if (status == told) toldWhy
            else PlaybackStatus.reason(status, current?.playWhenReady ?: false, told)
        val state = JSONObject()
        if (event) state.put("type", "state")
        state.put("status", status)
        state.put("reason", why)
        state.put("positionMs", positionOf(current))
        state.put("durationMs", if (duration == C.TIME_UNSET) -1L else duration)
        state.put("url", current?.currentMediaItem?.mediaId ?: "")
        current?.playerError?.let { state.put("error", PlaybackStatus.describe(it)) }
        return state
    }

    /** The position as the player has it, which between two seeks is never less than what the page was told. */
    private fun positionOf(current: Player?): Long {
        if (current == null || current.mediaItemCount == 0) return 0L
        return maxOf(toldPosition, current.currentPosition)
    }

    private fun tell(current: Player, event: Boolean) {
        val state = state(event)
        told = state.getString("status")
        toldWhy = state.getString("reason")
        toldPosition = state.getLong("positionMs")
        events?.invoke(state)
    }

    /** Tells the page where the playback is, 250 ms after the last time, for as long as it wants to play. */
    private fun count() {
        if (counting || events == null) return
        val current = player ?: return
        if (!current.playWhenReady) return
        counting = true
        main.postDelayed(count, COUNT_INTERVAL_MS)
    }

    private fun JSONObject.optional(key: String): String? = optString(key).takeIf { it.isNotEmpty() }

    private companion object {
        const val TAG = "AudioBridge"
        const val COUNT_INTERVAL_MS = 250L
        val METHODS = setOf("load", "play", "pause", "seek", "stop", "get_state")
    }
}
