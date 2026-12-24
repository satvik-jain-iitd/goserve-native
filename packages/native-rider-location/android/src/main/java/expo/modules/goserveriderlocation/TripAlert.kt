// P1-25 (audit N6): a trip given while GoServe is behind another app, or with the screen off, draws one card that rings by
// itself: Android repeats the channel's sound (the kitchen's ring, res/raw) for a card with FLAG_INSISTENT, on the alarm
// volume, until the rider opens the app, the trip is gone, he pulls the shade, or RING_MAX_MS is over. A trip rings once.
// With GoServe on the screen no card is drawn. A small copy of native-loud-alert's KitchenAlert (after P1-21b). R6: the
// server's trip push (RiderPushService) draws the same card with the push's words; the duty service's card keeps the two
// fixed lines.
package expo.modules.goserveriderlocation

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
import android.os.Handler
import android.os.Looper
import android.text.SpannableString
import android.text.style.RelativeSizeSpan
import android.util.Log
import android.view.View
import android.widget.RemoteViews
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit

object TripAlert {
  const val CHANNEL_ID = "goserve_rider_new_trip"
  private const val CHANNEL_NAME = "New deliveries"
  const val NOTE_ID = 7302                    // the duty notice is 7301
  const val RING_MAX_MS = 30L * 60 * 1000     // the kitchen's number; one number to tune
  // Android repeats an insistent card's buzz from its start, so one loop is one ring (4 s), as P1-21b.
  val LOOP_BUZZ = longArrayOf(0L, 300L, 150L, 300L, 3_250L)
  private const val TITLE = "New delivery"
  private const val TEXT = "Open GoServe to see the pick up."
  val GREEN = 0xFF45654E.toInt()   // L1: the brand green behind the sign; one place for both of the rider's notices

  // Touched only on the main thread, as Bubble does.
  private val main = Handler(Looper.getMainLooper())
  private var front = true                          // GoServe is on the screen
  private val known = mutableSetOf<String>()        // the trips this phone has shown or rung for
  private val rung = mutableSetOf<String>()         // the trips the card on the shade is for
  private val pushed = mutableSetOf<String>()       // R6: trips a push gave that the server's list has not shown yet

  /** The service's answer each turn: the rider's open trips, or null for no answer (which changes nothing). */
  fun heard(context: Context, open: List<String>?) {
    if (open == null) return
    val app = context.applicationContext
    main.post {
      val had = rung.isNotEmpty()
      // R6: a trip a push gave stays until the list shows it, so a list read that started before the push (and lands after
      // it, without the trip) neither takes its card away nor rings it again. Once listed, the list decides.
      pushed.removeAll(open.toSet())
      val keep = open.toSet() + pushed
      known.retainAll(keep)
      rung.retainAll(keep)
      val fresh = open.filter { it !in known }
      known.addAll(open)
      if (front) return@post
      if (fresh.isNotEmpty()) { rung.addAll(fresh); show(app) }
      else if (had && rung.isEmpty()) clear(app)   // the trip the card rang for is gone
    }
  }

  /** GoServe came on the screen (true) or left it (false), by the bubble's own rule. On the screen the ring stops. */
  fun front(context: Context?, f: Boolean) {
    main.post {
      front = f
      if (!f) return@post
      if (rung.isNotEmpty()) Bubble.listener?.onOpen(null)   // the app's own "open": the Delivery tab shows, as the bubble's "Open GoServe"
      // PR #3 finding 2: a card a push drew outlives its process, and a new process starts with rung empty. So the card goes
      // every time, as the kitchen's come-to-front does; a cancel of a card that is not there does nothing.
      rung.clear()
      context?.let { clear(it) }
    }
  }

  /** The service ends (offline, sign out): no card is left behind. */
  fun stop(context: Context) {
    val app = context.applicationContext
    main.post { known.clear(); rung.clear(); pushed.clear(); clear(app) }
  }

  /** R6: the server's trip push (kind rider_trip; status new or clear; order_id; title, body, big). False when the push is
   *  not ours, so Expo gets it. A trip rings once, from the push or from the duty service, whichever comes first. */
  fun fromPush(context: Context, data: Map<String, String>): Boolean {
    if (data["kind"] != "rider_trip") return false
    val app = context.applicationContext
    val id = data["order_id"] ?: ""
    // The trap (design file, 3.3): a process that a push starts has no screen, but the variable starts true. Ask Android.
    val shown = inFront()
    val head = data["title"]?.takeIf { it.isNotEmpty() } ?: TITLE
    val line = data["body"]?.takeIf { it.isNotEmpty() } ?: TEXT
    val big = data["big"] ?: ""
    fun work() {
      when (data["status"]) {
        "new" -> {
          if (id in known) return
          known.add(id)
          pushed.add(id)
          if (shown) return
          rung.add(id)
          show(app, head, line, big)
        }
        // shortcut: in a new process (Android closed the old one) rung is empty, so a clear takes the card away even when
        // it rang for two trips. The upgrade: one card per trip, as the kitchen's idFor does.
        "clear" -> { known.remove(id); pushed.remove(id); rung.remove(id); if (rung.isEmpty()) clear(app) }
      }
    }
    // QA's finding 1: Firebase keeps the phone awake only until the push's handler returns, so the card is drawn before
    // this returns, as the kitchen's is. The state stays on the main thread; the push's thread waits for it, at most 2 s.
    if (Looper.myLooper() == Looper.getMainLooper()) work()
    else {
      val done = CountDownLatch(1)
      main.post { try { work() } finally { done.countDown() } }
      try { done.await(2, TimeUnit.SECONDS) } catch (e: InterruptedException) { Thread.currentThread().interrupt() }
    }
    return true
  }

