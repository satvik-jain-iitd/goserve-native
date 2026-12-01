// "History": port of web origin/main:app/src/screens/OrdersScreen.tsx (ac13c7ab).
// One card per kitchen. A row shows the dishes, the time and the price. No tag; only an exception is a word.
// A tap on the row opens the order. A delivered row has a small outline "Order again" button in place of the chevron.
import React, { useState } from "react";
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Palette, Radius, Spacing, Typography, FontFamilies } from "@goserve/design-system";
import type { Order } from "@goserve/domain-models";
import { formatCurrencyINR } from "@goserve/shared-utils";

const SHORT = 3; // a card shows its three newest orders until the customer taps "View all"

// Web lib/clock.ts: every time reads h:mm am/pm, lower case ("8:12 pm").
const clock12 = (d: Date) => `${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, "0")} ${d.getHours() < 12 ? "am" : "pm"}`;

export const when = (iso: string, now = new Date()): string => {
  const d = new Date(iso);
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (d.toDateString() === now.toDateString()) return `today ${clock12(d)}`;
  if (d.toDateString() === yesterday.toDateString()) return `yesterday ${clock12(d)}`;
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
};

export const dishes = (o: Order): string =>
  o.items.map((i) => (i.quantity > 1 ? `${i.quantity} × ${i.name}` : i.name)).join(", ");

const LABELS: Partial<Record<Order["status"], string>> = {
  created: "Placed",
  payment_pending: "Placed",
  payment_failed: "Payment failed",
  confirmed: "Placed",
  kitchen_accepted: "Accepted",
  preparing: "Cooking",
  ready_for_pickup: "Ready",
  rider_assigned: "Ready",
  out_for_delivery: "On the way",
  arriving: "On the way",
};

// A delivered order needs no word; a cancelled one owes nothing, so it shows no price.
export const word = (o: Order): string =>
  o.status === "cancelled" ? "Cancelled" : o.status === "delivered" ? "" : LABELS[o.status] ?? o.status;

export interface OrdersScreenProps {
  orders: Order[];
  loading?: boolean;
  kitchenName: string;
  onOpen: (o: Order) => void;
  onAgain: (o: Order) => void;
  againOff?: boolean;
  onMenu: () => void;
}

