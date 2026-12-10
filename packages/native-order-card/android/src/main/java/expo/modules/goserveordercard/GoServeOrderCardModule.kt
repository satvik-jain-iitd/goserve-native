// The live order card, drawn from the app (an order on screen) and from a push, with the app open or closed
// (OrderPushService, the port of web's push service).
package expo.modules.goserveordercard

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class GoServeOrderCardModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("GoServeOrderCard")

    Function("show") { card: Map<String, Any?> ->
      val context = appContext.reactContext ?: return@Function false
      val s = { k: String -> (card[k] as? String)?.takeIf { it.isNotEmpty() } }
      OrderCard.show(context, Card(s("orderId") ?: "", s("status") ?: "", s("minutes"), s("kitchen"), s("line"), s("pin"), s("riderPhone"), s("kitchenPhone"), s("supportPhone")))
    }

    Function("clear") { orderId: String ->
      val context = appContext.reactContext ?: return@Function null
      OrderCard.clear(context, orderId)
      null
    }
  }
}
