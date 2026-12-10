// iPhone offers the SMS code above the keyboard by itself (the field's oneTimeCode setting), so nothing is read here.
import ExpoModulesCore

public class GoServeSmsCodeModule: Module {
  public func definition() -> ModuleDefinition {
    Name("GoServeSmsCode")
    AsyncFunction("listen") { () -> String? in
      return nil
    }
    Function("stop") { () -> Void in
    }
  }
}
