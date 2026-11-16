import React from "react";
import { View, StyleSheet, StatusBar } from "react-native";
import { Palette } from "@goserve/design-system";
import { ControlTowerScreen } from "./screens/ControlTowerScreen";

export const App: React.FC = () => {
  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={Palette.cream} />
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
