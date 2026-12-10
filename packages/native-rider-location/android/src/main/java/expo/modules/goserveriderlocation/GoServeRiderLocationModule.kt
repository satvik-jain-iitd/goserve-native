// The app's side of the rider's place service: start it with the server, the token and the notification words; hand in each
// new token; stop it. What the service hears comes back as events, so the screen can show web's "Location band hai" line.
package expo.modules.goserveriderlocation

import androidx.core.os.bundleOf
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class GoServeRiderLocationModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("GoServeRiderLocation")

    Events("onSpot", "onOff", "onSend", "onNeedToken")

    OnCreate {
      RiderLocationService.listener = object : RiderLocationService.Listener {
        override fun onSpot(lat: Double, lng: Double, accuracy: Float?) {
          sendEvent("onSpot", bundleOf("lat" to lat, "lng" to lng, "accuracy" to accuracy?.toDouble()))
        }
        override fun onOff(denied: Boolean) { sendEvent("onOff", bundleOf("denied" to denied)) }
        override fun onSend(ok: Boolean, code: Int) { sendEvent("onSend", bundleOf("ok" to ok, "code" to code)) }
        override fun onNeedToken() { sendEvent("onNeedToken", bundleOf()) }
      }
    }

    OnDestroy { RiderLocationService.listener = null }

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
