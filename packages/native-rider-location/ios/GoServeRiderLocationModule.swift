// The iPhone side of the rider's place: Expo's background location mode comes with the iPhone build (build guide section 3).
// Until then start answers false and the rider screen's own watch sends the place, as web's page does.
import ExpoModulesCore

public class GoServeRiderLocationModule: Module {
  public func definition() -> ModuleDefinition {
    Name("GoServeRiderLocation")
    Events("onSpot", "onOff", "onSend", "onNeedToken")
    Function("start") { (_ o: [String: Any]) -> Bool in
      return false
    }
    Function("setToken") { (_ t: String) -> Void in
    }
    Function("stop") { () -> Void in
    }
    Function("running") { () -> Bool in
      return false
    }
  }
}
