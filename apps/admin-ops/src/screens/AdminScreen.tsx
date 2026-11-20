import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Palette, Radius, Spacing, FontFamilies } from "@goserve/design-system";
import { GoIcon } from "@goserve/ui-components";
import { AdminOrders } from "./AdminOrders";
import { AdminCity } from "./AdminCity";
import { AdminNumbers } from "./AdminNumbers";
import { AdminSim } from "./AdminSim";
import { AdminGateState } from "./AdminGate";

export type AdminTab = "orders" | "city" | "numbers" | "sim";

export interface AdminScreenProps {
  gate?: AdminGateState | null;
  testID?: string;
}

/**
 * AdminScreen: 1:1 Canonical Admin Control Tower
 * Source: origin/main:app/src/screens/AdminScreen.tsx (Boards A1 to A8)
 * 4 Tabs:
 * - Orders: Live stream of orders, single ticket docket, cancellation
 * - City: Kitchens, active fleet riders, staff members
 * - Numbers: Daily financials, GMV, cash at door, swap discount setting
 * - Simulator: Synthetic city simulator
 */
const getInitialAdminTab = (): AdminTab => {
  if (Platform.OS === "web" && typeof window !== "undefined" && window.location?.search) {
    const params = new URLSearchParams(window.location.search);
    const t = params.get("tab");
    if (t === "orders" || t === "city" || t === "numbers" || t === "sim") return t;
  }
  return "orders";
};

export const AdminScreen: React.FC<AdminScreenProps> = ({
  gate,
  testID = "admin-screen",
}) => {
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<AdminTab>(getInitialAdminTab());
  const [openOrder, setOpenOrder] = useState<string | null>(null);
  const [orderCount, setOrderCount] = useState({ live: 0, total: 0 });

  const getHeaderInfo = () => {
    switch (tab) {
      case "orders":
        return { title: "Orders", meta: `Today · ${orderCount.total}` };
      case "city":
        return { title: "City", meta: "Patna" };
      case "numbers":
        return {
          title: "Numbers",
          meta: `Today · ${new Date().toLocaleDateString("en-GB", {
            day: "numeric",
            month: "short",
          })}`,
        };
      case "sim":
        return { title: "Simulator", meta: "Synthetic city" };
    }
  };

  const headerInfo = getHeaderInfo();

  return (
    <View style={[styles.container, { paddingTop: insets.top }]} testID={testID}>
      <StatusBar style="dark" />

      {/* Top Header */}
      {!openOrder ? (
        <View style={styles.header}>
          <Text style={styles.headerTitle}>{headerInfo.title}</Text>
          <Text style={styles.headerMeta}>{headerInfo.meta}</Text>
        </View>
      ) : null}

      {/* Screen Body */}
      <View style={styles.body}>
        {tab === "orders" ? (
          <AdminOrders
            openOrderId={openOrder}
            onOpenOrder={setOpenOrder}
            onCount={(live, total) => setOrderCount({ live, total })}
          />
        ) : tab === "city" ? (
          <AdminCity />
        ) : tab === "numbers" ? (
          <AdminNumbers />
        ) : (
          <AdminSim />
        )}
      </View>

      {/* Bottom 4 Navigation Tabs */}
      {!openOrder ? (
        <View style={styles.tabBar}>
          <TouchableOpacity
            style={[styles.tabItem, tab === "orders" && styles.tabItemActive]}
            onPress={() => setTab("orders")}
            accessibilityRole="tab"
            accessibilityLabel="Orders Tab"
          >
            <GoIcon.Lightning
              size={18}
              color={tab === "orders" ? Palette.forestGreen : Palette.textMuted}
            />
            <Text style={[styles.tabLabel, tab === "orders" && styles.tabLabelActive]}>
              Orders{orderCount.live > 0 ? ` (${orderCount.live})` : ""}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabItem, tab === "city" && styles.tabItemActive]}
            onPress={() => setTab("city")}
            accessibilityRole="tab"
            accessibilityLabel="City Tab"
          >
            <GoIcon.Kitchen
              size={18}
              color={tab === "city" ? Palette.forestGreen : Palette.textMuted}
            />
            <Text style={[styles.tabLabel, tab === "city" && styles.tabLabelActive]}>
              City
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabItem, tab === "numbers" && styles.tabItemActive]}
            onPress={() => setTab("numbers")}
            accessibilityRole="tab"
            accessibilityLabel="Numbers Tab"
          >
            <GoIcon.History
              size={18}
              color={tab === "numbers" ? Palette.forestGreen : Palette.textMuted}
            />
            <Text style={[styles.tabLabel, tab === "numbers" && styles.tabLabelActive]}>
              Numbers
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabItem, tab === "sim" && styles.tabItemActive]}
            onPress={() => setTab("sim")}
            accessibilityRole="tab"
            accessibilityLabel="Simulator Tab"
          >
            <GoIcon.Sparkle
              size={18}
              color={tab === "sim" ? Palette.forestGreen : Palette.textMuted}
            />
            <Text style={[styles.tabLabel, tab === "sim" && styles.tabLabelActive]}>
              Simulator
            </Text>
          </TouchableOpacity>
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Palette.cream,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: Palette.cream,
    paddingHorizontal: Spacing.lg,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Palette.borderMuted,
  },
  headerTitle: {
    fontFamily: FontFamilies.serif,
    fontSize: 22,
    fontWeight: "700",
    color: Palette.forestGreen,
  },
  headerMeta: {
    fontFamily: FontFamilies.mono,
    fontSize: 13,
    color: Palette.textMuted,
  },
  body: {
    flex: 1,
  },
  tabBar: {
    flexDirection: "row",
    backgroundColor: Palette.cream,
    borderTopWidth: 1,
    borderTopColor: Palette.borderMuted,
  },
  tabItem: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 12,
    gap: 4,
  },
  tabItemActive: {
    backgroundColor: "#F2EDE4",
  },
  tabLabel: {
    fontFamily: FontFamilies.sansMedium,
    fontSize: 11,
    color: Palette.textMuted,
  },
  tabLabelActive: {
    color: Palette.forestGreen,
    fontWeight: "700",
  },
});
