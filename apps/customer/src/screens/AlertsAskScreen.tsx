import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Image,
  StyleSheet,
  Animated,
  ActivityIndicator,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Palette, Radius, Spacing, FontFamilies } from "@goserve/design-system";
import { BellBadge } from "../components/BellBadge";
import { AlertSampleDrop } from "../components/AlertSampleDrop";
import { TornTop } from "@goserve/ui-components";

export interface AlertsAskScreenProps {
  busy?: boolean;
  onTurnOn: () => void;
  onNotNow: () => void;
}

// Flat full-width hairline divider replacing bumpy sawtooth
const FlatDivider: React.FC = () => {
  return <View style={styles.flatDivider} />;
};

/**
 * Story S1.2c (XS): AlertsAskScreen 1:1 Assembly & Parity
 * Modeled directly after canonical GoServe origin/main:app/src/screens/AlertsAsk.tsx:
 * 1. Brand header (lockup image, zigzag divider, kicker: "Hot meals from our kitchen for you in 20 mins")
 * 2. Torn-top paper slip card (.ui-slip) with perforation
 * 3. Title: "Get order alerts"
 * 4. Reason: "We tell you when your food leaves the kitchen and when it is at your door."
 * 5. BellBadge (96x96 soft lime circular badge with deep green bell)
 * 6. AlertSampleDrop (sample alert dropping in: "GOSERVE · now / Your thali is at the door")
 * 7. Later note: "You can turn this on later in You."
 * 8. Two action buttons:
 *    - Ghost: "I'll check the app myself" (onNotNow)
 *    - Primary pill: "Turn on alerts" (onTurnOn)
 */
