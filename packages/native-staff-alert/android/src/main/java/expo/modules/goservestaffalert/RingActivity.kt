// The ring's own screen: shows over the lock screen with only the alert's words, Open and Stop.
package expo.modules.goservestaffalert

import android.app.Activity
import android.app.KeyguardManager
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.view.Gravity
import android.view.WindowManager
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView

class RingActivity : Activity() {
  private val handler = Handler(Looper.getMainLooper())
  private var ringTag = ""

  // Closes this screen when the alert's card is gone (stopped, or answered on another phone).
  private val watch = object : Runnable {
    override fun run() {
      val nm = getSystemService(NotificationManager::class.java)
      if (nm.activeNotifications.none { it.id == StaffAlert.idOf(ringTag) }) finish() else handler.postDelayed(this, 1000)
    }
  }

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    if (Build.VERSION.SDK_INT >= 27) {
      setShowWhenLocked(true)
      setTurnScreenOn(true)
    } else {
      @Suppress("DEPRECATION")
      window.addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON)
    }
    window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
    render()
  }

  override fun onNewIntent(intent: Intent) {
    super.onNewIntent(intent)
    setIntent(intent)
    render()
  }

  override fun onResume() {
    super.onResume()
    handler.postDelayed(watch, 2000)
  }

  override fun onPause() {
    handler.removeCallbacks(watch)
    super.onPause()
  }

  private fun render() {
    ringTag = intent.getStringExtra("gs_tag") ?: ""
    val box = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      gravity = Gravity.CENTER
      setPadding(64, 64, 64, 64)
    }
    fun line(words: String?, size: Float) = box.addView(TextView(this).apply {
      text = words ?: ""
      textSize = size
      gravity = Gravity.CENTER
      setPadding(0, 0, 0, 48)
    })
    fun button(words: String, tap: () -> Unit) = box.addView(Button(this).apply {
      text = words
      textSize = 20f
      setOnClickListener { tap() }
    }, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 180))
    line(intent.getStringExtra("gs_title"), 30f)
    line(intent.getStringExtra("gs_body"), 20f)
    button("Open") { unlockThenOpen() }
    button("Stop") { StaffAlert.answered(this, ringTag); finish() }
    setContentView(box)
  }

  private fun unlockThenOpen() {
    val guard = getSystemService(KeyguardManager::class.java)
    if (Build.VERSION.SDK_INT >= 26 && guard.isKeyguardLocked) {
      guard.requestDismissKeyguard(this, object : KeyguardManager.KeyguardDismissCallback() {
        override fun onDismissSucceeded() = open()
      })
    } else {
      open()
    }
  }

  private fun open() {
    StaffAlert.answered(this, ringTag)
    val app = packageManager.getLaunchIntentForPackage(packageName)
    if (app != null) {
      val url = intent.getStringExtra("gs_url")
      if (!url.isNullOrEmpty()) app.setAction(Intent.ACTION_VIEW).setData(Uri.parse(url))
      app.putExtra("gs_tag", ringTag)
      app.flags = Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_NEW_TASK
      startActivity(app)
    }
    finish()
  }

  companion object {
    fun intent(context: Context, tag: String, url: String?, title: String?, body: String?): PendingIntent {
      val i = Intent(context, RingActivity::class.java)
        .putExtra("gs_tag", tag)
        .putExtra("gs_url", url)
        .putExtra("gs_title", title)
        .putExtra("gs_body", body)
        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      return PendingIntent.getActivity(context, StaffAlert.idOf(tag) + 1, i, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
    }
  }
}
