// P1-21 (audit N4): with the kitchen app closed or behind another app, the server's kitchen push (kind = kitchen_alert)
// becomes a card that rings by itself: Android repeats the channel's sound (the kitchen's ring, res/raw) for a card with
// FLAG_INSISTENT, on the alarm volume, until the cook taps it, pulls the shade, opens the app, or RING_MAX_MS is over.
// With the app on the screen no card is drawn: the screen's own ring (Bell) runs. A small copy of OrderCard.kt.
package expo.modules.goserveloudalert

import android.app.ActivityManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.media.AudioAttributes
import android.media.AudioManager
import android.net.Uri
import android.os.Build
import android.text.SpannableString
import android.text.style.RelativeSizeSpan
import android.view.View
import android.widget.RemoteViews
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat

object KitchenAlert {
  const val CHANNEL_ID = "goserve_kitchen_new_order"
  private const val CHANNEL_NAME = "New orders"
  const val TAG = "goserve_kitchen_alert"
  private const val BASE_ID = 7310
  const val RING_MAX_MS = 30L * 60 * 1000   // the longest one ring may run; one number to tune
  // P1-21b: Android repeats an insistent card's buzz from its start, so one loop is one ring (Tone.EVERY_MS).
  private val LOOP_BUZZ = Tone.BUZZ + (Tone.EVERY_MS - Tone.BUZZ.sum())
  val GREEN = 0xFF45654E.toInt()   // L2: the brand green behind the sign, as on the rider's cards

  /** kind decides whose push it is; status = clear removes the card (P1-21c); new and again ring. */
  fun mine(data: Map<String, String>): Boolean = data["kind"] == "kitchen_alert"

  /** One card per order, the same rule as OrderCard.idFor. */
  fun idFor(orderId: String): Int = if (orderId.isEmpty()) BASE_ID else BASE_ID + 1 + (orderId.hashCode() and 0xFFFF)

  /** The app is on the screen: its own ring runs. */
  fun inFront(): Boolean {
    val info = ActivityManager.RunningAppProcessInfo()
    ActivityManager.getMyMemoryState(info)
    return info.importance == ActivityManager.RunningAppProcessInfo.IMPORTANCE_FOREGROUND
  }

  private fun ring(context: Context): Uri = Uri.parse("android.resource://${context.packageName}/raw/${context.resources.getResourceEntryName(R.raw.goserve_kitchen_ring)}")

  fun channel(context: Context) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    val m = context.getSystemService(NotificationManager::class.java) ?: return
    val ch = NotificationChannel(CHANNEL_ID, CHANNEL_NAME, NotificationManager.IMPORTANCE_HIGH)
    ch.description = "Rings until a new order is seen"
    ch.setSound(ring(context), AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build())
    ch.enableVibration(true)
    ch.vibrationPattern = LOOP_BUZZ
    ch.lockscreenVisibility = Notification.VISIBILITY_PUBLIC
    m.createNotificationChannel(ch)
  }

  private fun openApp(context: Context, code: Int): PendingIntent? {
    val launch = context.packageManager.getLaunchIntentForPackage(context.packageName) ?: return null
    launch.flags = Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP
    return PendingIntent.getActivity(context, code, launch, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
  }

  // L5 (section 17): the big fact's first run of digits at twice the size, as OrderCard.bigNumber does for "20 min", but
  // anywhere in the text ("3 items", "10 min", "Rs 45"). With no digit the text stays as it is.
  // shortcut: only plain digits join the run, so "1,250" shows a big 1 and "2.5" a big 2. The server sends whole numbers
  // only today ("3 items", "11 min"). When a money value comes, let a , or . between two digits join the run.
  private fun bigDigits(text: String): CharSequence {
    val start = text.indexOfFirst { it.isDigit() }
    if (start < 0) return text
    val end = start + text.drop(start).takeWhile { it.isDigit() }.length
    val t = SpannableString(text)
    t.setSpan(RelativeSizeSpan(2.0f), start, end, 0)
    return t
  }

  // L4 (section 17): the card in the customer card's pattern (res/layout/goserve_staff_card.xml), as the rider's trip card.
  // The big fact is hidden when it is empty.
  private fun card(context: Context, head: String, line: String, big: String): RemoteViews {
    val v = RemoteViews(context.packageName, R.layout.goserve_staff_card)
    v.setTextViewText(R.id.tv_staff_head, head)
    v.setTextViewText(R.id.tv_staff_line, line)
    if (big.isEmpty()) v.setViewVisibility(R.id.tv_staff_big, View.GONE) else v.setTextViewText(R.id.tv_staff_big, bigDigits(big))
    return v
  }

  /** False when the push is not the kitchen's; true when it is handled (drawn, or the app in front rings by itself). */
  fun show(context: Context, data: Map<String, String>): Boolean {
    if (!mine(data)) return false
    if (data["status"] == "clear") { NotificationManagerCompat.from(context).cancel(TAG, idFor(data["order_id"] ?: "")); return true }   // P1-21c: the order stopped waiting
    // shortcut: with the app in front, the push is dropped and the screen's own ring is trusted. The screen hears of a
    // new order from its live link, or from its read every 30 s, so on a weak link its ring can start up to 30 s late.
    // The upgrade: send the screen one event here, so it reads its list at once.
    if (inFront()) return true
    channel(context)
    val id = idFor(data["order_id"] ?: "")
    // L4: the words come only from the push. The big fact is the push's own; the phone makes up no number.
    val head = data["title"]?.takeIf { it.isNotEmpty() } ?: "New order"
    val line = data["body"] ?: ""
    val big = data["big"] ?: ""
    val n = NotificationCompat.Builder(context, CHANNEL_ID)
      .setSmallIcon(R.drawable.goserve_kitchen_sign)   // L2: the kitchen app's own sign (section 17)
      .setColor(GREEN)
      .setContentTitle(head)
      .setContentText(line)
      .setCustomContentView(card(context, head, line, big))      // L4: Android draws its header (sign, name, time) above it
      .setCustomBigContentView(card(context, head, line, big))   // one copy each, as OrderCard does
      .setStyle(NotificationCompat.DecoratedCustomViewStyle())
      .setContentIntent(openApp(context, id))
      .setPriority(NotificationCompat.PRIORITY_MAX)
      .setCategory(NotificationCompat.CATEGORY_ALARM)
      .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
      .setAutoCancel(true)
      .setTimeoutAfter(RING_MAX_MS)
      .setSound(ring(context), AudioManager.STREAM_ALARM)   // Android 7: no channel
      .setVibrate(LOOP_BUZZ)
      .build()
    n.flags = n.flags or Notification.FLAG_INSISTENT
    try {
      NotificationManagerCompat.from(context).notify(TAG, id, n)
    } catch (e: SecurityException) {
      /* alerts not allowed: nothing rings */
    }
    return true
  }

  /** Every kitchen card of this app goes (the app was opened). */
  fun clear(context: Context) {
    val m = context.getSystemService(NotificationManager::class.java) ?: return
    val nm = NotificationManagerCompat.from(context)
    m.activeNotifications.filter { it.tag == TAG }.forEach { nm.cancel(TAG, it.id) }
  }
}
