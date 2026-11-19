import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Palette, Typography, FontFamilies } from "@goserve/design-system";
import { GoIcon } from "@goserve/ui-components";
import { CustomerScreen } from "../types";

export interface BottomNavProps {
  currentScreen: CustomerScreen;
  onNavigate: (screen: CustomerScreen) => void;
  hasActiveOrder?: boolean;
}

/**
 * Canonical Customer Bottom Navigation Bar
 * Reference: origin/main:app/src/ui/index.tsx:213-221 (story #975, board C1-HomeTop)
 * Strictly 2 tabs:
 * 1. Delivery (key: "home")
 * 2. History (key: "history")
 * (Profile avatar sits at top right of the home screen).
 */
export const BottomNav: React.FC<BottomNavProps> = ({
  currentScreen,
  onNavigate,
  hasActiveOrder = false,
}) => {
  const insets = useSafeAreaInsets();

  const tabs: Array<{
    key: CustomerScreen;
    label: string;
    renderIcon: (isActive: boolean) => React.ReactNode;
    badge?: boolean;
  }> = [
    {
      key: "home",
      label: "Delivery",
      renderIcon: (isActive) => (
        <GoIcon.Home
          size={20}
          color={isActive ? Palette.forestGreen : Palette.textMuted}
        />
      ),
    },
    {
      key: "history",
      label: "History",
      renderIcon: (isActive) => (
        <GoIcon.History
          size={20}
          color={isActive ? Palette.forestGreen : Palette.textMuted}
        />
      ),
      badge: hasActiveOrder,
    },
  ];

  return (
    <View
      style={[
        styles.navContainer,
        { paddingBottom: Math.max(insets.bottom, 12) },
      ]}
      testID="customer-bottom-nav"
    >
      {tabs.map((tab) => {
        const isActive = currentScreen === tab.key;
        return (
          <TouchableOpacity
            key={tab.key}
            activeOpacity={0.8}
            style={styles.tabButton}
            onPress={() => onNavigate(tab.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
            testID={`tab-${tab.key}`}
          >
            <View style={styles.iconWrapper}>
              {tab.renderIcon(isActive)}
              {tab.badge && <View style={styles.badgeDot} testID="tab-badge-dot" />}
            </View>
            <Text
              style={[
                styles.tabLabel,
                isActive ? styles.tabLabelActive : styles.tabLabelInactive,
              ]}
            >
              {tab.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  navContainer: {
    flexDirection: "row",
    backgroundColor: "#FDFCF7", // Parchment paper background
    borderTopWidth: 1,
    borderTopColor: "rgba(38, 53, 40, 0.08)",
    paddingTop: 8,
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    elevation: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
  },
  tabButton: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 4,
  },
  iconWrapper: {
    position: "relative",
    width: 28,
    height: 24,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 3,
  },
  badgeDot: {
    position: "absolute",
    top: 0,
    right: 2,
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: Palette.statusReady,
  },
  tabLabel: {
    fontSize: 11,
    fontFamily: FontFamilies.sans,
    letterSpacing: 0.2,
  },
  tabLabelActive: {
    color: Palette.forestGreen,
    fontWeight: "600",
  },
  tabLabelInactive: {
    color: Palette.textMuted,
    fontWeight: "400",
  },
});
