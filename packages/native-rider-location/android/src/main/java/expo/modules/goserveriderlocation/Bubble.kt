// The rider bubble (DEC-29), drawn by the phone over the rider's map app while GoServe is not on the screen. The rider app
// decides every word (apps/rider/src/lib/bubble.ts); this file only draws it, takes the drag and the taps, and hides it.
// Looks from the design canvas "GoServe rider bubble" and the GoServe design system: the button stays paper by Day and by
// Night (the slip rule), the live dot, the ring and the count in the action colour, the card a square paper slip.
// Owner's answers (DEC-30): the card only shows and opens GoServe; a new trip buzzes once; hidden until the next new trip.
package expo.modules.goserveriderlocation

import android.annotation.SuppressLint
import android.app.ActivityManager
import android.content.Context
import android.content.Intent
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.PixelFormat
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.provider.Settings
import android.text.TextUtils
import android.util.TypedValue
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.ViewConfiguration
import android.view.ViewGroup
import android.view.WindowManager
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.TextView
import androidx.core.content.res.ResourcesCompat
import kotlin.math.hypot

/** One state from the rider app (packages/native-rider-location/src/index.ts BubbleState). */
data class BubbleCard(
  val kicker: String, val no: String?, val title: String, val lines: List<String>,
  val moneyLabel: String?, val money: String?, val code: String?, val callLabel: String?, val call: String?,
)

data class BubbleState(
  val step: String, val pill: String?, val warn: Boolean, val count: Int, val card: BubbleCard?, val orderId: String?, val night: Boolean,
) {
  companion object {
    private fun str(m: Map<*, *>, k: String): String? = (m[k] as? String)?.takeIf { it.isNotEmpty() }

    fun of(m: Map<String, Any?>?): BubbleState? {
      if (m == null) return null
      val step = str(m, "step") ?: return null
      val c = m["card"] as? Map<*, *>
      val card = c?.let {
        BubbleCard(
          kicker = str(it, "kicker") ?: "", no = str(it, "no"), title = str(it, "title") ?: "",
          lines = (it["lines"] as? List<*>)?.mapNotNull { l -> (l as? String)?.takeIf { s -> s.isNotEmpty() } } ?: emptyList(),
          moneyLabel = str(it, "moneyLabel"), money = str(it, "money"), code = str(it, "code"), callLabel = str(it, "callLabel"), call = str(it, "call"),
        )
      }
      return BubbleState(step, str(m, "pill"), m["warn"] == true, (m["count"] as? Number)?.toInt() ?: 0, card, str(m, "orderId"), m["night"] == true)
    }
  }
}

/** The design system's colours (tokens.json 3.1), Day and Night. */
private class Ink(night: Boolean) {
  val paper = 0xFFF7F3EF.toInt()                                       // the button: paper in both themes
  val surface = if (night) 0xFF141C2E.toInt() else 0xFFF7F3EF.toInt()  // the pill and the card
  val ink = if (night) 0xFFE8ECF5.toInt() else 0xFF263528.toInt()
  val muted = if (night) 0xFFA9B3C9.toInt() else 0xFF46524A.toInt()
  val line = if (night) 0xFF5E6B88.toInt() else 0xFFBFCFB4.toInt()
  val action = if (night) 0xFFC8D888.toInt() else 0xFF45654E.toInt()
  val onAction = if (night) 0xFF263528.toInt() else 0xFFFFFFFF.toInt()
  val error = if (night) 0xFFFF8A80.toInt() else 0xFFB3261E.toInt()
  val dim: Int = if (night) 0x80050810.toInt() else 0x47263528
  val sage = 0xFFBFCFB4.toInt()                                        // the button's own hairline (it is paper)
}

/** The cross the bubble is dragged to. */
private class Cross(context: Context, tint: Int, private val stroke: Float) : View(context) {
  private val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = tint; strokeWidth = stroke; strokeCap = Paint.Cap.ROUND; style = Paint.Style.STROKE }
  override fun onDraw(canvas: Canvas) {
    super.onDraw(canvas)
    val w = width.toFloat(); val h = height.toFloat(); val a = w * 0.36f; val b = w * 0.64f
    canvas.drawLine(a, h * 0.36f, b, h * 0.64f, paint)
    canvas.drawLine(b, h * 0.36f, a, h * 0.64f, paint)
  }
}

@SuppressLint("StaticFieldLeak")   // the application context only
object Bubble {
  interface Listener {
    fun onOpen(orderId: String?)
    fun onHidden()
  }

