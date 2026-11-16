import React from "react";
import { View, StyleSheet, StatusBar } from "react-native";
import { Palette } from "@goserve/design-system";
import { KDSQueueScreen } from "./screens/KDSQueueScreen";

export const App: React.FC = () => {
  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={Palette.night.background} />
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
