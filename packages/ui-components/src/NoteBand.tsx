import React from "react";
import { View, Text, StyleSheet, StyleProp, ViewStyle } from "react-native";
import { FontFamilies, Palette, Radius } from "@goserve/design-system";

export interface NoteBandProps {
  text: string;
  label?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/**
 * NoteBand: 1:1 Canonical Customer Special Instructions Banner
 * Source: origin/main:app/src/ui/index.tsx (NoteBand) & ui.css:1276
 * Used on Kitchen tickets (Board K5) to highlight customer instructions
 * in high-contrast error-fill banner with mono label and large bold text.
 */
export const NoteBand: React.FC<NoteBandProps> = ({
  text,
  label = "Customer says",
  style,
  testID = "note-band",
}) => {
  if (!text || !text.trim()) return null;

  return (
    <View style={[styles.band, style]} testID={testID} accessibilityRole="note">
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.text}>{text.trim()}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  band: {
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: Radius.xs, // 4px
    backgroundColor: Palette.errorFill, // CR-0026: the walnut fill, white words
    marginVertical: 6,
    width: "100%",
  },
  label: {
    fontFamily: FontFamilies.mono,
    fontSize: 12,
    fontWeight: "600",
    color: "#FFFFFF",
    letterSpacing: 0.4,
    marginBottom: 2,
    textTransform: "uppercase",
  },
  text: {
    fontFamily: FontFamilies.display,
    fontSize: 18,
    fontWeight: "700",
    color: "#FFFFFF",
    lineHeight: 22,
  },
});
