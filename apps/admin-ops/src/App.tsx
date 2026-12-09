import React from "react";
import { View, StyleSheet } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { InkBlurRoot } from "@goserve/ui-components";
import { StatusBar } from "expo-status-bar";
import { Palette } from "@goserve/design-system";
import { AdminGate } from "./screens/AdminGate";
import { AdminScreen } from "./screens/AdminScreen";

export const App: React.FC = () => {
  return (
    <SafeAreaProvider>
      <InkBlurRoot>
      <View style={styles.container}>
        <StatusBar style="dark" />
        <AdminGate>
          {(gate) => <AdminScreen gate={gate} />}
        </AdminGate>
      </View>
      </InkBlurRoot>
    </SafeAreaProvider>
  );
};

export default App;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Palette.cream,
  },
});
