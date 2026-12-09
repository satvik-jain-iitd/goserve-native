import React from "react";
import { View, StyleSheet } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { InkBlurRoot } from "@goserve/ui-components";
import { StatusBar } from "expo-status-bar";
import { Palette } from "@goserve/design-system";
import { KitchenGate } from "./screens/KitchenGate";
import { KitchenScreen } from "./screens/KitchenScreen";

// The code switch is OFF by default, as on web. A phone can switch it on for itself with ?codes=1 (web build only).
// ponytail: the admin's settings row is not read in native yet, and the mock has no code to check against. Upgrade: read the switch and the code from Supabase.
const codesOn = typeof window !== "undefined" && !!window.location?.search && new URLSearchParams(window.location.search).get("codes") === "1";

export const App: React.FC = () => {
  return (
    <SafeAreaProvider>
      <InkBlurRoot>
      <View style={styles.container}>
        <StatusBar style="light" />
        <KitchenGate>
          {(gate) => <KitchenScreen gate={gate} pickupCodeOn={codesOn} />}
        </KitchenGate>
      </View>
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

