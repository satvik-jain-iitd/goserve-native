// The app's side of the rider's place service: start it with the server, the token and the notification words; hand in each
// new token; stop it. What the service hears comes back as events, so the screen can show web's "Location band hai" line.
package expo.modules.goserveriderlocation

import android.content.Intent
import android.net.Uri
import android.provider.Settings
import androidx.core.os.bundleOf
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class GoServeRiderLocationModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("GoServeRiderLocation")

    Events("onSpot", "onOff", "onSend", "onNeedToken", "onBubbleOpen", "onBubbleHidden")

    OnCreate {
      RiderLocationService.listener = object : RiderLocationService.Listener {
        override fun onSpot(lat: Double, lng: Double, accuracy: Float?) {
          sendEvent("onSpot", bundleOf("lat" to lat, "lng" to lng, "accuracy" to accuracy?.toDouble()))
        }
        override fun onOff(denied: Boolean) { sendEvent("onOff", bundleOf("denied" to denied)) }
        override fun onSend(ok: Boolean, code: Int) { sendEvent("onSend", bundleOf("ok" to ok, "code" to code)) }
        override fun onNeedToken() { sendEvent("onNeedToken", bundleOf()) }
      }
      appContext.reactContext?.let { Bubble.attach(it) }
      Bubble.listener = object : Bubble.Listener {
        override fun onOpen(orderId: String?) { sendEvent("onBubbleOpen", bundleOf("orderId" to orderId)) }
        override fun onHidden() { sendEvent("onBubbleHidden", bundleOf()) }
      }
    }

    // The bubble shows only while GoServe is not on the screen.
    OnActivityEntersForeground { Bubble.foreground(true); TripAlert.front(appContext.reactContext, true) }
    OnActivityEntersBackground { Bubble.foreground(false); TripAlert.front(appContext.reactContext, false) }

    OnDestroy {
      RiderLocationService.listener = null
      Bubble.listener = null
      Bubble.set(null)
    }

    /** The rider bubble's state from the rider app (apps/rider/src/lib/bubble.ts); null takes it away. */
    Function("setBubble") { m: Map<String, Any?>? ->
      appContext.reactContext?.let { Bubble.attach(it) }
      Bubble.set(BubbleState.of(m))
    }

    Function("bubbleAllowed") {
      appContext.reactContext?.let { Bubble.allowed(it) } ?: "never"
    }

    /** Android's list of apps that may show over others; from Android 11 the list, not GoServe's own page. */
    Function("openBubbleSetting") {
      val context = appContext.reactContext ?: return@Function null
      try {
        context.startActivity(Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:" + context.packageName)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
      } catch (e: Exception) { /* no such setting on this phone */ }
      null
    }

    Function("start") { o: Map<String, Any?> ->
      val context = appContext.reactContext ?: return@Function false
      val s = { k: String -> (o[k] as? String) ?: "" }
      RiderLocationService.start(context, s("url"), s("key"), s("token"), s("title"), s("text"))
    }

    Function("setToken") { t: String -> RiderLocationService.setToken(t) }

    Function("stop") {
      appContext.reactContext?.let { RiderLocationService.stop(it) }
      null
    }

    Function("running") { RiderLocationService.running }
  }
}
