import React from "react";
import { AppState, View, StyleSheet } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { InkBlurRoot, InkMotionProvider, InkParityLinks, InkParityScreens, InkStatusBar, InkThemeProvider, PARITY_STILL, appStore } from "@goserve/ui-components";
import { apiClient, liveCodes } from "@goserve/api-client";
import { Palette } from "@goserve/design-system";
import { KitchenGate } from "./screens/KitchenGate";
import { KITCHEN_PARITY } from "./parity";
import { KitchenScreen } from "./screens/KitchenScreen";

// The code switch is OFF by default, as on web. A phone can switch it on for itself with ?codes=1 (web build only).
// Live builds read the switch from the server (below).
const codesOn = typeof window !== "undefined" && !!window.location?.search && new URLSearchParams(window.location.search).get("codes") === "1";

export const App: React.FC = () => {
  // Live builds keep the sign-in in the app's saved values (the test server); picture builds draw the sample data.
  React.useState(() => apiClient.useStore(appStore()));
  // Live builds read the admin's code switch (web useCodeSwitch: at start and when the app comes back to the front); any failed read is off.
  const [codeOn, setCodeOn] = React.useState(codesOn);
  React.useEffect(() => {
    if (!apiClient.live) return;
    const read = () => void liveCodes.codeSwitch("pickup_code_on").then(setCodeOn);
    read();
    const sub = AppState.addEventListener("change", (st) => { if (st === "active") read(); });
    return () => sub.remove();
  }, []);
  return (
    <SafeAreaProvider>
      <InkBlurRoot>
      {/* Day and Night by web's rule, as the customer app; a parity build (the Android picture rig) can pin a theme and open
          a state with a link (src/parity.tsx). A shipped build ignores those links. */}
      <InkThemeProvider store={appStore()}>
        <InkParityLinks />
        <InkMotionProvider still={PARITY_STILL}>
      <View style={styles.container}>
        <InkStatusBar />
        <InkParityScreens screens={KITCHEN_PARITY}>
          <KitchenGate>
            {(gate) => <KitchenScreen gate={gate} pickupCodeOn={codeOn} onCheckCode={apiClient.live ? (o, code) => liveCodes.kitchenHandover(o.id, code) : undefined} />}
          </KitchenGate>
        </InkParityScreens>
      </View>
        </InkMotionProvider>
      </InkThemeProvider>
      </InkBlurRoot>
    </SafeAreaProvider>
  );
};

export default App;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Palette.night.background,
  },
});

