import React from "react";
import { View, StyleSheet } from "react-native";
import { PlacedScreen } from "./PlacedScreen";

export interface ActiveTrackingScreenProps {
  onBackToHome: () => void;
  onOpenSupport?: () => void;
}

/**
 * Active Tracking Screen wrapper delegating 1:1 to canonical PlacedScreen docket.
 * Matches origin/main:app/src/screens/PlacedScreen.tsx (Ink v3 boards 05, 06, 07).
 */
export const ActiveTrackingScreen: React.FC<ActiveTrackingScreenProps> = ({
  onBackToHome,
}) => {
  return (
    <View style={styles.container} testID="active-tracking-screen">
      <PlacedScreen onBackToHome={onBackToHome} orderId="GS-4829" />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
