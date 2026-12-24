// P1-25 (audit N6): a trip given while GoServe is behind another app, or with the screen off, draws one card that rings by
// itself: Android repeats the channel's sound (the kitchen's ring, res/raw) for a card with FLAG_INSISTENT, on the alarm
// volume, until the rider opens the app, the trip is gone, he pulls the shade, or RING_MAX_MS is over. A trip rings once.
// With GoServe on the screen no card is drawn. A small copy of native-loud-alert's KitchenAlert (after P1-21b); no push,
// and it reads no data from anyone: the card has only its two fixed lines.
package expo.modules.goserveriderlocation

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

  /** The service's answer each turn: the rider's open trips, or null for no answer (which changes nothing). */
  fun heard(context: Context, open: List<String>?) {
    if (open == null) return
    val app = context.applicationContext
    main.post {
      val had = rung.isNotEmpty()
      known.retainAll(open.toSet())
      rung.retainAll(open.toSet())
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
      if (f && rung.isNotEmpty()) {
        Bubble.listener?.onOpen(null)   // the app's own "open": the Delivery tab shows, as the bubble's "Open GoServe"
        rung.clear()
        context?.let { clear(it) }
      }
    }
  }

  /** The service ends (offline, sign out): no card is left behind. */
  fun stop(context: Context) {
    val app = context.applicationContext
    main.post { known.clear(); rung.clear(); clear(app) }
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

  // L3 (section 17): the card in the customer card's pattern (res/layout/goserve_staff_card.xml). The big fact is hidden
  // when it is empty. For now the words are the fixed ones of today, so the big fact is empty.
  private fun card(context: Context, head: String, line: String, big: String): RemoteViews {
    val v = RemoteViews(context.packageName, R.layout.goserve_staff_card)
    v.setTextViewText(R.id.tv_staff_head, head)
    v.setTextViewText(R.id.tv_staff_line, line)
    if (big.isEmpty()) v.setViewVisibility(R.id.tv_staff_big, View.GONE) else v.setTextViewText(R.id.tv_staff_big, bigDigits(big))
    return v
  }

  private fun show(context: Context) {
    channel(context)
    val n = NotificationCompat.Builder(context, CHANNEL_ID)
      .setSmallIcon(R.drawable.goserve_rider_sign)   // L1: the rider app's own sign (section 17)
      .setColor(GREEN)
      .setContentTitle(TITLE)
      .setContentText(TEXT)
      .setCustomContentView(card(context, TITLE, TEXT, ""))      // L3: Android draws its header (sign, name, time) above it
      .setCustomBigContentView(card(context, TITLE, TEXT, ""))   // one copy each, as OrderCard does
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