export const AlertsAskScreen: React.FC<AlertsAskScreenProps> = ({
  busy = false,
  onTurnOn,
  onNotNow,
}) => {
  const insets = useSafeAreaInsets();
  const [buttonsVisible, setButtonsVisible] = useState(true);

  // Motion Animations
  const riseAnim = useRef(new Animated.Value(24)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const buttonFadeAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 350,
        useNativeDriver: true,
      }),
      Animated.spring(riseAnim, {
        toValue: 0,
        tension: 50,
        friction: 8,
        useNativeDriver: true,
      }),
      Animated.timing(buttonFadeAnim, {
        toValue: 1,
        duration: 350,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const handleAlertDropComplete = () => {
    setButtonsVisible(true);
    Animated.timing(buttonFadeAnim, {
      toValue: 1,
      duration: 250,
      useNativeDriver: true,
    }).start();
  };

  return (
    <View style={styles.screenContainer}>
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={[
          styles.scrollContainer,
          {
            paddingTop: Math.max(insets.top, 20) + 12,
            paddingBottom: 170, // Clearance for bottom docked thumb-zone CTA bar
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Brand Header */}
        <View style={styles.header}>
          <Image
            source={{
              uri: "https://raw.githubusercontent.com/satvik-jain-iitd/GoServe/dev/app/public/brand/lockup-day.png",
            }}
            style={styles.logoImage as any}
            resizeMode="contain"
          />
          <FlatDivider />
          <Text style={styles.kicker}>
            Hot meals from our kitchen for you in 20 mins
          </Text>
        </View>

        {/* Torn-top paper slip card */}
        <Animated.View
          style={[
            styles.slipCard,
            {
              opacity: fadeAnim,
              transform: [{ translateY: riseAnim }],
            },
          ]}
        >
          {/* Signature Torn Top Perforated Sawtooth (origin/main:app/src/ui/index.tsx) */}
          <TornTop style={styles.tornTop} fillColor="#FDFCFA" strokeColor="#D2D6CC" />

          <View style={styles.slipBody}>
            {/* Title & Reason */}
            <Text style={styles.slipTitle}>Get order alerts</Text>
            <Text style={styles.slipWhy}>
              We tell you when your food leaves the kitchen and when it is at your door.
            </Text>

            {/* Circular 96px Bell Hero Badge */}
            <View style={styles.badgeSection}>
              <BellBadge size={96} />
            </View>

            {/* Drop-in sample alert card */}
            <AlertSampleDrop
              delayMs={500}
              onDropComplete={handleAlertDropComplete}
            />

            {/* Later notice */}
            <Text style={styles.slipLater}>
              You can turn this on later in You.
            </Text>
          </View>
        </Animated.View>
      </ScrollView>

      {/* Bottom Docked CTA Bar: Primary CTA at bottom (closest to thumb), Alternative on top */}
      <Animated.View
        style={[
          styles.bottomCtaContainer,
          {
            paddingBottom: Math.max(insets.bottom, 16) + 4,
            opacity: buttonsVisible ? buttonFadeAnim : 0,
          },
        ]}
        pointerEvents={buttonsVisible ? "auto" : "none"}
      >
        {/* Alternative Option ON TOP: Ghost Button (Square 6px) */}
        <TouchableOpacity
          style={styles.ghostButton}
          onPress={onNotNow}
          disabled={busy}
          activeOpacity={0.75}
          testID="alerts-not-now-button"
          accessibilityRole="button"
          accessibilityLabel="I'll check the app myself"
        >
          <Text style={styles.ghostButtonText}>
            I'll check the app myself
          </Text>
        </TouchableOpacity>

        {/* Primary Action AT BOTTOM: Turn on alerts (Thumb Zone, Square 6px) */}
        <TouchableOpacity
          style={[styles.primaryButton, busy && styles.disabledButton]}
          onPress={onTurnOn}
          disabled={busy}
          activeOpacity={0.88}
          testID="alerts-turn-on-button"
          accessibilityRole="button"
          accessibilityLabel="Turn on alerts"
        >
          {busy ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Text style={styles.primaryButtonText}>Turn on alerts</Text>
          )}
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  screenContainer: {
    flex: 1,
    backgroundColor: Palette.cream,
  },
  scrollContainer: {
    paddingHorizontal: Spacing.md,
    alignItems: "center",
  },
  header: {
    alignItems: "center",
    width: "100%",
    marginBottom: Spacing.sm,
  },
  logoImage: {
    width: 260,
    height: 42,
  },
  flatDivider: {
    width: "100%",
    maxWidth: 320,
    height: 1,
    backgroundColor: "rgba(38, 53, 40, 0.15)",
    marginVertical: 10,
  },
  kicker: {
    fontFamily: FontFamilies.mono,
    fontSize: 11,
    color: Palette.textMuted,
    letterSpacing: 0.4,
    textAlign: "center",
  },
  slipCard: {
    position: "relative",
    width: "100%",
    maxWidth: 390,
    alignSelf: "center",
    marginHorizontal: "auto",
    backgroundColor: "#FDFCFA",
    borderWidth: 1.5,
    borderTopWidth: 0,
    borderColor: "#D2D6CC",
    borderBottomLeftRadius: Radius.sm,
    borderBottomRightRadius: Radius.sm,
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,
    shadowColor: "#263528",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14,
    shadowRadius: 12,
    elevation: 6,
    marginTop: 18,
    marginBottom: Spacing.sm,
  },
  tornTop: {
    position: "absolute",
    top: -9.5,
    left: -1.5,
    right: -1.5,
    height: 10,
    ...(Platform.OS === "web" ? ({ width: "calc(100% + 3px)" } as any) : { width: undefined }),
  },
  slipBody: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.lg + 4,
    alignItems: "center",
  },
  slipTitle: {
    fontFamily: FontFamilies.display,
    fontSize: 22,
    fontWeight: "700",
    color: Palette.ink,
    letterSpacing: -0.4,
    marginBottom: 6,
    textAlign: "center",
  },
  slipWhy: {
    fontFamily: FontFamilies.body,
    fontSize: 14,
    lineHeight: 19,
    color: Palette.textMuted,
    textAlign: "center",
    marginBottom: Spacing.md,
    paddingHorizontal: 8,
  },
  badgeSection: {
    marginVertical: Spacing.xs,
    alignItems: "center",
    justifyContent: "center",
  },
  slipLater: {
    fontFamily: FontFamilies.body,
    fontSize: 13,
    lineHeight: 18,
    color: Palette.textMuted,
    textAlign: "center",
    marginTop: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  bottomCtaContainer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    maxWidth: 440,
    marginHorizontal: "auto",
    backgroundColor: Palette.cream,
    paddingHorizontal: Spacing.md,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "rgba(38, 53, 40, 0.08)",
    shadowColor: Palette.ink,
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 8,
    gap: 8,
  },
  primaryButton: {
    width: "100%",
    backgroundColor: Palette.forestGreen,
    height: 50,
    borderRadius: Radius.sm, // Strict 6px square corners
    justifyContent: "center",
    alignItems: "center",
    shadowColor: Palette.forestGreen,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.22,
    shadowRadius: 6,
    elevation: 4,
    ...(Platform.OS === "web" ? ({ outlineStyle: "none", outlineWidth: 0 } as any) : {}),
  },
  disabledButton: {
    opacity: 0.6,
  },
  primaryButtonText: {
    fontFamily: FontFamilies.display,
    fontSize: 15.5,
    fontWeight: "700",
    color: "#FFFFFF",
    letterSpacing: 0.2,
  },
  ghostButton: {
    width: "100%",
    height: 48,
    backgroundColor: "#FFFFFF",
    borderRadius: Radius.sm, // Strict 6px square corners
    borderWidth: 1.5,
    borderColor: "rgba(38, 53, 40, 0.22)",
    justifyContent: "center",
    alignItems: "center",
    ...(Platform.OS === "web" ? ({ outlineStyle: "none", outlineWidth: 0 } as any) : {}),
  },
  ghostButtonText: {
    fontFamily: FontFamilies.body,
    fontSize: 14.5,
    fontWeight: "600",
    color: Palette.ink,
  },
});
