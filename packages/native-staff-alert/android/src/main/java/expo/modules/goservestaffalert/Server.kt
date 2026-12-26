// Port of GoServe ops/android/customer/app/src/main/java/in/goserve/customer/Server.kt (build/locked-design).
// Calls one RPC rule of the server with the app closed (e.g. notice_heard_v1). Reads the public server URL and public
// anon key saved via configure() (from the app's .env at runtime); returns 0 when unconfigured or offline.
package expo.modules.goservestaffalert

import android.content.Context
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.Executors

object Server {
  private const val PREFS = "goserve_server"
  private const val KEY_URL = "supabase_url"
  private const val KEY_ANON = "supabase_anon"
  private const val TIMEOUT_MS = 8_000
  private val line = Executors.newSingleThreadExecutor()

  /** Saves the public server address and public anon key so background push handling can call notice_heard_v1. */
  @JvmStatic fun configure(context: Context, url: String, anon: String) {
    context.applicationContext.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
      .edit()
      .putString(KEY_URL, url.trimEnd('/'))
      .putString(KEY_ANON, anon)
      .apply()
  }

  /** Builds the exact notice_heard_v1 JSON body. */
  @JvmStatic fun heardBody(send: String?, receipt: String?): String =
    """{"p_send":${send?.toLongOrNull() ?: 0},"p_receipt":${q(receipt)}}"""

  /** Builds the exact notice_act_v1 JSON body. */
  @JvmStatic fun actBody(send: String?, receipt: String?, act: String?): String =
    """{"p_send":${send?.toLongOrNull() ?: 0},"p_receipt":${q(receipt)},"p_do":${q(act)}}"""

  /** Builds the exact device_beat_v1 JSON body. */
  @JvmStatic fun beatBody(device: Long, key: String?): String =
    """{"p_device":$device,"p_key":${q(key)}}"""

  /** Calls one rule of the server. `token` is optional; every alert receipt call carries its own receipt. Answers HTTP code, 0 when nothing came. */
  @JvmStatic fun call(context: Context, rule: String, json: String, token: String? = null, done: ((Int) -> Unit)? = null) {
    val prefs = context.applicationContext.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
    val base = prefs.getString(KEY_URL, "") ?: ""
    val anon = prefs.getString(KEY_ANON, "") ?: ""
    if (base.isEmpty() || anon.isEmpty()) { done?.invoke(0); return }
    line.execute {
      var code = 0
      try {
        val c = URL("$base/rest/v1/rpc/$rule").openConnection() as HttpURLConnection
        c.requestMethod = "POST"
        c.connectTimeout = TIMEOUT_MS
        c.readTimeout = TIMEOUT_MS
        c.doOutput = true
        c.setRequestProperty("apikey", anon)
        c.setRequestProperty("Authorization", "Bearer ${token ?: anon}")
        c.setRequestProperty("Content-Type", "application/json")
        c.outputStream.use { it.write(json.toByteArray(Charsets.UTF_8)) }
        code = c.responseCode
        c.disconnect()
      } catch (e: Exception) {
        /* no network: the server sends again */
      }
      done?.invoke(code)
    }
  }

  /** A JSON text value, safely. */
  @JvmStatic fun q(s: String?): String = if (s == null) "null" else JSONObject.quote(s)
}
