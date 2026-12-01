import React from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import Svg, { Path, Circle, Ellipse } from "react-native-svg";
import { Palette, Radius, Spacing } from "@goserve/design-system";

// Port of origin/main:app/src/screens/OfflineEmpty.tsx (Story 1785, board M6).
// No connection and no saved menu. The whole screen, no header, no tabs.
export default function OfflineEmpty({ onRetry }: { onRetry: () => void }) {
  const ink = Palette.ink;
  const dash = Palette.outline;
  return (
    <View style={styles.root} testID="offline-empty">
      <Svg width={240} height={180} viewBox="0 0 240 180" fill="none" stroke={ink} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Path d="M40 118h160" stroke={Palette.outlineVariant} />
        <Path d="M60 110c0-26 27-40 60-40s60 14 60 40z" fill={Palette.surfaceVariant} />
        <Path d="M60 110h120" />
        <Path d="M180 92l34-14" />
        <Circle cx={216} cy={77} r={4} fill={ink} />
        <Ellipse cx={120} cy={96} rx={30} ry={9} fill={Palette.statusCooking} />
        <Path d="M84 118v18M156 118v18" />
        <Path d="M78 136h12M150 136h12" />
        <Path d="M120 30c-8 0-14 6-14 14" stroke={dash} strokeDasharray="2 4" />
        <Path d="M120 16c-16 0-28 12-28 28" stroke={dash} strokeDasharray="2 4" />
        <Path d="M120 2c-24 0-42 18-42 42" stroke={dash} strokeDasharray="2 4" />
        <Path d="M128 28l18 18M146 28l-18 18" stroke={Palette.error} />
      </Svg>
      <View accessibilityRole="alert" style={styles.copy}>
        <Text style={styles.title}>Could not connect to the internet.</Text>
        <Text style={styles.line}>Check your network, then try again.</Text>
      </View>
      <Pressable accessibilityRole="button" onPress={onRetry} style={({ pressed }) => [styles.btn, pressed && { opacity: 0.7 }]}>
        <Text style={styles.btnText}>Try again</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: "center", justifyContent: "center", padding: Spacing.lg, gap: Spacing.lg, backgroundColor: Palette.background },
  copy: { alignItems: "center", gap: Spacing.sm },
  title: { fontSize: 18, fontWeight: "600", color: Palette.ink, textAlign: "center" },
  line: { fontSize: 14, color: Palette.textMuted, textAlign: "center" },
  btn: { minHeight: 48, paddingHorizontal: Spacing.lg, justifyContent: "center", borderRadius: Radius.s, borderWidth: 1, borderColor: Palette.outline },
  btnText: { fontSize: 16, fontWeight: "600", color: Palette.primary },
});