  /** R6: GoServe is on the screen, asked from Android, as KitchenAlert.inFront() does. */
  private fun inFront(): Boolean {
    val info = ActivityManager.RunningAppProcessInfo()
    ActivityManager.getMyMemoryState(info)
    return info.importance == ActivityManager.RunningAppProcessInfo.IMPORTANCE_FOREGROUND
  }

  private fun ring(context: Context): Uri =
    Uri.parse("android.resource://${context.packageName}/raw/${context.resources.getResourceEntryName(R.raw.goserve_rider_ring)}")

  private fun channel(context: Context) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    val m = context.getSystemService(NotificationManager::class.java) ?: return
    val ch = NotificationChannel(CHANNEL_ID, CHANNEL_NAME, NotificationManager.IMPORTANCE_HIGH)
    ch.description = "Rings until a new delivery is seen"
    ch.setSound(ring(context), AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build())
    ch.enableVibration(true)
    ch.vibrationPattern = LOOP_BUZZ
    ch.lockscreenVisibility = Notification.VISIBILITY_PUBLIC
    m.createNotificationChannel(ch)
  }

  private fun openApp(context: Context): PendingIntent? {
    val launch = context.packageManager.getLaunchIntentForPackage(context.packageName) ?: return null
    launch.flags = Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP
    return PendingIntent.getActivity(context, NOTE_ID, launch, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
  }

  // L5 (section 17): the big fact's first run of digits at twice the size, as OrderCard.bigNumber does for "20 min", but
  // anywhere in the text ("3 items", "10 min", "Rs 45"). With no digit the text stays as it is.
  // Only plain digits join the run, and that is meant. The rider's money comes as "Rs 450", or as "Rs 450.50" when the
  // total has paise (R1b): the rupees are big and ".50" stays small, as a price reads. No comma is ever sent.
  private fun bigDigits(text: String): CharSequence {
    val start = text.indexOfFirst { it.isDigit() }
    if (start < 0) return text
    val end = start + text.drop(start).takeWhile { it.isDigit() }.length
    val t = SpannableString(text)
    t.setSpan(RelativeSizeSpan(2.0f), start, end, 0)
    return t
  }

  // L3 (section 17): the card in the customer card's pattern (res/layout/goserve_staff_card.xml). The big fact is hidden
  // when it is empty. R6: a push's card has the push's words; the duty service's card has the fixed ones, so no big fact.
  private fun card(context: Context, head: String, line: String, big: String): RemoteViews {
    val v = RemoteViews(context.packageName, R.layout.goserve_staff_card)
    v.setTextViewText(R.id.tv_staff_head, head)
    v.setTextViewText(R.id.tv_staff_line, line)
    if (big.isEmpty()) v.setViewVisibility(R.id.tv_staff_big, View.GONE) else v.setTextViewText(R.id.tv_staff_big, bigDigits(big))
    return v
  }

  private fun show(context: Context, head: String = TITLE, line: String = TEXT, big: String = "") {
    channel(context)
    val n = NotificationCompat.Builder(context, CHANNEL_ID)
      .setSmallIcon(R.drawable.goserve_rider_sign)   // L1: the rider app's own sign (section 17)
      .setColor(GREEN)
      .setContentTitle(head)
      .setContentText(line)
      .setCustomContentView(card(context, head, line, big))      // L3: Android draws its header (sign, name, time) above it
      .setCustomBigContentView(card(context, head, line, big))   // one copy each, as OrderCard does
      .setStyle(NotificationCompat.DecoratedCustomViewStyle())
      .setContentIntent(openApp(context))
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
      NotificationManagerCompat.from(context).notify(NOTE_ID, n)
      Log.i("GoServeTrip", "ring")   // QA's proof on the phone; no id, no token
    } catch (e: SecurityException) {
      /* alerts not allowed: nothing rings */
    }
  }

  private fun clear(context: Context) {
    NotificationManagerCompat.from(context).cancel(NOTE_ID)
  }
}