export const OrdersScreen: React.FC<OrdersScreenProps> = ({ orders, loading = false, kitchenName, onOpen, onAgain, againOff = false, onMenu }) => {
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false); // opened on this visit only; not saved anywhere
  const empty = !loading && orders.length === 0;
  // ponytail: the native Order has no kitchen id, so every order sits in one card. Group by kitchen when the model carries it (web groups()).
  const list = [...orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const shown = open || list.length <= SHORT ? list : list.slice(0, SHORT);

  return (
    <View style={s.screen} testID="orders-screen">
      <View style={[s.head, { paddingTop: Math.max(insets.top, 16) + 8 }]}>
        <Text style={s.h1} accessibilityRole="header">History</Text>
      </View>
      <ScrollView contentContainerStyle={empty ? s.center : s.scroll} showsVerticalScrollIndicator={false}>
        {loading && orders.length === 0 && <Text style={s.meta}>Loading your orders</Text>}
        {empty && (
          <View style={s.empty}>
            <Text style={s.h2}>No orders yet</Text>
            <Text style={s.meta}>Your orders will show here.</Text>
            <TouchableOpacity style={s.btn} onPress={onMenu} accessibilityRole="button" testID="orders-see-menu">
              <Text style={s.btnText}>See the menu</Text>
            </TouchableOpacity>
          </View>
        )}
        {list.length > 0 && (
          <View style={s.card} accessibilityLabel={kitchenName}>
            <View style={s.group}>
              <Text style={s.groupName}>{kitchenName}</Text>
              <Text style={s.meta}>cooks for you now</Text>
            </View>
            {shown.map((o) => {
              const bad = o.status === "cancelled";
              const w = word(o);
              return (
                <View key={o.id} style={s.row}>
                  <TouchableOpacity style={s.rowOpen} onPress={() => onOpen(o)} accessibilityRole="button" testID={`order-open-${o.id}`}>
                    <View style={s.rowMain}>
                      <Text style={s.items}>{dishes(o)}</Text>
                      <Text style={s.sub}>
                        {when(o.createdAt)}
                        {w ? " · " : ""}
                        {w ? <Text style={bad ? s.bad : s.word}>{w}</Text> : null}
                        {!bad ? " · " : ""}
                        {!bad ? <Text style={s.mono}>{formatCurrencyINR(o.pricing.grandTotal)}</Text> : null}
                      </Text>
                    </View>
                    {o.status !== "delivered" && <Text style={s.chevron}>›</Text>}
                  </TouchableOpacity>
                  {o.status === "delivered" && (
                    <TouchableOpacity style={[s.ghost, againOff && s.off]} disabled={againOff} onPress={() => onAgain(o)} accessibilityRole="button" testID={`order-again-${o.id}`}>
                      <Text style={s.ghostText}>Order again</Text>
                    </TouchableOpacity>
                  )}
                </View>
              );
            })}
            {!open && list.length > SHORT && (
              <TouchableOpacity style={s.viewAll} onPress={() => setOpen(true)} accessibilityRole="button" accessibilityLabel={`View all orders of ${kitchenName}`} testID="orders-view-all">
                <Text style={s.viewAllText}>View all</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Palette.cream },
  head: { paddingHorizontal: Spacing.base, paddingBottom: Spacing.md },
  h1: { ...Typography.title, color: Palette.ink },
  h2: { ...Typography.titleMedium, color: Palette.ink },
  scroll: { padding: Spacing.base, paddingBottom: Spacing.xxl },
  center: { flexGrow: 1, justifyContent: "center", padding: Spacing.base },
  empty: { alignItems: "center", gap: Spacing.sm },
  meta: { ...Typography.bodySmall, color: Palette.muted },
  btn: { marginTop: Spacing.md, backgroundColor: Palette.forestGreen, borderRadius: Radius.sm, paddingVertical: Spacing.md, paddingHorizontal: Spacing.lg },
  btnText: { ...Typography.bodyMedium, color: Palette.white },
  card: { backgroundColor: Palette.surface, borderRadius: Radius.md, borderWidth: 1, borderColor: Palette.border },
  group: { padding: Spacing.base, borderBottomWidth: 1, borderBottomColor: Palette.border },
  groupName: { ...Typography.bodyMedium, color: Palette.ink },
  row: { flexDirection: "row", alignItems: "center", paddingHorizontal: Spacing.base, borderBottomWidth: 1, borderBottomColor: Palette.border },
  rowOpen: { flex: 1, flexDirection: "row", alignItems: "center", paddingVertical: Spacing.md, minHeight: 48 },
  rowMain: { flex: 1 },
  items: { ...Typography.bodyMedium, color: Palette.ink },
  sub: { ...Typography.bodySmall, color: Palette.muted, marginTop: 2 },
  word: { color: Palette.ink },
  bad: { color: Palette.error },
  mono: { fontFamily: FontFamilies.mono },
  chevron: { fontSize: 22, color: Palette.muted, paddingLeft: Spacing.sm },
  ghost: { marginLeft: Spacing.sm, borderWidth: 1, borderColor: Palette.forestGreen, borderRadius: Radius.sm, paddingVertical: Spacing.sm, paddingHorizontal: Spacing.md, minHeight: 36, justifyContent: "center" },
  ghostText: { ...Typography.bodySmall, color: Palette.forestGreen },
  off: { opacity: 0.4 },
  viewAll: { padding: Spacing.md, alignItems: "center", minHeight: 44, justifyContent: "center" },
  viewAllText: { ...Typography.bodyMedium, color: Palette.forestGreen },
});
