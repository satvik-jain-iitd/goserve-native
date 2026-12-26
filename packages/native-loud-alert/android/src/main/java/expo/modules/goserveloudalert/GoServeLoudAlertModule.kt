// The app's side of the kitchen's ring: start (ring now and every few seconds), stop, or ring once.
package expo.modules.goserveloudalert

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class GoServeLoudAlertModule : Module() {
  private var bell: Bell? = null

  private fun bell(): Bell? {
    val context = appContext.reactContext ?: return null
    return bell ?: Bell(context.applicationContext).also { bell = it }
  }

  override fun definition() = ModuleDefinition {
    Name("GoServeLoudAlert")

    Function("start") { everyMs: Int ->
      val b = bell() ?: return@Function false
      b.start(everyMs.toLong())
      true
    }

    Function("stop") {
      bell?.stop()
      null
    }

    Function("once") {
      val b = bell() ?: return@Function false
      b.once()
      true
    }

    Function("configureServer") { url: String, anon: String ->
      val context = appContext.reactContext ?: return@Function false
      Server.configure(context, url, anon)
      true
    }

    // P1-21: opening the app removes the kitchen's ringing cards; the screen's own ring goes on until Accept.
    OnActivityEntersForeground { appContext.reactContext?.let { KitchenAlert.clear(it) } }

    OnDestroy {
      bell?.release()
      bell = null
    }
  }
}
