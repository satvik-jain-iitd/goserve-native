import React, { useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Palette, Radius, Spacing, Typography } from "@goserve/design-system";
import { GoIcon } from "@goserve/ui-components";

export interface SlideToDeliverProps {
  onConfirm: () => void;
  label?: string;
}

export const SlideToDeliver: React.FC<SlideToDeliverProps> = ({
  onConfirm,
  label = "CONFIRM DELIVERY",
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
        {confirmed ? (
          <GoIcon.Check size={20} color={Palette.forestGreen} strokeWidth={3} />
        ) : (
          <GoIcon.Lightning size={20} color={Palette.forestGreen} />
        )}
      </View>
      <Text style={styles.sliderText}>{confirmed ? "DELIVERED" : label}</Text>
      <GoIcon.ChevronRight size={18} color={Palette.white} />
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  track: {
    height: 52,
    backgroundColor: Palette.forestGreen,
    borderRadius: Radius.sm, // Owner rule: 6px square radius, no pills
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 8,
    shadowColor: Palette.black,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 3,
  },
  trackConfirmed: {
    backgroundColor: Palette.vegGreen,
  },
  sliderThumb: {
    width: 38,
    height: 38,
    borderRadius: Radius.xs, // Square thumb matching brand aesthetic
    backgroundColor: Palette.white,
    alignItems: "center",
    justifyContent: "center",
  },
  sliderText: {
    ...Typography.headline,
    color: Palette.white,
    fontSize: 14,
    fontWeight: "800",
    letterSpacing: 1,
    flex: 1,
    textAlign: "center",
  },
});
