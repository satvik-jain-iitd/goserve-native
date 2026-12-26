// Port of GoServe ops/android/customer/app/src/main/java/in/goserve/customer/StaffAlert.kt (build/locked-design).
// Reads the new alert JSON carried in push data field "m" (supabase/functions/_shared/fcm.ts, noticeData) and posts it
// to the matching notification channel. Old flat "kind" messages stay handled by KitchenAlert.kt.
package expo.modules.goservestaffalert

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.media.AudioAttributes
import android.media.RingtoneManager
import android.net.Uri
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import org.json.JSONArray
import org.json.JSONObject

data class StaffAlertConfig(
  val iconRes: Int,
  val soundRes: Int,
  val color: Int = StaffAlert.GREEN,
  val ringChannelName: String = "New orders and deliveries",
  val soundChannelName: String = "Alerts",
  val quietChannelName: String = "Quiet news",
)

object StaffAlert {
  const val RING = "goserve_ring_v1"
  const val SOUND = "goserve_sound_v1"
  const val QUIET = "goserve_quiet_v1"
  const val GREEN = 0xFF45654E.toInt()
  val ACTS = setOf("ok", "ready", "coming", "on_it", "good", "not_good", "tell_open")   // what the server does for one tap; every other button opens the app
  private const val FLAGS = PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT

  /**
   * The server sends the whole alert as JSON text in the field "m" (supabase/functions/_shared/fcm.ts, noticeData).
   * Reads it into plain text fields: title, body, level, tag, send, receipt, url, stop, and buttons (still JSON text).
   * Null when the message is not an alert of the new kind.
   */
  @JvmStatic fun read(data: Map<String, String>): Map<String, String>? {
    val m = data["m"] ?: return null
    return try {
      val o = JSONObject(m)
      if (!o.has("level") || !o.has("receipt")) return null
      val out = HashMap<String, String>(data)
      for (k in o.keys()) if (!o.isNull(k)) out[k] = o.get(k).toString()
      out
    } catch (e: Exception) {
      null
    }
  }

  fun isStop(d: Map<String, String>): Boolean = d["stop"] == "true" || d["stop"] == "1"

  fun shouldRing(d: Map<String, String>): Boolean = d["level"] == "ring" && !isStop(d)

  fun isQuiet(d: Map<String, String>): Boolean = d["level"] == "silent" || isStop(d)

  fun idOf(tag: String): Int = 6000 + (tag.hashCode() and 0xFFFF)

  @JvmStatic fun channels(
    context: Context,
    ringChannelName: String = "New orders and deliveries",
    soundChannelName: String = "Alerts",
    quietChannelName: String = "Quiet news",
  ) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    val m = context.getSystemService(NotificationManager::class.java) ?: return
    // The ring's own sound comes from RingService (the alarm line of the phone, so it sounds on silent too); its channel only lights the screen.
    m.createNotificationChannel(NotificationChannel(RING, ringChannelName, NotificationManager.IMPORTANCE_HIGH).apply {
      description = "Rings until you answer"
      setSound(null, null)
      enableVibration(false)
      lockscreenVisibility = NotificationCompat.VISIBILITY_PUBLIC
      setBypassDnd(true)
    })
    m.createNotificationChannel(NotificationChannel(SOUND, soundChannelName, NotificationManager.IMPORTANCE_HIGH).apply {
      setSound(
        RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION),
        AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION).build()
      )
      enableVibration(true)
      lockscreenVisibility = NotificationCompat.VISIBILITY_PUBLIC
    })
    m.createNotificationChannel(NotificationChannel(QUIET, quietChannelName, NotificationManager.IMPORTANCE_LOW))
  }

  private fun openApp(context: Context, tag: String, url: String?, code: Int): PendingIntent? {
    val base = context.packageManager.getLaunchIntentForPackage(context.packageName) ?: return null
    val intent = if (!url.isNullOrEmpty()) {
      Intent(base).setAction(Intent.ACTION_VIEW).setData(Uri.parse(url))
    } else {
      Intent(base)
    }
    intent.putExtra("gs_tag", tag)
    intent.flags = Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_NEW_TASK
    return PendingIntent.getActivity(context, idOf(tag) + code, intent, FLAGS)
  }

  @JvmStatic fun show(context: Context, d: Map<String, String>, config: StaffAlertConfig) {
    channels(context, config.ringChannelName, config.soundChannelName, config.quietChannelName)
    val send = d["send"] ?: "0"
    val receipt = d["receipt"] ?: ""
    val tag = d["tag"] ?: send
    val stop = isStop(d)
    val ring = shouldRing(d)
    val quiet = isQuiet(d)
    val nm = NotificationManagerCompat.from(context)
    Server.call(context, "notice_heard_v1", Server.heardBody(send, receipt))
    Phone.beat(context)

    if (stop) RingService.stop(context, tag)
    if (stop && d["title"].isNullOrEmpty()) { nm.cancel(idOf(tag)); return }   // answered on another phone: the card goes

    val url = d["url"]

    val b = NotificationCompat.Builder(context, if (ring) RING else if (quiet) QUIET else SOUND)
      .setSmallIcon(config.iconRes)
      .setColor(config.color)
      .setContentTitle(d["title"] ?: "")
      .setContentText(d["body"] ?: "")
      .setStyle(NotificationCompat.BigTextStyle().bigText(d["body"] ?: ""))
      .setAutoCancel(!ring)
      .setOngoing(ring)
      .setOnlyAlertOnce(false)
      .setPriority(if (quiet) NotificationCompat.PRIORITY_LOW else NotificationCompat.PRIORITY_MAX)
      .setCategory(if (ring) NotificationCompat.CATEGORY_CALL else NotificationCompat.CATEGORY_MESSAGE)
      .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
    if (ring) b.setContentIntent(RingActivity.intent(context, tag, url, d["title"], d["body"]))
    else openApp(context, tag, url, 0)?.let { b.setContentIntent(it) }
    if (ring) b.setFullScreenIntent(RingActivity.intent(context, tag, url, d["title"], d["body"]), true)
    try {
      val buttons = JSONArray(d["buttons"] ?: "[]")
      for (i in 0 until minOf(buttons.length(), 2)) {
        val o = buttons.getJSONObject(i)
        val act = o.optString("do")
        val tap = if (act in ACTS) {
          PendingIntent.getBroadcast(
            context,
            idOf(tag) + 10 + i,
            Intent(context, NoticeActionReceiver::class.java)
              .putExtra("send", send)
              .putExtra("receipt", receipt)
              .putExtra("do", act)
              .putExtra("tag", tag),
            FLAGS
          )
        } else {
          openApp(context, tag, url, 10 + i)
        }
        if (tap != null) b.addAction(0, o.optString("words"), tap)
      }
    } catch (e: Exception) {
      /* no buttons: a tap opens the app */
    }
    try {
      nm.notify(idOf(tag), b.build())
    } catch (e: SecurityException) {
      /* alerts are off for this app */
    }
    if (ring) RingService.start(context, tag, config.iconRes, config.soundRes)
  }

  /** A tap, or the app coming to the front for this alert: the bell stops and the card goes. */
  @JvmStatic fun answered(context: Context, tag: String?) {
    RingService.stop(context, tag)
    if (tag != null) NotificationManagerCompat.from(context).cancel(idOf(tag))
  }
}
