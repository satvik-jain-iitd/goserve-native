// The customer's tab bar: web's TabBar (app/src/ui/index.tsx, CUSTOMER_TABS) with web's .ui-tabs numbers (ui.css 124 to
// 128): Delivery and History, icon 24 and the word 13 / 18.85; the current one in the action colour, its icon 2.5 thick.
// Parity pass 1 (10 Dec 2026), Day and Night. The bar sits at the foot of the screen, over the page.
// Native only: a dot on History while an order is live (web has no such mark; kept from the port).
import React from "react";
import { Pressable, Text, View, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { InkIcon, controlsLayout, useInk } from "@goserve/ui-components";
import { CustomerScreen } from "../types";

export interface BottomNavProps {
  currentScreen: CustomerScreen;
  onNavigate: (screen: CustomerScreen) => void;
  hasActiveOrder?: boolean;
}

/** The bar's height over the page (1 line, 56 row, the foot); CR-0024: a list's scroll cue sits on it. */
export const tabsHeight = (bottomInset: number) => 1 + 56 + Math.max(8, bottomInset);

export const BottomNav: React.FC<BottomNavProps> = ({ currentScreen, onNavigate, hasActiveOrder = false }) => {
  const insets = useSafeAreaInsets();
  const { tokens } = useInk();
  const s = controlsLayout(tokens);
  const tabs: { key: CustomerScreen; label: string; icon: "tabHome" | "clock"; badge?: boolean }[] = [
    { key: "home", label: "Delivery", icon: "tabHome" },
    { key: "history", label: "History", icon: "clock", badge: hasActiveOrder },
  ];
  return (
    <View testID="customer-bottom-nav" accessibilityRole="tablist" accessibilityLabel="Main"
      style={[s.tabs as ViewStyle, { position: "absolute", left: 0, right: 0, bottom: 0, paddingBottom: Math.max(8, insets.bottom) }]}>
      {tabs.map((t) => {
        const on = currentScreen === t.key;
        return (
          <Pressable key={t.key} testID={`tab-${t.key}`} accessibilityRole="tab" accessibilityLabel={t.label} accessibilityState={{ selected: on }} onPress={() => onNavigate(t.key)} style={s.tab as ViewStyle}>
            <View>
              <InkIcon name={t.icon} size={24} stroke={on ? 2.5 : 2} color={on ? tokens.color.mdPrimary : tokens.color.textMuted} />
              {t.badge ? <View testID="tab-badge-dot" style={{ position: "absolute", top: -2, right: -4, width: 8, height: 8, borderRadius: 4, backgroundColor: tokens.color.mdPrimary }} /> : null}
            </View>
            <Text style={on ? s.tabTextOn : s.tabText}>{t.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
};
