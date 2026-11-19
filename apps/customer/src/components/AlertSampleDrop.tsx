import React, { useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Platform,
  StyleProp,
  ViewStyle,
} from "react-native";
import { Palette, FontFamilies } from "@goserve/design-system";

export interface AlertSampleDropProps {
  style?: StyleProp<ViewStyle>;
  delayMs?: number;
  onDropComplete?: () => void;
}

/**
 * Story S1.2b (XS): AlertSampleDrop Component
 * Reference: origin/main:app/src/screens/AlertsAsk.tsx:24 & .ui-alert-sample in ui.css:1014-1018
 * - Drops in once like a phone alert card under the bell
 * - Left icon chip: 28x28 deep green background with centered white bell icon (16x16)
 * - Right text stack:
 *     - Top line: "GOSERVE · now" (mono, 10px, letterSpacing: 0.4, muted charcoal)
 *     - Bottom line: "Your thali is at the door" (14px, font weight 600, forest ink)
 * - Motion: translateY: -20 -> 0, opacity: 0 -> 1 with cubic-bezier-like spring
 */
export const AlertSampleDrop: React.FC<AlertSampleDropProps> = ({
  style,
  delayMs = 600,
  onDropComplete,
}) => {
  const translateY = useRef(new Animated.Value(-16)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const timer = setTimeout(() => {
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
        Animated.spring(translateY, {
          toValue: 0,
          tension: 60,
          friction: 8,
          useNativeDriver: true,
        }),
      ]).start(() => {
        onDropComplete?.();
      });
    }, delayMs);

    return () => clearTimeout(timer);
  }, [delayMs, onDropComplete]);

  return (
    <Animated.View
      style={[
        styles.container,
        {
          opacity,
          transform: [{ translateY }],
        },
        style,
      ]}
      testID="alert-sample-drop"
    >
      {/* Left green icon chip with white bell */}
      <View style={styles.iconChip}>
        {Platform.OS === "web" ? (
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
            <path d="M10.3 21a1.9 1.9 0 0 0 3.4 0" />
          </svg>
        ) : (
          <View style={styles.bellIconFallback}>
            <View style={styles.bellDome} />
            <View style={styles.bellRim} />
          </View>
        )}
      </View>

      {/* Right text stack */}
      <View style={styles.textContainer}>
        <Text style={styles.kickerText}>GOSERVE · now</Text>
        <Text style={styles.messageText}>Your thali is at the door</Text>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E0E5DB",
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    shadowColor: "#263528",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 3,
    alignSelf: "center",
    marginVertical: 10,
  },
  iconChip: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: Palette.forestGreen,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  textContainer: {
    flexDirection: "column",
    justifyContent: "center",
  },
  kickerText: {
    fontFamily: FontFamilies.mono,
    fontSize: 10,
    letterSpacing: 0.4,
    color: Palette.textMuted,
    lineHeight: 13,
  },
  messageText: {
    fontFamily: FontFamilies.bodyBold,
    fontSize: 14,
    fontWeight: "600",
    color: Palette.ink,
    lineHeight: 18,
  },
  bellIconFallback: {
    alignItems: "center",
    justifyContent: "center",
  },
  bellDome: {
    width: 10,
    height: 9,
    borderWidth: 1.5,
    borderColor: "#FFFFFF",
    borderTopLeftRadius: 5,
    borderTopRightRadius: 5,
  },
  bellRim: {
    width: 13,
    height: 1.5,
    backgroundColor: "#FFFFFF",
    borderRadius: 1,
    marginTop: -0.5,
  },
});
