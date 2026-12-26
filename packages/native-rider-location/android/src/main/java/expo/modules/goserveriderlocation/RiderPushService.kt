// R5 (group R): with the rider app closed, the server's trip push becomes the ringing card (TripAlert.fromPush). A copy of
// native-loud-alert's KitchenPushService: it extends Expo's own service, so a new token and every push the card does not
// take still go to expo-notifications.
package expo.modules.goserveriderlocation

import com.google.firebase.messaging.RemoteMessage
import expo.modules.goservestaffalert.StaffAlert
import expo.modules.goservestaffalert.StaffAlertConfig
import expo.modules.notifications.service.ExpoFirebaseMessagingService

class RiderPushService : ExpoFirebaseMessagingService() {
  private val alertConfig = StaffAlertConfig(
    iconRes = R.drawable.goserve_rider_sign,
    soundRes = R.raw.goserve_rider_ring,
  )

  override fun onMessageReceived(remoteMessage: RemoteMessage) {
    // New alert format (field "m", GoServe build/locked-design StaffAlert.read) takes priority; flat "kind" stays supported.
    val staff = StaffAlert.read(remoteMessage.data)
    if (staff != null) { StaffAlert.show(this, staff, alertConfig); return }
    if (!TripAlert.fromPush(this, remoteMessage.data)) super.onMessageReceived(remoteMessage)
  }
}
