import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Palette, Typography } from "@goserve/design-system";
import { CustomerScreen } from "../types";

export interface BottomNavProps {
  currentScreen: CustomerScreen;
  onNavigate: (screen: CustomerScreen) => void;
  hasActiveOrder?: boolean;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  currentScreen,
  onNavigate,
  hasActiveOrder = false,
}) => {
  const insets = useSafeAreaInsets();

  const tabs: Array<{
    key: CustomerScreen;
    label: string;
    icon: string;
    badge?: boolean;
  }> = [
    { key: "home", label: "Menu", icon: "🍽️" },
    { key: "tracking", label: "Live Track", icon: "🛵", badge: hasActiveOrder },
    { key: "history", label: "Orders", icon: "📋" },
    { key: "account", label: "Account", icon: "👤" },
  ];

  return (
    <View
      style={[
        styles.navContainer,
        { paddingBottom: Math.max(insets.bottom, 12) },
      ]}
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
          >
            <View style={styles.iconWrapper}>
              <Text style={[styles.tabIcon, isActive && styles.tabIconActive]}>
                {tab.icon}
              </Text>
              {tab.badge && <View style={styles.badgeDot} />}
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
    backgroundColor: Palette.white,
    borderTopWidth: 1,
    borderColor: "rgba(38, 53, 40, 0.08)",
    paddingTop: 8,
    shadowColor: Palette.ink,
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 8,
  },
  tabButton: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  iconWrapper: {
    position: "relative",
    width: 28,
    height: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  tabIcon: {
    fontSize: 18,
  },
  tabIconActive: {
    transform: [{ scale: 1.1 }],
  },
  badgeDot: {
    position: "absolute",
    top: 0,
    right: 0,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#16A34A",
    borderWidth: 1.5,
    borderColor: Palette.white,
  },
  tabLabel: {
    ...Typography.caption,
    fontSize: 11,
    marginTop: 3,
  },
  tabLabelActive: {
    color: Palette.deepGreen,
    fontWeight: "800",
  },
  tabLabelInactive: {
    color: Palette.textMuted,
    fontWeight: "600",
  },
});
