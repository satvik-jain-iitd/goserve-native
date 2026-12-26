// Minimal null-safe iPhone scaffold matching GoServeLoudAlertModule.swift; real iPhone alerts are not built in this task.
import ExpoModulesCore

public class GoServeStaffAlertModule: Module {
  public func definition() -> ModuleDefinition {
    Name("GoServeStaffAlert")
    Function("configureServer") { (_ url: String, _ anon: String) -> Bool in
      return false
    }
    Function("keepPhone") { (_ id: String, _ key: String) -> Bool in
      return false
    }
    Function("beatPhone") { () -> Bool in
      return false
    }
    Function("setupState") { () -> String in
      return ""
    }
    Function("openSetupPart") { (_ part: String) -> Bool in
      return false
    }
  }
}
