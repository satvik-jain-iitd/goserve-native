// The iPhone side of the kitchen's ring comes with the iPhone build (a time-sensitive alert, build guide section 3).
// Until then start answers false and nothing rings.
import ExpoModulesCore

public class GoServeLoudAlertModule: Module {
  public func definition() -> ModuleDefinition {
    Name("GoServeLoudAlert")
    Function("start") { (_ everyMs: Int) -> Bool in
      return false
    }
    Function("stop") { () -> Void in
    }
    Function("once") { () -> Bool in
      return false
    }
  }
}
