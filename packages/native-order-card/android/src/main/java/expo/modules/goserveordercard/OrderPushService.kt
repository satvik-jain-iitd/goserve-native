// Port of web's GoServeFCMService.java (ops/android/customer, origin/main d7bd1305): with the app closed, the server's
// data-only push (supabase/functions/_shared/fcm.ts, fcmData) becomes the live order card. Android draws nothing for a
// data-only push by itself. This extends Expo's own service: a new token, and every push the card does not draw (a status
// this app does not know, no alert permission), still go to expo-notifications.
package expo.modules.goserveordercard

import com.google.firebase.messaging.RemoteMessage
import expo.modules.notifications.service.ExpoFirebaseMessagingService
import kotlin.math.ceil

class OrderPushService : ExpoFirebaseMessagingService() {
  override fun onMessageReceived(remoteMessage: RemoteMessage) {
    val card = cardOf(remoteMessage.data)
    if (OrderCard.isOld(this, card.orderId, card.status)) return
    if (!OrderCard.show(this, card)) super.onMessageReceived(remoteMessage)
  }

  companion object {
    /** The server's push data as the card. No Android types. The door PIN is the push's "pin" (web line 62, FND-0173); the
     *  server sends none today. No support phone comes in a push. */
    fun cardOf(data: Map<String, String>): Card {
      val s = { k: String -> data[k]?.takeIf { it.isNotEmpty() } }
      // Web: the minutes rounded up, and only when there are some.
      val minutes = s("eta_min")?.toDoubleOrNull()?.let { ceil(it).toInt() }?.takeIf { it > 0 }?.let { "$it min" }
      return Card(s("order_id") ?: "", s("status") ?: "", minutes, s("kitchen"), s("line") ?: s("body"), s("pin"), s("rider_phone"), s("kitchen_phone"), null, s("call"))
    }
  }
}
