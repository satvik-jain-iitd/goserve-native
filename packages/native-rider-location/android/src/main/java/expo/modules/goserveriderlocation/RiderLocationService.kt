// The rider's place while online, read and sent by the phone itself (DEC-20). Web's RiderGate does this from the page, so it
// stops when the screen goes off or Google Maps comes in front; a foreground service with its notification keeps going
// (build guide A9). It sends web's rider_ping with the rider's own sign-in token; the app hands in each new token, and the
// service asks for one before the current one ends. It never refreshes the sign-in itself, so the app stays its only keeper.
package expo.modules.goserveriderlocation

import android.Manifest
import android.annotation.SuppressLint
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import androidx.core.app.NotificationCompat
import androidx.core.app.ServiceCompat
import androidx.core.content.ContextCompat
import com.google.android.gms.location.FusedLocationProviderClient
import com.google.android.gms.location.LocationAvailability
import com.google.android.gms.location.LocationCallback
import com.google.android.gms.location.LocationRequest
import com.google.android.gms.location.LocationResult
import com.google.android.gms.location.LocationServices
import com.google.android.gms.location.Priority
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors

class RiderLocationService : Service() {
  interface Listener {
    fun onSpot(lat: Double, lng: Double, accuracy: Float?)
    /** The place stopped: denied when the phone refused the location (web story 1497 shows a line only then). */
    fun onOff(denied: Boolean)
    fun onSend(ok: Boolean, code: Int)
    fun onNeedToken()
  }

  companion object {
    private const val NOTE_ID = 7301
    private const val CHANNEL = "goserve_rider_duty"
    @Volatile var listener: Listener? = null
    @Volatile var running = false
      private set
    @Volatile private var token: String? = null
    @Volatile private var tokenEnds: Long? = null

    fun setToken(t: String?) {
      token = t?.takeIf { it.isNotEmpty() }
      tokenEnds = token?.let { RiderPing.expiresAt(it) }
    }

    fun hasPlace(context: Context): Boolean =
      ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED ||
        ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED

    /** Start (or update) the service. False when the location is not allowed or the phone refused the start. */
    fun start(context: Context, url: String, key: String, token: String, title: String, text: String): Boolean {
      if (url.isEmpty() || key.isEmpty() || !hasPlace(context)) return false
      setToken(token)
      val i = Intent(context, RiderLocationService::class.java)
        .putExtra("url", url).putExtra("key", key).putExtra("title", title).putExtra("text", text)
      return try { ContextCompat.startForegroundService(context, i); true } catch (e: Exception) { false }
    }

    fun stop(context: Context) {
      context.stopService(Intent(context, RiderLocationService::class.java))
    }
  }

  private var url = ""
  private var key = ""
  @Volatile private var last: DoubleArray? = null
  private var lastSentMs: Long? = null
  private var lastAskMs: Long? = null
  private val main = Handler(Looper.getMainLooper())
  private var net: ExecutorService? = null
  private var place: FusedLocationProviderClient? = null

  // Web: "a 1 s check keeps the gap within a second of 10 s", and the last place goes again when no new one comes.
  private val tick = object : Runnable {
    override fun run() { send(); main.postDelayed(this, 1_000L) }
  }

  private val heard = object : LocationCallback() {
    override fun onLocationResult(result: LocationResult) {
      val l = result.lastLocation ?: return
      last = doubleArrayOf(l.latitude, l.longitude)
      listener?.onSpot(l.latitude, l.longitude, if (l.hasAccuracy()) l.accuracy else null)
      send()
    }

    // Web: any error clears the place (a place sent again must be true); a weak signal is not a refusal, so no line.
    override fun onLocationAvailability(availability: LocationAvailability) {
      if (!availability.isLocationAvailable) { last = null; listener?.onOff(false) }
    }
  }

  override fun onBind(intent: Intent?): IBinder? = null

