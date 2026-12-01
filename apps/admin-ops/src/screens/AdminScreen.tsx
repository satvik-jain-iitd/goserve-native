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
import { AdminSettings, settingsTitle, type SettingsView } from "./AdminSettings";
import { SwapSettings, PaymentSettings, EarlyFriendSettings, RiderAppSettings, PhoneCodeSetting, HandoverCodesSetting, SupportSettings } from "./AdminSettingsBlocks";
import { readSettings, settingsLines } from "../lib/settings";
import { AdminDecisions } from "./AdminDecisions";
import { AdminMenu, type DishRow } from "./AdminMenu";
import { OpsScreen } from "./OpsScreen";
import { HealthScreen } from "./HealthScreen";

export type AdminTab = "orders" | "city" | "numbers" | "settings";

// ponytail: sample data until these screens read the server (web reads Supabase).
const SAMPLE_DISHES: DishRow[] = [
  { id: "d1", name: "Veg Thali", price_paise: 12000, category: "Thali", veg: true, available: true },
  { id: "d2", name: "Chicken Biryani", price_paise: 18000, category: "Rice", veg: false, available: false },
];
const SAMPLE_CHECKS = [
  { name: "Supabase", ok: true, ms: 120, note: "Sample (offline)" },
  { name: "Order API", ok: true, ms: 340, note: "Sample (offline)" },
];

/** The inner Settings screen, as web SettingsInner; Ops and Health added here so the native app reaches them. */
export function settingsInner(view: SettingsView): React.ReactNode {
  switch (view) {
    case "rules": return <AdminDecisions />;
    case "sim": return <AdminSim />;
    case "ops": return <OpsScreen orders={[]} decisions={[]} lags={[800]} stats={{ runsToday: 6, lastDecideMs: 310 }} error={null} failed={{}} sample />;
    case "health": return <HealthScreen checks={SAMPLE_CHECKS} />;
    case "pay": return <PaymentSettings />;
    case "offers": return <EarlyFriendSettings />;
    case "fees": return <SwapSettings />;
    case "rider": return <RiderAppSettings />;
    case "login": return <PhoneCodeSetting />;
    case "handover": return <HandoverCodesSetting />;
    case "support": return <SupportSettings />;
    default: return null;
  }
}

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
    if (t === "orders" || t === "city" || t === "numbers" || t === "settings") return t;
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
  const [setView, setSetView] = useState<SettingsView | null>(null);
  const [menuOf, setMenuOf] = useState<string | null>(null);
  const [dishes, setDishes] = useState<DishRow[]>(SAMPLE_DISHES);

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
      case "settings":
        return { title: "Settings", meta: "" };
    }
  };

  const headerInfo = getHeaderInfo();

  // An inner screen (a Settings row, a kitchen's menu) sits over the tabs with a Back button, as on web.
  const inner = tab === "settings" && setView
    ? { title: settingsTitle(setView), body: settingsInner(setView), back: () => setSetView(null) }
    : tab === "city" && menuOf
      ? {
          title: menuOf,
          body: (
            <AdminMenu
              dishes={dishes}
              kitchenName={menuOf}
              onSave={(id, change) => setDishes((ds) => ds.map((d) => (d.id === id ? { ...d, ...change } : d)))}
              onDelete={(id) => setDishes((ds) => ds.filter((d) => d.id !== id))}
            />
          ),
          back: () => setMenuOf(null),
        }
      : null;
  if (inner) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]} testID={testID}>
        <StatusBar style="dark" />
        <View style={styles.header}>
          <TouchableOpacity onPress={inner.back} accessibilityRole="button" accessibilityLabel="Back" testID="inner-back">
            <Text style={styles.headerMeta}>‹ Back</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{inner.title}</Text>
        </View>
        <View style={styles.body}>{inner.body}</View>
      </View>
    );
  }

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
          <AdminCity onOpenKitchen={(k) => setMenuOf(k.name)} />
        ) : tab === "numbers" ? (
          <AdminNumbers live={orderCount.live} />
        ) : (
          <AdminSettings
            onOpen={setSetView}
            lines={settingsLines(readSettings())}
            onSignOut={gate?.signOut}
            me={gate ? { first: gate.name.split(" ")[0], email: gate.email } : null}
          />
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
            style={[styles.tabItem, tab === "settings" && styles.tabItemActive]}
            onPress={() => setTab("settings")}
            accessibilityRole="tab"
            accessibilityLabel="Settings Tab"
          >
            <GoIcon.Sparkle
              size={18}
              color={tab === "settings" ? Palette.forestGreen : Palette.textMuted}
            />
            <Text style={[styles.tabLabel, tab === "settings" && styles.tabLabelActive]}>
              Settings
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
