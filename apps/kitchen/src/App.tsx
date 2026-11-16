import React from "react";
import { View, StyleSheet } from "react-native";
import { StatusBar } from "expo-status-bar";
import { Palette } from "@goserve/design-system";
import { KDSQueueScreen } from "./screens/KDSQueueScreen";

export const App: React.FC = () => {
  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <KDSQueueScreen />
    </View>
  );
};

export default App;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Palette.night.background,
  },
});
