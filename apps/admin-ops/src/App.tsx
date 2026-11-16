import React from "react";
import { View, StyleSheet } from "react-native";
import { StatusBar } from "expo-status-bar";
import { Palette } from "@goserve/design-system";
import { ControlTowerScreen } from "./screens/ControlTowerScreen";

export const App: React.FC = () => {
  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      <ControlTowerScreen />
    </View>
  );
};

export default App;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Palette.cream,
  },
});
