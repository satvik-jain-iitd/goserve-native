// P1-22 (audit N4): with the kitchen app closed, the server's kitchen push becomes the ringing card (KitchenAlert). A copy of
// native-order-card's OrderPushService: it extends Expo's own service, so a new token and every push the card does not
// take still go to expo-notifications.
package expo.modules.goserveloudalert

import com.google.firebase.messaging.RemoteMessage
import expo.modules.goservestaffalert.StaffAlert
import expo.modules.goservestaffalert.StaffAlertConfig
import expo.modules.notifications.service.ExpoFirebaseMessagingService

class KitchenPushService : ExpoFirebaseMessagingService() {
  private val alertConfig = StaffAlertConfig(
    iconRes = R.drawable.goserve_kitchen_sign,
    soundRes = R.raw.goserve_kitchen_ring,
  )

  override fun onMessageReceived(remoteMessage: RemoteMessage) {
    // New alert format (field "m", GoServe build/locked-design StaffAlert.read) takes priority; flat "kind" stays supported.
    val staff = StaffAlert.read(remoteMessage.data)
    if (staff != null) { StaffAlert.show(this, staff, alertConfig); return }
    if (!KitchenAlert.show(this, remoteMessage.data)) super.onMessageReceived(remoteMessage)
  }
}
