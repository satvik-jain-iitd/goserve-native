// Port of GoServe ops/android/customer/app/src/main/java/in/goserve/customer/StaffAlert.kt object Phone (build/locked-design).
// Keeps the phone's device id and key from the server and sends device_beat_v1 at most once every 10 minutes.
package expo.modules.goservestaffalert

import android.content.Context

object Phone {
  private const val PREFS = "goserve_phone"
  private const val BEAT_GAP_MS = 10 * 60_000L

  @JvmStatic fun keep(context: Context, id: String, key: String) {
    context.applicationContext.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
      .edit()
      .putString("id", id)
      .putString("key", key)
      .apply()
  }

  /** True when id is a valid number and at least 10 minutes passed since the last beat. */
  @JvmStatic fun shouldBeat(idStr: String?, lastBeatMs: Long, nowMs: Long): Boolean =
    idStr?.toLongOrNull() != null && nowMs - lastBeatMs >= BEAT_GAP_MS

  @JvmStatic fun beat(context: Context) {
    val p = context.applicationContext.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
    val id = p.getString("id", null)?.toLongOrNull() ?: return
    val now = System.currentTimeMillis()
    if (now - p.getLong("beat", 0) < BEAT_GAP_MS) return   // at most every ten minutes
    p.edit().putLong("beat", now).apply()
    Server.call(context, "device_beat_v1", Server.beatBody(id, p.getString("key", "")))
  }
}
