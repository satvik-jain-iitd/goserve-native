// The iPhone side of the order card: a Live Activity comes with the iPhone build (expo-widgets, build guide section 3).
// Until then nothing is drawn and the calls answer false.
import ExpoModulesCore

public class GoServeOrderCardModule: Module {
  public func definition() -> ModuleDefinition {
    Name("GoServeOrderCard")
    Function("show") { (_ card: [String: Any]) -> Bool in
      return false
    }
    Function("clear") { (_ orderId: String) -> Void in
    }
  }
}
