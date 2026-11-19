import React from "react";
import {
  View,
  Text,
  Image,
  StyleSheet,
  ScrollView,
  Platform,
  StyleProp,
  ViewStyle,
} from "react-native";
import { Palette, Radius, Spacing, FontFamilies } from "@goserve/design-system";
import { TornTop } from "./TornTop";

export interface StaffLandingProps {
  kicker: string;
  app: string;
  right: string;
  label?: string;
  error?: string | null;
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/**
 * StaffLanding: 1:1 Canonical Staff Access Landing Frame
 * Source: origin/main:app/src/ui/index.tsx (StaffLanding)
 * Used across KitchenGate (K1/K2), RiderGate (R1/R2), and AdminGate (A1/A2).
 * - Standardized Brand Lockup logo (width: 260, height: 42)
 * - Flat hairline divider & mono kicker
 * - Signature 25-tooth TornTop paper slip docket
 * - Slip head with mono app title & status tag
 */
export const StaffLanding: React.FC<StaffLandingProps> = ({
  kicker,
  app,
  right,
  label,
  error,
  children,
  style,
  testID = "staff-landing",
}) => {
  return (
    <View style={[styles.screenContainer, style]} testID={testID}>
      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
      >
        {/* Brand Landing Header */}
        <View style={styles.header}>
          <Image
            source={{
              uri: "https://raw.githubusercontent.com/satvik-jain-iitd/GoServe/dev/app/public/brand/lockup-day.png",
            }}
            style={styles.logo}
            resizeMode="contain"
          />
          <View style={styles.flatDivider} />
          <Text style={styles.kicker}>{kicker}</Text>
        </View>

        {/* 25-Tooth Torn-Top Paper Slip Docket */}
        <View style={styles.slipCard} accessibilityRole="region" accessibilityLabel={label || app}>
          <TornTop style={styles.tornTop} fillColor="#FDFCFA" strokeColor="#D2D6CC" />

          <View style={styles.slipBody}>
            {/* Slip Header with Mono Meta */}
            <View style={styles.slipHead}>
              <Text style={styles.headApp}>{app}</Text>
              <Text style={styles.headRight}>{right}</Text>
            </View>

            {/* Inner Content */}
            {children}

            {/* Error Banner */}
            {error ? (
              <View style={styles.errorBox} accessibilityRole="alert">
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}
          </View>
        </View>
      </ScrollView>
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
    paddingTop: 32,
    paddingBottom: 48,
    alignItems: "center",
  },
  header: {
    alignItems: "center",
    width: "100%",
    marginBottom: Spacing.sm,
  },
  logo: {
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
    paddingBottom: Spacing.lg,
  },
  slipHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    width: "100%",
    borderBottomWidth: 1,
    borderBottomColor: "#E2E6DC",
    paddingBottom: 8,
    marginBottom: 12,
  },
  headApp: {
    fontFamily: FontFamilies.mono,
    fontSize: 11,
    fontWeight: "700",
    color: Palette.forestGreen,
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },
  headRight: {
    fontFamily: FontFamilies.mono,
    fontSize: 11,
    color: Palette.textMuted,
    letterSpacing: 0.4,
  },
  errorBox: {
    backgroundColor: "#FDF2F2",
    borderWidth: 1,
    borderColor: "#F87171",
    borderRadius: Radius.sm,
    padding: 10,
    marginTop: 12,
  },
  errorText: {
    fontFamily: FontFamilies.body,
    fontSize: 13,
    color: "#B91C1C",
    textAlign: "center",
  },
});
