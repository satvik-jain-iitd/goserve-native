// Port of web origin/main:app/src/screens/AdminNumbers.tsx (ac13c7ab), board A8: the day's numbers.
// Tiles, then one row per kitchen. The numbers are counted from the orders, never typed in.
import React, { useEffect, useState } from "react";
import { View, Text, ScrollView, StyleSheet } from "react-native";
import { Palette, Radius, Spacing, Typography, FontFamilies } from "@goserve/design-system";
import type { Order } from "@goserve/domain-models";
import { formatCurrencyINR } from "@goserve/shared-utils";
import { apiClient } from "@goserve/api-client";

export interface DayNumbers {
  kitchen_id: string;
  kitchen_name: string;
  orders: number;
  delivered: number;
  cancelled: number;
  cash: number; // rupees taken at the door on delivered orders
}

/** Web lib/admin.ts dayNumbers: one row per kitchen, counted from the orders. */
export function dayNumbers(orders: Order[], kitchenName = "GoServe Central Patna"): DayNumbers[] {
  // ponytail: the native Order has no kitchen id, so every order sits in one kitchen row. Group by kitchen when the model carries it.
  const delivered = orders.filter((o) => o.status === "delivered");
  return [{
    kitchen_id: "kitchen-1",
    kitchen_name: kitchenName,
    orders: orders.length,
    delivered: delivered.length,
    cancelled: orders.filter((o) => o.status === "cancelled").length,
    cash: delivered.filter((o) => o.paymentMethod === "cod").reduce((n, o) => n + o.pricing.grandTotal, 0),
  }];
}

export const sumNumbers = (rows: DayNumbers[]) =>
  rows.reduce((t, r) => ({ orders: t.orders + r.orders, delivered: t.delivered + r.delivered, cancelled: t.cancelled + r.cancelled, cash: t.cash + r.cash }), { orders: 0, delivered: 0, cancelled: 0, cash: 0 });

export interface AdminNumbersProps {
  /** Orders not yet delivered or cancelled. */
  live?: number;
  kitchens?: { open: boolean; active: boolean }[];
  /** Rows to show. When not given, the screen reads today's orders itself. */
  rows?: DayNumbers[] | null;
  error?: boolean;
  testID?: string;
}

export const AdminNumbers: React.FC<AdminNumbersProps> = ({ live, kitchens, rows: given, error: givenError = false, testID = "admin-numbers" }) => {
  const [read, setRead] = useState<DayNumbers[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (given !== undefined) return;
    // ponytail: the mock client has one order list for everyone; a real admin call (web listTodayOrders) replaces this.
    apiClient.getCustomerOrders().then((o) => setRead(dayNumbers(o)), () => setFailed(true));
  }, [given]);

  const rows = given !== undefined ? given : read;
  if (givenError || failed) return <Text style={s.error} accessibilityRole="alert">Could not load the numbers. Try again.</Text>;
  if (!rows) return <View style={s.pad} testID={testID}><Text style={s.sub}>Loading the numbers</Text></View>;

  const t = sumNumbers(rows);
  const open = kitchens ? kitchens.filter((k) => k.open && k.active).length : null;
  return (
    <ScrollView style={s.screen} contentContainerStyle={s.pad} testID={testID}>
      <View style={s.stats}>
        <View style={s.stat} testID="tile-orders"><Text style={s.k}>Orders</Text><Text style={s.v}>{t.orders}</Text>{live !== undefined && <Text style={s.sub}>{live} live</Text>}</View>
        <View style={s.stat} testID="tile-delivered"><Text style={s.k}>Delivered</Text><Text style={s.v}>{t.delivered}</Text><Text style={s.sub}>{t.cancelled} cancelled</Text></View>
        <View style={s.stat} testID="tile-cash"><Text style={s.k}>Cash today</Text><Text style={s.v}>{formatCurrencyINR(t.cash)}</Text></View>
        {open !== null && <View style={s.stat} testID="tile-kitchens"><Text style={s.k}>Kitchens open</Text><Text style={s.v}>{open} of {kitchens!.length}</Text></View>}
      </View>
      <Text style={s.h2} accessibilityRole="header">Per kitchen</Text>
      {rows.map((r) => (
        <View key={r.kitchen_id} style={s.row}>
          <View style={s.rowLabel}>
            <Text style={s.name}>{r.kitchen_name}</Text>
            <Text style={s.sub}>{r.orders} orders · {r.delivered} delivered · {r.cancelled} cancelled</Text>
          </View>
          <Text style={s.mono}>{formatCurrencyINR(r.cash)}</Text>
        </View>
      ))}
    </ScrollView>
  );
};

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Palette.cream },
  pad: { padding: Spacing.base },
  stats: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.md },
  stat: { flexGrow: 1, flexBasis: "45%", backgroundColor: Palette.surface, borderWidth: 1, borderColor: Palette.border, borderRadius: Radius.sm, padding: Spacing.md },
  k: { ...Typography.bodySmall, color: Palette.muted },
  v: { fontFamily: FontFamilies.mono, fontSize: 24, lineHeight: 32, color: Palette.ink },
  sub: { fontFamily: FontFamilies.mono, fontSize: 12, lineHeight: 18, color: Palette.muted },
  h2: { ...Typography.titleMedium, color: Palette.ink, marginTop: Spacing.lg, marginBottom: Spacing.sm },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 56, paddingVertical: Spacing.md, borderBottomWidth: 1, borderBottomColor: Palette.border },
  rowLabel: { flex: 1, paddingRight: Spacing.md },
  name: { ...Typography.bodyMedium, color: Palette.ink },
  mono: { fontFamily: FontFamilies.mono, fontSize: 14, lineHeight: 20, color: Palette.ink },
  error: { ...Typography.bodyMedium, color: Palette.error, padding: Spacing.base },
});