  @SuppressLint("MissingPermission")
  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    url = intent?.getStringExtra("url") ?: url
    key = intent?.getStringExtra("key") ?: key
    val title = intent?.getStringExtra("title") ?: ""
    val text = intent?.getStringExtra("text") ?: ""
    val allowed = hasPlace(this)
    try {
      val type = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION else 0
      ServiceCompat.startForeground(this, NOTE_ID, note(title, text), type)
    } catch (e: Exception) {
      listener?.onOff(!allowed)
      stopSelf()
      return START_NOT_STICKY
    }
    if (!allowed || url.isEmpty() || key.isEmpty()) {
      listener?.onOff(!allowed)
      stopSelf()
      return START_NOT_STICKY
    }
    if (!running) {
      running = true
      net = Executors.newSingleThreadExecutor()
      val ask = LocationRequest.Builder(Priority.PRIORITY_HIGH_ACCURACY, RiderPing.EVERY_MS)   // web: enableHighAccuracy, maximumAge 10 s
        .setMinUpdateIntervalMillis(5_000L)
        .build()
      place = LocationServices.getFusedLocationProviderClient(this).also {
        try { it.requestLocationUpdates(ask, heard, Looper.getMainLooper()) } catch (e: SecurityException) { listener?.onOff(true) }
      }
      main.post(tick)
    }
    return START_NOT_STICKY
  }

  override fun onDestroy() {
    running = false
    main.removeCallbacks(tick)
    place?.removeLocationUpdates(heard)
    place = null
    net?.shutdown()
    net = null
    last = null
    TripAlert.stop(this)   // P1-26: offline or signed out leaves no card behind
    super.onDestroy()
  }

  private fun send() {
    val p = last ?: return
    val now = System.currentTimeMillis()
    if (!RiderPing.shouldSend(lastSentMs, now)) return
    val t = token
    if (t == null || RiderPing.ended(tokenEnds, now)) { askToken(now); return }
    if (RiderPing.endsSoon(tokenEnds, now)) askToken(now)
    lastSentMs = now
    val u = url
    val k = key
    val pool = net ?: return
    try {
      pool.execute {
        val code = RiderPing.post(u, k, t, p[0], p[1])
        if (code == 401) main.post { askToken(System.currentTimeMillis()) }
        listener?.onSend(code in 200..299, code)
        // P1-26: in the same worker run, right after the place: which of my trips are open? Not on a dead network.
        // P1-26b: read first, then check the service still runs, so a read that ends after onDestroy draws no card.
        if (code != -1) { val open = RiderPing.trips(u, k, t); if (running) TripAlert.heard(applicationContext, open) }
      }
    } catch (e: Exception) { /* stopping */ }
  }

  private fun askToken(now: Long) {
    val before = lastAskMs
    if (before != null && now - before < RiderPing.ASK_GAP_MS) return
    lastAskMs = now
    listener?.onNeedToken()
  }

  private fun note(title: String, text: String): Notification {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      val nm = getSystemService(NotificationManager::class.java)
      if (nm != null && nm.getNotificationChannel(CHANNEL) == null) {
        nm.createNotificationChannel(NotificationChannel(CHANNEL, "On duty", NotificationManager.IMPORTANCE_LOW).apply { setShowBadge(false) })
      }
    }
    val open = packageManager.getLaunchIntentForPackage(packageName)?.let {
      PendingIntent.getActivity(this, 0, it, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
    }
    return NotificationCompat.Builder(this, CHANNEL)
      .setSmallIcon(R.drawable.goserve_rider_sign)   // L1: the rider app's own sign, as on the trip card
      .setColor(TripAlert.GREEN)
      .setContentTitle(title)
      .setContentText(text)
      .setStyle(NotificationCompat.BigTextStyle().bigText(text))
      .setOngoing(true)
      .setOnlyAlertOnce(true)
      .setCategory(NotificationCompat.CATEGORY_SERVICE)
      .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)
      .setContentIntent(open)
      .build()
  }
}
