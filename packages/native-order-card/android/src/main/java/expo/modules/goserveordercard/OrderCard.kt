// Port of web's OrderNotificationHelper.java (ops/android/customer, item 39 frame A "Minutes first", items 11, 27, 35, 36)
// at 62d2cf4: the step word, one line, big minutes, the 5-step bar, the door PIN chip and one call button; one card per
// order, grouped, ongoing until it is done, gone by itself after 8 hours.
package expo.modules.goserveordercard

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.text.SpannableString
import android.text.style.RelativeSizeSpan
import android.view.View
import android.widget.RemoteViews
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat

data class Card(val orderId: String, val status: String, val minutes: String?, val kitchen: String?, val line: String?, val pin: String?, val riderPhone: String?, val kitchenPhone: String?, val supportPhone: String?, val call: String? = null)

object OrderCard {
  const val CHANNEL_ID = "goserve_live_tracking"
  private const val CHANNEL_NAME = "Live Order Tracking"
  private const val BASE_ID = 4821
  private const val SUMMARY_ID = 4820
  private const val GROUP = "goserve_orders"
  private const val EXTRA_STATUS = "gs_status"   // P1-17: the status this card shows, read back to know a new step
  private const val STEPS_PREF = "goserve_card_steps"
  private const val MAX_STEPS = 50
  private const val CARD_TIMEOUT_MS = 8L * 60 * 60 * 1000
  private const val GREEN = 0xFF45654E.toInt()
  private const val SEG_OFF = 0xFFC9D3C5.toInt()
  private val SEG = intArrayOf(R.id.seg0, R.id.seg1, R.id.seg2, R.id.seg3, R.id.seg4)

  /** Item 27: one card per order; the same order always gets the same id. */
  fun idFor(orderId: String): Int = if (orderId.isEmpty()) BASE_ID else BASE_ID + 1 + (orderId.hashCode() and 0xFFFF)

