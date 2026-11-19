import React from "react";
import { View, StyleSheet } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Palette } from "@goserve/design-system";
import { RiderGate } from "./screens/RiderGate";
import { RiderScreen } from "./screens/RiderScreen";

export const App: React.FC = () => {
  return (
    <SafeAreaProvider>
      <View style={styles.container}>
        <StatusBar style="light" />
        <RiderGate>
          {(gate) => <RiderScreen gate={gate} />}
        </RiderGate>
      </View>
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
