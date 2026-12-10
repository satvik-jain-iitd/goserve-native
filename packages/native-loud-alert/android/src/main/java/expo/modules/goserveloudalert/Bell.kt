// Web's kitchen ring (lib/push.ts ringOnce at 62d2cf4), made by the phone instead of the browser: two square tones, 988 Hz at 0 s
// and 1319 Hz at 0.28 s, each rising from 0.0001 to 0.5 in 20 ms and falling back by 250 ms (both exponential), stopped at
// 300 ms; and a 300-150-300 ms buzz. It plays on the alarm volume (web: the media volume), so a phone on silent still rings
// (build guide: the loud alert). The repeat runs here, not in JavaScript, so it goes on with the app behind another one.
package expo.modules.goserveloudalert

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioTrack
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager

object Tone {
  const val RATE = 44_100
  const val EVERY_MS = 4_000L            // web RING_EVERY_MS
  private const val NOTE_S = 0.3
  private val NOTES = arrayOf(0.0 to 988.0, 0.28 to 1319.0)
  val BUZZ = longArrayOf(0L, 300L, 150L, 300L)

  /** Web's gain at `t` seconds into a note. */
  fun gain(t: Double): Double = when {
    t < 0.0 || t >= NOTE_S -> 0.0
    t < 0.02 -> 0.0001 * Math.pow(0.5 / 0.0001, t / 0.02)
    t < 0.25 -> 0.5 * Math.pow(0.0001 / 0.5, (t - 0.02) / 0.23)
    else -> 0.0001
  }

  /** One ring as 16-bit mono samples. */
  fun samples(): ShortArray {
    val n = ((NOTES.last().first + NOTE_S) * RATE).toInt()
    val out = ShortArray(n)
    for (i in 0 until n) {
      val t = i.toDouble() / RATE
      var v = 0.0
      for ((at, hz) in NOTES) {
        val u = t - at
        if (u >= 0.0 && u < NOTE_S) v += gain(u) * (if ((u * hz) % 1.0 < 0.5) 1.0 else -1.0)
      }
      out[i] = (v.coerceIn(-1.0, 1.0) * Short.MAX_VALUE).toInt().toShort()
    }
    return out
  }
}

class Bell(private val context: Context) {
  private val main = Handler(Looper.getMainLooper())
  private var track: AudioTrack? = null
  private var every = Tone.EVERY_MS
  private val again = object : Runnable {
    override fun run() { once(); main.postDelayed(this, every) }
  }

  /** Ring now, then every `everyMs` until stop (web startRing). */
  fun start(everyMs: Long) {
    stop()
    every = if (everyMs > 0L) everyMs else Tone.EVERY_MS
    main.post(again)
  }

  fun stop() {
    main.removeCallbacks(again)
    try { track?.stop() } catch (e: Exception) { /* not playing */ }
  }

  fun release() {
    stop()
    track?.release()
    track = null
  }

  /** One ring and one buzz. Never throws: a phone with no sound still gets the notification. */
  fun once() {
    try {
      val t = track ?: make().also { track = it }
      try { t.stop() } catch (e: Exception) { /* first time */ }
      t.reloadStaticData()
      t.play()
    } catch (e: Exception) { /* no sound */ }
    try { buzz() } catch (e: Exception) { /* no vibration */ }
  }

  private fun make(): AudioTrack {
    val data = Tone.samples()
    val t = AudioTrack.Builder()
      .setAudioAttributes(AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build())
      .setAudioFormat(AudioFormat.Builder().setEncoding(AudioFormat.ENCODING_PCM_16BIT).setSampleRate(Tone.RATE).setChannelMask(AudioFormat.CHANNEL_OUT_MONO).build())
      .setTransferMode(AudioTrack.MODE_STATIC)
      .setBufferSizeInBytes(data.size * 2)
      .build()
    t.write(data, 0, data.size)
    return t
  }

  private fun buzz() {
    val v: Vibrator? = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      context.getSystemService(VibratorManager::class.java)?.defaultVibrator
    } else {
      @Suppress("DEPRECATION") context.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
    }
    if (v == null || !v.hasVibrator()) return
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) v.vibrate(VibrationEffect.createWaveform(Tone.BUZZ, -1))
    else @Suppress("DEPRECATION") v.vibrate(Tone.BUZZ, -1)
  }
}
