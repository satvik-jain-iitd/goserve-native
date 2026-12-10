// The iPhone side of the Google sign-in module. Google's iPhone sign-in comes with the iPhone build (an Apple account is
// needed first); until then the answer is "noservices", so the app says Google does not work here and offers the other ways.
import ExpoModulesCore

public class GoServeGoogleModule: Module {
  public func definition() -> ModuleDefinition {
    Name("GoServeGoogle")
    AsyncFunction("signIn") { (_ webClientId: String) -> String in
      return "noservices"
    }
  }
}
