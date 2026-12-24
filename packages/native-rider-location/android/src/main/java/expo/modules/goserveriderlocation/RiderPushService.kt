// R5 (group R): with the rider app closed, the server's trip push becomes the ringing card (TripAlert.fromPush). A copy of
// native-loud-alert's KitchenPushService: it extends Expo's own service, so a new token and every push the card does not
// take still go to expo-notifications.
package expo.modules.goserveriderlocation

import com.google.firebase.messaging.RemoteMessage
import expo.modules.notifications.service.ExpoFirebaseMessagingService

class RiderPushService : ExpoFirebaseMessagingService() {
  override fun onMessageReceived(remoteMessage: RemoteMessage) {
    if (!TripAlert.fromPush(this, remoteMessage.data)) super.onMessageReceived(remoteMessage)
  }
}
