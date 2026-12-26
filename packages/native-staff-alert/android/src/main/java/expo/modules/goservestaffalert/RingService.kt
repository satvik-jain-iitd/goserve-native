// Port of GoServe ops/android/customer/app/src/main/java/in/goserve/customer/RingService.kt (build/locked-design).
// The bell of a new order (CR-0175, 011). It sounds on the phone's alarm line, so a silent phone rings too, and keeps on
// until it is answered or 60 seconds have passed (the server then sends the next ring). One bell at a time; the last tag
// that asked owns it.
package expo.modules.goservestaffalert

import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.media.AudioAttributes
import android.media.MediaPlayer
import android.media.RingtoneManager
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.VibrationEffect
import android.os.Vibrator
import androidx.core.app.NotificationCompat

class RingService : Service() {
  private var player: MediaPlayer? = null
  private val clock = Handler(Looper.getMainLooper())

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    if (intent?.action == STOP) {
      val tag = intent.getStringExtra("tag")
      if (tag == null || tag == ringing) quiet()
      return START_NOT_STICKY
    }
    ringing = intent?.getStringExtra("tag")
    val iconRes = intent?.getIntExtra(EXTRA_ICON, 0)?.takeIf { it != 0 } ?: applicationInfo.icon
    val soundRes = intent?.getIntExtra(EXTRA_SOUND, 0) ?: 0
    StaffAlert.channels(this)
    val appName = applicationInfo.loadLabel(packageManager)
    val card = NotificationCompat.Builder(this, StaffAlert.QUIET)
      .setSmallIcon(iconRes)
      .setContentTitle(appName)
      .setContentText("Ringing")
      .setOngoing(true)
      .build()
    try {
      if (Build.VERSION.SDK_INT >= 29) startForeground(FOREGROUND_ID, card, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK)
      else startForeground(FOREGROUND_ID, card)
    } catch (e: Exception) {
      /* Android refused the service from the background: the alert's own card still shows */
    }
    if (player == null) try {
      player = MediaPlayer().apply {
        setAudioAttributes(
          AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_ALARM)
            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
            .build()
        )
        try {
          if (soundRes == 0) error("no custom sound")
          val ownSound = Uri.parse("android.resource://$packageName/raw/${resources.getResourceEntryName(soundRes)}")
          setDataSource(this@RingService, ownSound)
        } catch (e: Exception) {
          setDataSource(
            this@RingService,
            RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE)
              ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM)
          )
        }
        isLooping = true
        prepare()
        start()
      }
      @Suppress("DEPRECATION") val v = getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
      if (Build.VERSION.SDK_INT >= 26) v?.vibrate(VibrationEffect.createWaveform(WAVEFORM, 0))
      else @Suppress("DEPRECATION") v?.vibrate(WAVEFORM, 0)
    } catch (e: Exception) {
      player = null
    }
    clock.removeCallbacksAndMessages(null)
    clock.postDelayed({ quiet() }, RING_MS)
    return START_NOT_STICKY
  }

  private fun quiet() {
    clock.removeCallbacksAndMessages(null)
    try { player?.stop(); player?.release() } catch (e: Exception) { /* already gone */ }
    player = null
    @Suppress("DEPRECATION") (getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator)?.cancel()
    ringing = null
    if (Build.VERSION.SDK_INT >= 24) stopForeground(STOP_FOREGROUND_REMOVE) else @Suppress("DEPRECATION") stopForeground(true)
    stopSelf()
  }

  override fun onDestroy() {
    try { player?.release() } catch (e: Exception) { /* gone */ }
    player = null
    super.onDestroy()
  }

  companion object {
    const val STOP = "in.goserve.RING_STOP"
    const val FOREGROUND_ID = 4810
    const val RING_MS = 60_000L
    const val EXTRA_ICON = "icon_res"
    const val EXTRA_SOUND = "sound_res"
    private val WAVEFORM = longArrayOf(0, 400, 150, 400, 150, 800, 1000)
    @Volatile private var ringing: String? = null

    @JvmStatic fun start(context: Context, tag: String, iconRes: Int = 0, soundRes: Int = 0) {
      val i = Intent(context, RingService::class.java)
        .putExtra("tag", tag)
        .putExtra(EXTRA_ICON, iconRes)
        .putExtra(EXTRA_SOUND, soundRes)
      try {
        if (Build.VERSION.SDK_INT >= 26) context.startForegroundService(i) else context.startService(i)
      } catch (e: Exception) {
        /* not allowed now: the card shows without the bell */
      }
    }

    /** Stops the bell of this tag; with no tag, whatever rings. */
    @JvmStatic fun stop(context: Context, tag: String?) {
      if (ringing == null) return
      try {
        context.startService(Intent(context, RingService::class.java).setAction(STOP).putExtra("tag", tag))
      } catch (e: Exception) {
        /* it ends by its clock */
      }
    }
  }
}
