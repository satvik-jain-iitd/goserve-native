// The first question of the customer app: port of web origin/main:app/src/screens/AreaScreen.tsx (ac13c7ab). Where does the food go?
// Ask: "Use my current location" opens the pin map at the phone; the phone not giving its place says why in a true line, then asking
// again is the outline button and search is the filled one. When the kitchen of a place could not be read, the same box says so and
// the filled button is "Try again". Finding: the first Save address; the rider rides out, then onLeft.
// Native keeps its own place for the two buttons: a bar at the bottom of the screen, the main one last (owner rule 8); web has them inside the slip.
import React, { useState, useRef, useEffect } from "react";
import { View, Text, TouchableOpacity, ScrollView, Image, StyleSheet, Animated, Platform, StyleProp, ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Palette, Radius, Spacing, FontFamilies } from "@goserve/design-system";
import { GoIcon, TornTop } from "@goserve/ui-components";
import { apiClient } from "@goserve/api-client";
import { RiderProgressAnimation } from "./RiderProgressAnimation";
import { PinBadge } from "../components/PinBadge";
import { currentPlace, locLine, locWhy, type LocWhy, type Place } from "../lib/addresses";

export interface AreaScreenProps {
  error?: string | null;      // the kitchen of the place could not be read
  busy?: boolean;             // that read is running again
  onRetry?: () => void;
  onMap: (at: Place) => void; // the pin map at the phone
  onSearch: () => void;
  finding?: { onLeft: () => void };   // the first Save address: the kitchen is being found; the rider rides out, then onLeft
  locate?: () => Promise<Place>;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export type AreaBtn = { label: string; act: "search" | "locate" | "retry"; disabled: boolean };
/** The line and the two buttons of the ask, for each state. `top` is the outline button, `main` the filled one, last. */
export const areaAsk = (o: { error?: string | null; why: LocWhy | null; locating: boolean; busy?: boolean }): { line: string | null; alert: boolean; top: AreaBtn; main: AreaBtn } => {
  const search: AreaBtn = { label: "Search for my address", act: "search", disabled: false };
  if (o.error) return { line: o.error, alert: true, top: search, main: { label: "Try again", act: "retry", disabled: !!o.busy } };
  if (o.why) return { line: locLine(o.why, "search for your address"), alert: false, top: { label: o.locating ? "Finding you…" : "Try location again", act: "locate", disabled: o.locating }, main: search };
  return { line: null, alert: false, top: search, main: { label: o.locating ? "Finding you…" : "Use my current location", act: "locate", disabled: o.locating } };
};

export const AreaScreen: React.FC<AreaScreenProps> = ({ error = null, busy = false, onRetry, onMap, onSearch, finding, locate = currentPlace, style, testID = "location-map-screen" }) => {
  const insets = useSafeAreaInsets();
  const [locating, setLocating] = useState(false);
  const [why, setWhy] = useState<LocWhy | null>(null);   // why the phone did not give its place
  const ask = areaAsk({ error, why, locating, busy });

  const riseAnim = useRef(new Animated.Value(24)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const buttonFadeAnim = useRef(new Animated.Value(0)).current;   // the two buttons show when the rider has stopped; their space is kept
  const showButtons = () => Animated.timing(buttonFadeAnim, { toValue: 1, duration: 250, useNativeDriver: true }).start();
  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 350, useNativeDriver: true }),
      Animated.spring(riseAnim, { toValue: 0, tension: 50, friction: 8, useNativeDriver: true }),
    ]).start();
    apiClient.getMenu().catch(() => {});   // the menu is read early so it is there when the rider has left
    const safety = setTimeout(showButtons, 1400);   // the buttons show even when the ride was cut short
    return () => clearTimeout(safety);
  }, []);

  async function useLocation() {
    setLocating(true);
    try {
      onMap(await locate());   // the map opens at the phone; the words come from the pin there
    } catch (e) {
      setWhy(locWhy(e, why));   // the true line; search is then the filled button
    } finally {
      setLocating(false);
    }
  }
  const act = { search: onSearch, locate: () => void useLocation(), retry: () => onRetry?.() };

  return (
    <View style={[styles.screenContainer, style]} testID={testID}>
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={[styles.scrollContainer, { paddingTop: Math.max(insets.top, 20) + 12, paddingBottom: finding ? Math.max(insets.bottom, 20) + 24 : 160 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Image source={{ uri: "https://raw.githubusercontent.com/satvik-jain-iitd/GoServe/dev/app/public/brand/lockup-day.png" }} style={styles.logo} resizeMode="contain" accessibilityLabel="GoServe" />
          <View style={styles.flatDivider} />
          <Text style={styles.kicker}>Hot meals from our kitchen for you in 20 mins</Text>
        </View>

        <Animated.View style={[styles.slipCard, { opacity: fadeAnim, transform: [{ translateY: riseAnim }] }]} accessibilityLabel="Your address">
          <TornTop style={styles.tornTop} fillColor={Palette.parchment} strokeColor={Palette.outlineVariant} />
          <View style={styles.slipContent}>
            <Text style={styles.title}>{finding ? "Finding your kitchen" : "Where does the food go?"}</Text>
            <Text style={styles.subtitle}>
              {finding ? "Your address is saved. \nThe menu opens in a moment." : "We use it only to find your address \nand the kitchen near you."}
            </Text>
            <View style={styles.badgeSection}><PinBadge size={96} /></View>
            {/* The rider's lane and the note share one box, so the slip keeps its height in every state. With a note the rider is left out. */}
            <View style={styles.laneBox}>
              {finding ? (
                <RiderProgressAnimation how="out" onReachedRight={finding.onLeft} />
              ) : ask.line ? (
                <View style={styles.note} accessibilityRole={ask.alert ? "alert" : undefined} accessibilityLiveRegion="polite">
                  {ask.alert ? <GoIcon.Clock size={20} color={Palette.error} /> : <GoIcon.Pin size={20} color={Palette.textMuted} />}
                  <Text style={styles.noteText}>{ask.line}</Text>
                </View>
              ) : (
                <RiderProgressAnimation how="in" onReachedCenter={showButtons} />
              )}
            </View>
          </View>
        </Animated.View>
        <View style={styles.slipFooterDecor} />
      </ScrollView>

      {!finding && (
        <Animated.View style={[styles.bottomCtaContainer, { paddingBottom: Math.max(insets.bottom, 16) + 4, opacity: buttonFadeAnim }]}>
          <TouchableOpacity style={[styles.ghostButton, ask.top.disabled && styles.disabledButton]} onPress={act[ask.top.act]} disabled={ask.top.disabled} activeOpacity={0.75} accessibilityRole="button" testID="area-top-button">
            <Text style={styles.ghostButtonText}>{ask.top.label}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.primaryButton, ask.main.disabled && styles.disabledButton]} onPress={act[ask.main.act]} disabled={ask.main.disabled} activeOpacity={0.88} accessibilityRole="button" testID="area-main-button">
            <Text style={styles.primaryButtonText}>{ask.main.label}</Text>
          </TouchableOpacity>
        </Animated.View>
      )}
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
    marginBottom: Spacing.sm,
    width: "100%",
  },
  logo: {
    width: 260,
    height: 42,
  },
  flatDivider: {
    width: "100%",
    maxWidth: 320,
    height: 1,
    backgroundColor: Palette.hairline,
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
    backgroundColor: Palette.parchment,
    borderWidth: 1.5,
    borderTopWidth: 0,
    borderColor: Palette.outlineVariant,
    borderBottomLeftRadius: Radius.sm,
    borderBottomRightRadius: Radius.sm,
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,
    shadowColor: Palette.ink,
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
  slipContent: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.lg + 4,
    alignItems: "center",
    width: "100%",
  },
  title: {
    fontFamily: FontFamilies.display,
    fontSize: 22,
    fontWeight: "700",
    color: Palette.ink,
    letterSpacing: -0.4,
    marginBottom: 6,
    textAlign: "center",
  },
  subtitle: {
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
    borderTopColor: Palette.hairline,
    shadowColor: Palette.ink,
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 8,
    gap: 8,
  },
  primaryButton: {
    width: "100%",
    height: 50,
    backgroundColor: Palette.forestGreen,
    borderRadius: Radius.sm, // Strict 6px square corners (Radius.sm)
    alignItems: "center",
    justifyContent: "center",
    shadowColor: Palette.forestGreen,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  primaryButtonText: {
    color: Palette.white,
    fontSize: 15.5,
    fontFamily: FontFamilies.sans,
    fontWeight: "800",
    letterSpacing: 0.2,
  },
  ghostButton: {
    width: "100%",
    height: 48,
    backgroundColor: Palette.white,
    borderRadius: Radius.sm, // Strict 6px square corners (Radius.sm)
    borderWidth: 1.5,
    borderColor: Palette.forestGreen,
    alignItems: "center",
    justifyContent: "center",
  },
  ghostButtonText: {
    color: Palette.ink,
    fontSize: 14.5,
    fontFamily: FontFamilies.sans,
    fontWeight: "700",
  },
  disabledButton: {
    opacity: 0.7,
  },
  laneBox: {
    width: "100%",
    minHeight: 72,
    justifyContent: "center",
  },
  note: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radius.sm,
    backgroundColor: Palette.surfaceVariant,
  },
  noteText: {
    flex: 1,
    fontFamily: FontFamilies.body,
    fontSize: 14,
    lineHeight: 19,
    color: Palette.ink,
  },
  slipFooterDecor: {
    height: 16,
  },
});
