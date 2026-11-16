import React, { useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Palette, Radius, Spacing, Typography } from "@goserve/design-system";

export interface SlideToDeliverProps {
  onConfirm: () => void;
  label?: string;
}

export const SlideToDeliver: React.FC<SlideToDeliverProps> = ({
  onConfirm,
  label = "SLIDE TO CONFIRM DELIVERY ➔",
}) => {
  const [confirmed, setConfirmed] = useState(false);

  const handlePress = () => {
    setConfirmed(true);
    setTimeout(() => {
      onConfirm();
      setConfirmed(false);
    }, 400);
  };

  return (
    <TouchableOpacity
      activeOpacity={0.88}
      onPress={handlePress}
      style={[styles.track, confirmed && styles.trackConfirmed]}
    >
      <View style={styles.sliderThumb}>
        <Text style={styles.thumbIcon}>⚡</Text>
      </View>
      <Text style={styles.sliderText}>{confirmed ? "DELIVERED ✓" : label}</Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  track: {
    height: 54,
    backgroundColor: Palette.deepGreen,
    borderRadius: Radius.pill,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 6,
    shadowColor: Palette.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
    elevation: 4,
  },
  trackConfirmed: {
    backgroundColor: Palette.vegGreen,
  },
  sliderThumb: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: Palette.white,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: Palette.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
  },
  thumbIcon: {
    fontSize: 18,
  },
  sliderText: {
    ...Typography.bodyMedium,
    color: Palette.white,
    fontWeight: "900",
    fontSize: 13,
    letterSpacing: 1,
    flex: 1,
    textAlign: "center",
    marginRight: 24,
  },
});
