// Port of GoServe ops/android/customer/app/src/main/java/in/goserve/customer/LauncherActivity.kt
// "setup" / "setup:<part>" (build/locked-design, CR-0186). Omits "hear=1" (kitchen speech input is out of scope).
package expo.modules.goservestaffalert

import android.Manifest
import android.app.Activity
import android.app.NotificationManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.PowerManager
import android.provider.Settings
import androidx.core.content.ContextCompat

object StaffSetup {
  private const val PREFS = "goserve_setup"
  val PARTS = listOf("place", "alerts", "lock", "battery", "start", "silent")
  private val AUTOSTART = listOf("xiaomi", "redmi", "poco", "realme", "vivo", "oppo", "oneplus")

  @JvmStatic fun part(context: Context, name: String): Boolean? {
    val notices = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
    return when (name) {
      "alerts" -> if (Build.VERSION.SDK_INT >= 24) notices.areNotificationsEnabled() else true
      "lock" -> if (Build.VERSION.SDK_INT >= 34) notices.canUseFullScreenIntent() else true
      "battery" -> if (Build.VERSION.SDK_INT >= 23) (context.getSystemService(Context.POWER_SERVICE) as PowerManager).isIgnoringBatteryOptimizations(context.packageName) else true
      "silent" -> if (Build.VERSION.SDK_INT >= 23) notices.isNotificationPolicyAccessGranted else true
      "start" -> if (AUTOSTART.any { Build.MANUFACTURER.equals(it, ignoreCase = true) }) context.applicationContext.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getBoolean("start", false) else null
      "place" -> ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED
      else -> null
    }
  }

  /** Same shape as GoServe setupLine(): "place=1,alerts=0,..."; parts this phone does not have are left out. */
  @JvmStatic fun setupLine(context: Context): String =
    PARTS.mapNotNull { p -> part(context, p)?.let { "$p=${if (it) 1 else 0}" } }.joinToString(",")

  /** Opens the system settings page for one part, falling back to app details on RuntimeException. */
  @JvmStatic fun openPart(context: Context, name: String, activity: Activity? = null): Boolean {
    val pkg = Uri.fromParts("package", context.packageName, null)
    val details = Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, pkg)
    val target: Intent = when (name) {
      "place" -> details
      "alerts" -> if (Build.VERSION.SDK_INT >= 26) Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, context.packageName) else details
      "lock" -> if (Build.VERSION.SDK_INT >= 34) Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, pkg) else details
      "battery" -> if (Build.VERSION.SDK_INT >= 23) Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, pkg) else details
      "silent" -> if (Build.VERSION.SDK_INT >= 23) Intent(Settings.ACTION_NOTIFICATION_POLICY_ACCESS_SETTINGS) else details
      "start" -> {
        context.applicationContext.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putBoolean("start", true).apply()
        details
      }
      else -> return false
    }
    val host: Context = activity ?: context
    if (activity == null) {
      target.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      details.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    }
    return try {
      host.startActivity(target)
      true
    } catch (e: RuntimeException) {
      try {
        host.startActivity(details)
        true
      } catch (e2: RuntimeException) {
        false
      }
    }
  }
}
