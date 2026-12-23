// The rules of the rider's place, as web's RiderGate and lib/rider.ts have them at 62d2cf4 (story A5, 1497, 1686, H14):
// at most one place every 10 s, the last place again when the phone gives no new one, sent with web's own rider_ping.
// Plus the one thing web never needs: the sign-in token's end, since this runs while the app's JavaScript may be asleep.
package expo.modules.goserveriderlocation

import android.util.Base64
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL

object RiderPing {
  const val EVERY_MS = 10_000L          // web LOCATION_EVERY_MS
  const val ASK_EARLY_S = 300L          // ask the app for a new token five minutes before this one ends
  const val ASK_GAP_MS = 60_000L        // and not more than once a minute
  private const val TIMEOUT_MS = 8_000

  /** Web shouldSendLocation: the first place at once, then one each 10 s. */
  fun shouldSend(lastSentMs: Long?, nowMs: Long, everyMs: Long = EVERY_MS): Boolean = lastSentMs == null || nowMs - lastSentMs >= everyMs

  /** The body of rider_ping (web sendLocation: p_lat, p_lng). A Kotlin Double always prints with a dot. */
  fun body(lat: Double, lng: Double): String = "{\"p_lat\":$lat,\"p_lng\":$lng}"

  /** The token's end in seconds since 1970 (its "exp"), or null when it cannot be read. */
  fun expiresAt(token: String): Long? = try {
    val part = token.split('.').getOrNull(1)
    if (part == null) null else JSONObject(String(Base64.decode(part, Base64.URL_SAFE or Base64.NO_PADDING or Base64.NO_WRAP), Charsets.UTF_8)).optLong("exp", 0L).takeIf { it > 0L }
  } catch (e: Exception) { null }

  /** True when the token ends within five minutes: time to ask the app for a new one. */
  fun endsSoon(expSec: Long?, nowMs: Long): Boolean = expSec != null && nowMs / 1000 >= expSec - ASK_EARLY_S

  /** True when the token has ended (10 s early, for the clock of the phone and the trip to the server). */
  fun ended(expSec: Long?, nowMs: Long): Boolean = expSec != null && nowMs / 1000 >= expSec - 10

  /** POST /rest/v1/rpc/rider_ping as the signed-in rider. The answer's code, or -1 with no network. */
  fun post(url: String, key: String, token: String, lat: Double, lng: Double): Int {
    var c: HttpURLConnection? = null
    return try {
      c = URL(url.trimEnd('/') + "/rest/v1/rpc/rider_ping").openConnection() as HttpURLConnection
      c.requestMethod = "POST"
      c.connectTimeout = TIMEOUT_MS
      c.readTimeout = TIMEOUT_MS
      c.doOutput = true
      c.setRequestProperty("apikey", key)
      c.setRequestProperty("Authorization", "Bearer $token")
      c.setRequestProperty("Content-Type", "application/json")
      c.outputStream.use { it.write(body(lat, lng).toByteArray(Charsets.UTF_8)) }
      val code = c.responseCode
      (if (code < 400) c.inputStream else c.errorStream)?.use { it.readBytes() }
      code
    } catch (e: Exception) {
      -1
    } finally {
      c?.disconnect()
    }
  }

  private val UUID = Regex("^[0-9a-fA-F-]{36}$")

  /** P1-24: the rider's id (the token's "sub"), or null when it is not 36 letters of hex and dashes. */
  fun riderId(token: String): String? = try {
    val part = token.split('.').getOrNull(1)
    if (part == null) null else JSONObject(String(Base64.decode(part, Base64.URL_SAFE or Base64.NO_PADDING or Base64.NO_WRAP), Charsets.UTF_8)).optString("sub").takeIf { UUID.matches(it) }
  } catch (e: Exception) { null }

  /** P1-24: his own orders that are Ready or On the way, ids only (web live.ts fetchOrders, made small). */
  fun tripsPath(riderId: String): String = "/rest/v1/orders?select=id&rider_id=eq.$riderId&status=in.%28ready%2Cout_for_delivery%29"

  /** P1-24: GET the rider's open trips. The ids (maybe none), or null for no answer, which never means "no trip". */
  fun trips(url: String, key: String, token: String): List<String>? {
    val id = riderId(token) ?: return null
    var c: HttpURLConnection? = null
    return try {
      c = URL(url.trimEnd('/') + tripsPath(id)).openConnection() as HttpURLConnection
      c.requestMethod = "GET"
      c.connectTimeout = TIMEOUT_MS
      c.readTimeout = TIMEOUT_MS
      c.setRequestProperty("apikey", key)
      c.setRequestProperty("Authorization", "Bearer $token")
      if (c.responseCode != 200) {
        c.errorStream?.use { it.readBytes() }
        null
      } else {
        val rows = JSONArray(c.inputStream.use { String(it.readBytes(), Charsets.UTF_8) })
        (0 until rows.length()).mapNotNull { rows.optJSONObject(it)?.optString("id")?.takeIf { s -> s.isNotEmpty() } }
      }
    } catch (e: Exception) {
      null
    } finally {
      c?.disconnect()
    }
  }
}