  @Volatile var listener: Listener? = null
  private val main = Handler(Looper.getMainLooper())
  private var ctx: Context? = null
  private var wm: WindowManager? = null
  private var state: BubbleState? = null
  private var front = true
  private var hidden = false
  private var lastNew: String? = null
  private var head: LinearLayout? = null
  private var headParams: WindowManager.LayoutParams? = null
  private var disc: FrameLayout? = null
  private var card: FrameLayout? = null
  private var trash: LinearLayout? = null
  private var onLeft = false
  private var y = -1
  private var held = false   // the rider's finger is on the bubble: a new state waits for the drop

  fun attach(context: Context) {
    if (ctx != null) return
    ctx = context.applicationContext
    wm = ctx?.getSystemService(Context.WINDOW_SERVICE) as? WindowManager
  }

  /** yes: Android allows it; no: not turned on yet; never: this phone cannot have it (Android Go). */
  fun allowed(context: Context): String {
    if (Settings.canDrawOverlays(context)) return "yes"
    val low = (context.getSystemService(Context.ACTIVITY_SERVICE) as? ActivityManager)?.isLowRamDevice == true
    return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q && low) "never" else "no"
  }

  fun set(s: BubbleState?) {
    main.post {
      val before = state
      if (s != null && s.step == "new" && s.orderId != lastNew) { lastNew = s.orderId; hidden = false; buzz() }
      if (s == null) hidden = false
      state = s
      if (before?.step != s?.step || before?.orderId != s?.orderId) closeCard()
      render()
    }
  }

  fun foreground(f: Boolean) {
    main.post { front = f; if (f) { closeCard(); removeTrash() }; render() }
  }

  private fun render() {
    val c = ctx ?: return
    val s = state
    if (s == null || front || hidden || !Settings.canDrawOverlays(c)) { held = false; removeHead(); closeCard(); removeTrash(); return }
    if (held) return
    drawHead(c, s)
  }

  // ---- sizes, fonts, windows ----

  private fun dp(c: Context, v: Float): Int = TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v, c.resources.displayMetrics).toInt()
  private fun font(c: Context, id: Int): Typeface? = try { ResourcesCompat.getFont(c, id) } catch (e: Exception) { null }

  private fun params(w: Int, h: Int, touchable: Boolean = true): WindowManager.LayoutParams {
    val type = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
      else WindowManager.LayoutParams.TYPE_PHONE   // Android 7 only (minSdk 24)
    val flags = WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or (if (touchable) 0 else WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE)
    return WindowManager.LayoutParams(w, h, type, flags, PixelFormat.TRANSLUCENT).apply { gravity = Gravity.TOP or Gravity.START }
  }

  private fun text(c: Context, s: String, fontId: Int, sizeSp: Float, color: Int, spacing: Float = 0f): TextView =
    TextView(c).apply {
      text = s; setTextColor(color); setTextSize(TypedValue.COMPLEX_UNIT_SP, sizeSp); font(c, fontId)?.let { typeface = it }
      letterSpacing = spacing; includeFontPadding = false
    }

  private fun box(fill: Int, radiusPx: Float, strokePx: Int = 0, strokeColor: Int = 0, oval: Boolean = false): GradientDrawable =
    GradientDrawable().apply {
      shape = if (oval) GradientDrawable.OVAL else GradientDrawable.RECTANGLE
      setColor(fill); if (!oval) cornerRadius = radiusPx; if (strokePx > 0) setStroke(strokePx, strokeColor)
    }

  // ---- the head: the paper button and, beside it on the map's side, the pill ----

  @SuppressLint("ClickableViewAccessibility")
  private fun drawHead(c: Context, s: BubbleState) {
    val ink = Ink(s.night)
    val root = head ?: LinearLayout(c).apply { orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL; clipChildren = false; clipToPadding = false }
    root.removeAllViews()
    val d = button(c, s, ink)
    val p = s.pill?.let { pill(c, s, ink, it) }
    if (onLeft) { root.addView(d); p?.let { root.addView(it) } } else { p?.let { root.addView(it) }; root.addView(d) }
    disc = d
    d.contentDescription = "GoServe: " + (s.pill ?: "online, waiting for a trip")
    d.setOnTouchListener(drag(c))
    if (head == null) {
      val m = c.resources.displayMetrics
      if (y < 0) y = (m.heightPixels * 0.35f).toInt()
      val lp = params(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT)
      head = root; headParams = lp
      try { wm?.addView(root, lp) } catch (e: Exception) { head = null; headParams = null; return }
    }
    place(c)
  }

  private fun place(c: Context) {
    val lp = headParams ?: return
    val v = head ?: return
    lp.gravity = Gravity.TOP or (if (onLeft) Gravity.START else Gravity.END)
    lp.x = dp(c, 4f); lp.y = y
    try { wm?.updateViewLayout(v, lp) } catch (e: Exception) { /* gone */ }
  }

  private fun button(c: Context, s: BubbleState, ink: Ink): FrameLayout {
    val outer = FrameLayout(c).apply { layoutParams = LinearLayout.LayoutParams(dp(c, 80f), dp(c, 80f)); clipChildren = false; clipToPadding = false }
    if (s.step == "new") {   // the ring of a new trip
      outer.addView(View(c).apply { background = box(0, 0f, dp(c, 3f), ink.action, oval = true) }, FrameLayout.LayoutParams(dp(c, 80f), dp(c, 80f), Gravity.CENTER))
    }
    val stroke = when { s.warn -> ink.error; s.step == "waiting" -> ink.sage; else -> ink.action }
    val inner = FrameLayout(c).apply {
      background = box(ink.paper, 0f, dp(c, if (s.step == "waiting") 1f else 2f), stroke, oval = true)
      elevation = dp(c, 8f).toFloat()
    }
    inner.addView(ImageView(c).apply { setImageResource(R.drawable.goserve_bubble_pin); scaleType = ImageView.ScaleType.FIT_CENTER; importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO },
      FrameLayout.LayoutParams(dp(c, 36f), dp(c, 36f), Gravity.CENTER))
    outer.addView(inner, FrameLayout.LayoutParams(dp(c, 60f), dp(c, 60f), Gravity.CENTER))
    if (s.step == "waiting") {   // the live dot
      outer.addView(View(c).apply { background = box(ink.action, 0f, dp(c, 2f), ink.paper, oval = true); elevation = dp(c, 9f).toFloat() },
        FrameLayout.LayoutParams(dp(c, 14f), dp(c, 14f), Gravity.TOP or Gravity.END).apply { topMargin = dp(c, 12f); marginEnd = dp(c, 12f) })
    }
    if (s.count > 0) {   // the count of a new trip, in the action colour (red is only for errors)
      val b = text(c, s.count.toString(), R.font.goserve_mono_500, 12f, ink.onAction).apply {
        gravity = Gravity.CENTER; minWidth = dp(c, 22f); setPadding(dp(c, 6f), 0, dp(c, 6f), 0)
        background = box(ink.action, dp(c, 11f).toFloat()); elevation = dp(c, 9f).toFloat()
      }
      outer.addView(b, FrameLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, dp(c, 22f), Gravity.TOP or Gravity.END).apply { topMargin = dp(c, 6f); marginEnd = dp(c, 6f) })
    }
    return outer
  }

  private fun pill(c: Context, s: BubbleState, ink: Ink, words: String): LinearLayout {
    val kicker = when (s.step) { "new" -> "NEW TRIP"; "location" -> null; else -> s.card?.kicker }
    return LinearLayout(c).apply {
      orientation = LinearLayout.VERTICAL
      setPadding(dp(c, 12f), dp(c, 8f), dp(c, 12f), dp(c, 8f))
      background = box(ink.surface, dp(c, 6f).toFloat(), dp(c, 1f), if (s.warn) ink.error else ink.line)
      elevation = dp(c, 6f).toFloat()
      kicker?.let { addView(text(c, it, R.font.goserve_mono_400, 12f, ink.muted, 0.06f)) }
      addView(text(c, words, R.font.goserve_anek_600, 16f, if (s.warn) ink.error else ink.ink).apply { maxLines = 1; ellipsize = TextUtils.TruncateAt.END })
      layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply {
        if (onLeft) marginStart = dp(c, 2f) else marginEnd = dp(c, 2f)
      }
    }
  }

  private fun removeHead() {
    head?.let { try { wm?.removeView(it) } catch (e: Exception) { /* gone */ } }
    head = null; headParams = null; disc = null
  }

  // ---- the card: a square paper slip, opened by a tap ----

  private fun openCard(c: Context, s: BubbleState) {
    val k = s.card ?: return
    closeCard()
    val ink = Ink(s.night)
    val shade = FrameLayout(c).apply { setBackgroundColor(ink.dim); setOnClickListener { closeCard() } }
    val slip = LinearLayout(c).apply {
      orientation = LinearLayout.VERTICAL
      setPadding(dp(c, 20f), dp(c, 20f), dp(c, 20f), dp(c, 16f))
      background = box(ink.surface, 0f, dp(c, 1f), ink.line)
      elevation = dp(c, 10f).toFloat()
      isClickable = true   // a tap on the slip does not close it
    }
    val gap = { v: View, top: Float -> slip.addView(v, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply { topMargin = dp(c, top) }) }
    val row = LinearLayout(c).apply { orientation = LinearLayout.HORIZONTAL; gravity = Gravity.BOTTOM }
    row.addView(text(c, k.kicker, R.font.goserve_mono_400, 12f, ink.muted, 0.06f), LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))
    k.no?.let { row.addView(text(c, it, R.font.goserve_mono_400, 12f, ink.muted)) }
    gap(row, 0f)
    gap(text(c, k.title, R.font.goserve_anek_600, 18f, ink.ink), 12f)
    k.lines.forEach { gap(text(c, it, R.font.goserve_anek_400, 15f, ink.muted), 2f) }
    k.code?.let { gap(text(c, it, R.font.goserve_mono_500, 36f, ink.ink, 0.15f), 10f) }
    val moneyLabel = k.moneyLabel
    val money = k.money
    if (moneyLabel != null && money != null) {
      // FND-0175: a bare View with WRAP_CONTENT takes all the height left (View.getDefaultSize), and the buttons fell off
      // the screen (run 48577278720). So the dashed line has a fixed height.
      slip.addView(dashed(c, ink), LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(c, 3f)).apply { topMargin = dp(c, 12f) })
      val m = LinearLayout(c).apply { orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL }
      m.addView(text(c, moneyLabel, R.font.goserve_anek_600, 16f, ink.ink), LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))
      m.addView(text(c, money, R.font.goserve_mono_500, 24f, ink.ink))
      gap(m, 12f)
    }
    val buttons = LinearLayout(c).apply { orientation = LinearLayout.HORIZONTAL }
    val h = dp(c, 56f)
    val call = k.call
    val callLabel = k.callLabel
    if (call != null && callLabel != null) {   // the main button last (the owner's rule)
      buttons.addView(action(c, callLabel, ghost = true, ink = ink) { dial(c, call) }, LinearLayout.LayoutParams(0, h, 1f).apply { marginEnd = dp(c, 8f) })
    }
    buttons.addView(action(c, "Open GoServe", ghost = false, ink = ink) { openApp(c, s.orderId) }, LinearLayout.LayoutParams(0, h, 1f))
    gap(buttons, 16f)
    val m = c.resources.displayMetrics
    val below = y + dp(c, 84f)
    val top = if (below + dp(c, 300f) < m.heightPixels) below else maxOf(dp(c, 24f), y - dp(c, 300f))
    shade.addView(slip, FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.TOP).apply {
      topMargin = top; marginStart = dp(c, 16f); marginEnd = dp(c, 16f)
    })
    card = shade
    try { wm?.addView(shade, params(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)) } catch (e: Exception) { card = null }
  }

  private fun dashed(c: Context, ink: Ink): View = View(c).apply {
    setLayerType(View.LAYER_TYPE_SOFTWARE, null)   // a dashed stroke draws only in software
    background = GradientDrawable().apply { shape = GradientDrawable.LINE; setStroke(dp(c, 1f), ink.line, dp(c, 4f).toFloat(), dp(c, 3f).toFloat()) }
    minimumHeight = dp(c, 3f)
  }

  private fun action(c: Context, label: String, ghost: Boolean, ink: Ink, onTap: () -> Unit): TextView =
    text(c, label, R.font.goserve_anek_600, 17f, if (ghost) ink.action else ink.onAction).apply {
      gravity = Gravity.CENTER; maxLines = 1; ellipsize = TextUtils.TruncateAt.END
      background = if (ghost) box(0, dp(c, 6f).toFloat(), dp(c, 1f), ink.action) else box(ink.action, dp(c, 6f).toFloat())
      isClickable = true; isFocusable = true
      setOnClickListener { onTap() }
    }

  private fun closeCard() {
    card?.let { try { wm?.removeView(it) } catch (e: Exception) { /* gone */ } }
    card = null
  }

  // ---- the drag, the cross, the taps ----

  private fun showTrash(c: Context, ink: Ink) {
    if (trash != null) return
    val t = LinearLayout(c).apply { orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER_HORIZONTAL }
    t.addView(Cross(c, ink.paper, dp(c, 2f).toFloat()).apply { background = box(0x8C263528.toInt(), 0f, dp(c, 2f), ink.paper, oval = true) },
      LinearLayout.LayoutParams(dp(c, 72f), dp(c, 72f)))
    t.addView(text(c, "Drop here to hide until the next trip", R.font.goserve_mono_400, 12f, 0xFF263528.toInt()).apply {
      setPadding(dp(c, 10f), dp(c, 4f), dp(c, 10f), dp(c, 4f)); background = box(ink.paper, dp(c, 6f).toFloat())
    }, LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply { topMargin = dp(c, 10f) })
    val lp = params(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT, touchable = false).apply {
      gravity = Gravity.BOTTOM or Gravity.CENTER_HORIZONTAL; this.y = dp(c, 56f)
    }
    trash = t
    try { wm?.addView(t, lp) } catch (e: Exception) { trash = null }
  }

  private fun removeTrash() {
    trash?.let { try { wm?.removeView(it) } catch (e: Exception) { /* gone */ } }
    trash = null
  }

  private fun drag(c: Context): View.OnTouchListener = object : View.OnTouchListener {
    private var downX = 0f
    private var downY = 0f
    private var dragging = false
    private val slop = ViewConfiguration.get(c).scaledTouchSlop

    @SuppressLint("ClickableViewAccessibility")
    override fun onTouch(v: View, e: MotionEvent): Boolean {
      val lp = headParams ?: return false
      val root = head ?: return false
      val s = state ?: return false
      val m = c.resources.displayMetrics
      when (e.actionMasked) {
        MotionEvent.ACTION_DOWN -> { downX = e.rawX; downY = e.rawY; dragging = false }
        MotionEvent.ACTION_MOVE -> {
          if (!dragging && hypot(e.rawX - downX, e.rawY - downY) > slop) { dragging = true; held = true; closeCard(); showTrash(c, Ink(s.night)) }
          if (dragging) {
            lp.gravity = Gravity.TOP or Gravity.START
            lp.x = (e.rawX - v.left - v.width / 2f).toInt()
            lp.y = (e.rawY - v.height / 2f).toInt()
            try { wm?.updateViewLayout(root, lp) } catch (x: Exception) { /* gone */ }
          }
        }
        MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> {
          if (!dragging) { if (e.actionMasked == MotionEvent.ACTION_UP) tap(c, s); return true }
          dragging = false
          held = false
          removeTrash()
          val tx = m.widthPixels / 2f
          val ty = m.heightPixels - dp(c, 56f) - dp(c, 72f)
          if (hypot(e.rawX - tx, e.rawY - ty) < dp(c, 72f)) {   // dropped on the cross: hidden until the next new trip
            hidden = true; removeHead(); listener?.onHidden(); return true
          }
          onLeft = e.rawX < tx
          y = lp.y.coerceIn(dp(c, 48f), m.heightPixels - dp(c, 200f))
          render()
        }
      }
      return true
    }
  }

  private fun tap(c: Context, s: BubbleState) {
    if (card != null) { closeCard(); return }
    if (s.card != null && s.step != "location") openCard(c, s) else openApp(c, s.orderId)
  }

  private fun openApp(c: Context, orderId: String?) {
    closeCard()
    val i = c.packageManager.getLaunchIntentForPackage(c.packageName) ?: return
    i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_REORDER_TO_FRONT or Intent.FLAG_ACTIVITY_SINGLE_TOP)
    orderId?.let { i.putExtra("goserve_order", it) }
    try { c.startActivity(i) } catch (e: Exception) { /* no app to open */ }
    listener?.onOpen(orderId)
  }

  private fun dial(c: Context, phone: String) {   // the dialer with the number filled in: nothing is dialled for the rider
    try { c.startActivity(Intent(Intent.ACTION_DIAL, Uri.parse("tel:$phone")).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) } catch (e: Exception) { /* no dialer */ }
  }

  private fun buzz() {   // DEC-30: one buzz with the ring, no sound
    val c = ctx ?: return
    try {
      val v: Vibrator? = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) c.getSystemService(VibratorManager::class.java)?.defaultVibrator
        else c.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
      if (v == null || !v.hasVibrator()) return
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) v.vibrate(VibrationEffect.createOneShot(300L, VibrationEffect.DEFAULT_AMPLITUDE))
      else v.vibrate(300L)
    } catch (e: Exception) { /* no vibration */ }
  }
}
