// Expo module exposing Server.configure so kitchen and rider apps share one background alert configuration.
package expo.modules.goservestaffalert

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class GoServeStaffAlertModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("GoServeStaffAlert")

    Function("configureServer") { url: String, anon: String ->
      val context = appContext.reactContext ?: return@Function false
      Server.configure(context, url, anon)
      true
    }

    Function("keepPhone") { id: String, key: String ->
      val context = appContext.reactContext ?: return@Function false
      Phone.keep(context, id, key)
      true
    }

    Function("beatPhone") {
      val context = appContext.reactContext ?: return@Function false
      Phone.beat(context)
      true
    }

    Function("setupState") {
      val context = appContext.reactContext ?: return@Function ""
      StaffSetup.setupLine(context)
    }

    Function("openSetupPart") { part: String ->
      val context = appContext.reactContext ?: return@Function false
      StaffSetup.openPart(context, part, appContext.currentActivity)
    }
  }
}