  fun channel(context: Context) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    val m = context.getSystemService(NotificationManager::class.java) ?: return
    val ch = NotificationChannel(CHANNEL_ID, CHANNEL_NAME, NotificationManager.IMPORTANCE_HIGH)
    ch.description = "Real-time live delivery and cooking tracking on lock screen"
    ch.enableVibration(true)
    ch.lockscreenVisibility = android.app.Notification.VISIBILITY_PUBLIC
    m.createNotificationChannel(ch)
  }

  /** Frame A: the number of minutes is big, the word "min" stays small. */
  private fun bigNumber(label: String): CharSequence {
    val t = SpannableString(label)
    val end = label.takeWhile { it.isDigit() }.length
    if (end > 0) t.setSpan(RelativeSizeSpan(2.0f), 0, end, 0)
    return t
  }

  private fun openApp(context: Context, extra: String, value: String, code: Int): PendingIntent? {
    val launch = context.packageManager.getLaunchIntentForPackage(context.packageName) ?: return null
    launch.flags = Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP
    launch.putExtra(extra, value)
    return PendingIntent.getActivity(context, code, launch, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
  }

  /** True when the new step is older than the last drawn step for this order (source: goserve_card_steps). */
  fun isOld(context: Context, orderId: String, status: String?): Boolean =
    OrderStage.isOld(context.getSharedPreferences(STEPS_PREF, Context.MODE_PRIVATE).getInt(orderId, -1), status)

  /** False when it was not drawn (a status this app does not know keeps the last card; an older step is dropped; no permission). */
  fun show(context: Context, given: Card): Boolean {
    if (!OrderStage.known(given.status)) return false
    val drawn = context.getSharedPreferences(STEPS_PREF, Context.MODE_PRIVATE)
    if (OrderStage.isOld(drawn.getInt(given.orderId, -1), given.status)) return false
    channel(context)
    val id = idFor(given.orderId)
    val before = context.getSystemService(NotificationManager::class.java)?.activeNotifications
      ?.firstOrNull { it.id == id }?.notification?.extras?.getString(EXTRA_STATUS)   // P1-17: null when there is no card
    val c = given.copy(status = OrderStage.keepDoor(before, given.status))   // P1-18: never back from At your door
    val delivered = c.status == "delivered"
    val done = delivered || c.status == "cancelled"
    val views = RemoteViews(context.packageName, R.layout.goserve_order_card)
    views.setTextViewText(R.id.tv_eta_headline, OrderStage.word(c.status))
    if (!c.line.isNullOrEmpty() && !done) { views.setTextViewText(R.id.tv_order_status, c.line); views.setViewVisibility(R.id.tv_order_status, View.VISIBLE) }
    else views.setViewVisibility(R.id.tv_order_status, View.GONE)
    val hasMinutes = !c.minutes.isNullOrEmpty() && !done && c.status != "arriving"   // at the door there are no minutes left to show
    views.setViewVisibility(R.id.tv_eta_right, if (hasMinutes) View.VISIBLE else View.GONE)
    if (hasMinutes) views.setTextViewText(R.id.tv_eta_right, bigNumber(c.minutes!!))
    val step = OrderStage.step(c.status)
    views.setViewVisibility(R.id.steps, if (done) View.GONE else View.VISIBLE)
    for (i in SEG.indices) views.setInt(SEG[i], "setBackgroundColor", if (i <= step) GREEN else SEG_OFF)
    val showPin = !c.pin.isNullOrEmpty() && (c.status == "out_for_delivery" || c.status == "arriving")
    views.setViewVisibility(R.id.tv_pin, if (showPin) View.VISIBLE else View.GONE)
    if (showPin) views.setTextViewText(R.id.tv_pin, "Door PIN  ${c.pin}")

    var call: PendingIntent? = null
    var callWord: String? = null
    if (!done) {
      val fromReady = OrderStage.callsRider(c.status)
      val phone = (if (fromReady) c.riderPhone else c.kitchenPhone).takeUnless { it.isNullOrEmpty() } ?: c.supportPhone
      callWord = OrderStage.callWord(c.call, c.status, phone)
      if (callWord != null) {
        call = PendingIntent.getActivity(context, id + 100000, Intent(Intent.ACTION_DIAL, Uri.parse("tel:$phone")), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
      }
    } else if (delivered) {
      callWord = "Share feedback"
      call = openApp(context, "rate_order", c.orderId, id + 200000)
    }
    views.setViewVisibility(R.id.bottom_row, if (showPin || call != null) View.VISIBLE else View.GONE)
    if (call != null) { views.setTextViewText(R.id.tv_call, callWord); views.setOnClickPendingIntent(R.id.tv_call, call); views.setViewVisibility(R.id.tv_call, View.VISIBLE) }
    else views.setViewVisibility(R.id.tv_call, View.GONE)

    // Collapsed: only the step word, the line and the minutes, so the line keeps its full height.
    val small = RemoteViews(context.packageName, R.layout.goserve_order_card)
    small.setTextViewText(R.id.tv_eta_headline, OrderStage.word(c.status))
    if (!c.line.isNullOrEmpty() && !done) small.setTextViewText(R.id.tv_order_status, c.line) else small.setViewVisibility(R.id.tv_order_status, View.GONE)
    small.setViewVisibility(R.id.tv_eta_right, if (hasMinutes) View.VISIBLE else View.GONE)
    if (hasMinutes) small.setTextViewText(R.id.tv_eta_right, bigNumber(c.minutes!!))
    small.setViewVisibility(R.id.steps, View.GONE)
    small.setViewVisibility(R.id.bottom_row, View.GONE)

    val b = NotificationCompat.Builder(context, CHANNEL_ID)
      .setSmallIcon(R.drawable.goserve_card_icon)
      .setColor(GREEN)
      .setSubText(c.kitchen?.takeIf { it.isNotEmpty() })
      .setShowWhen(true)
      .setContentTitle(OrderStage.word(c.status))
      .setContentText(if (hasMinutes) c.minutes else c.line ?: "")
      .setCustomContentView(small)
      .setCustomBigContentView(views)
      .setStyle(NotificationCompat.DecoratedCustomViewStyle())
      .setContentIntent(openApp(context, "order_id", c.orderId, id))
      .setPriority(NotificationCompat.PRIORITY_HIGH)
      .setCategory(NotificationCompat.CATEGORY_STATUS)
      .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
      .setOnlyAlertOnce(!OrderStage.alertsAgain(before, c.status))   // P1-17: a new step alerts; the same step again stays silent
      .addExtras(Bundle().apply { putString(EXTRA_STATUS, c.status) })
      .setOngoing(!done)
      .setAutoCancel(done)
      .setGroup(GROUP)
    if (!done) b.setTimeoutAfter(CARD_TIMEOUT_MS)
    return try {
      val nm = NotificationManagerCompat.from(context)
      nm.notify(id, b.build())
      val e = drawn.edit()
      if (drawn.all.size > MAX_STEPS) e.clear()
      e.putInt(c.orderId, OrderStage.order(c.status)).apply()
      summary(context, nm)
      true
    } catch (e: SecurityException) {
      false   // the alert permission is not granted
    }
  }

  fun clear(context: Context, orderId: String) {
    val nm = NotificationManagerCompat.from(context)
    nm.cancel(idFor(orderId))
    try { summary(context, nm) } catch (e: SecurityException) { /* no permission */ }
  }

  /** Two order cards group under one row that says how many orders. */
  private fun summary(context: Context, nm: NotificationManagerCompat) {
    val m = context.getSystemService(NotificationManager::class.java) ?: return
    val n = m.activeNotifications.count { it.id != SUMMARY_ID && GROUP == it.notification.group }
    if (n < 2) { nm.cancel(SUMMARY_ID); return }
    val text = "$n orders"
    nm.notify(SUMMARY_ID, NotificationCompat.Builder(context, CHANNEL_ID)
      .setSmallIcon(R.drawable.goserve_card_icon).setColor(GREEN).setContentTitle(text).setContentText(text)
      .setStyle(NotificationCompat.InboxStyle().setSummaryText(text)).setGroup(GROUP).setGroupSummary(true).setOnlyAlertOnce(true).build())
  }
}
