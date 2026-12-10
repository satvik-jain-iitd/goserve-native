import React from "react";
import { View, StyleSheet } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { InkBlurRoot, InkMotionProvider, InkParityLinks, InkParityScreens, InkStatusBar, InkThemeProvider, PARITY_STILL, appStore } from "@goserve/ui-components";
import { apiClient } from "@goserve/api-client";
import { Palette } from "@goserve/design-system";
import { KitchenGate } from "./screens/KitchenGate";
import { KITCHEN_PARITY } from "./parity";
import { KitchenScreen } from "./screens/KitchenScreen";

// The code switch is OFF by default, as on web. A phone can switch it on for itself with ?codes=1 (web build only).
// ponytail: the admin's settings row is not read in native yet, and the mock has no code to check against. Upgrade: read the switch and the code from Supabase.
const codesOn = typeof window !== "undefined" && !!window.location?.search && new URLSearchParams(window.location.search).get("codes") === "1";

export const App: React.FC = () => {
  // Live builds keep the sign-in in the app's saved values (the test server); picture builds draw the sample data.
  React.useState(() => apiClient.useStore(appStore()));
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
            {(gate) => <KitchenScreen gate={gate} pickupCodeOn={codesOn} />}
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

