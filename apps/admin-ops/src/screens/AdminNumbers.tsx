// Port of web origin/main:app/src/screens/AdminNumbers.tsx (ac13c7ab), board A8: the day's numbers.
// Tiles, then one row per kitchen. The numbers are counted from the orders, never typed in.
import React, { useEffect, useState } from "react";
import { View, Text, ScrollView, type TextStyle, type ViewStyle } from "react-native";
import { ScrollCue, useInk } from "@goserve/ui-components";
import { adminLayout } from "./adminLayout";
import type { Order } from "@goserve/domain-models";
import { formatRupees } from "@goserve/shared-utils";

const money = (r: number) => formatRupees(Math.round(r * 100));   // the native Order holds rupees
import { apiClient, liveBrain } from "@goserve/api-client";
import { istDayOf, type DoorRow, type WasteDay } from "@goserve/brain";
import { WasteDayBlock } from "../brain/WasteDayBlock";
import { WrongPins } from "../brain/WrongPins";

/** A3-S16: the door rows a live build reads start 30 days back, as door_rows_keep_days (A3-S03). The app reads the clock; brain never. */
export const doorRowsFrom = (now: Date): string => new Date(now.getTime() - 30 * 86_400_000).toISOString();
import { BriefPage } from "../brain/BriefPage";
import { RosterByHour } from "../brain/RosterByHour";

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
  if (orders.length === 0) return [];   // web's read gives a row only for a kitchen with orders today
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
  /** 6-S30: the first kitchen's waste day. Not given: a live build reads it; null: "No counts yet". */
  waste?: WasteDay | null;
  /** A3-S16: the door rows of the last 30 days. Given: shown as is (null draws nothing); not given: a live build reads them once. */
  doorRows?: DoorRow[] | null;
  testID?: string;
}

export const AdminNumbers: React.FC<AdminNumbersProps> = ({ live, kitchens, rows: given, error: givenError = false, waste: wasteGiven, doorRows: doorGiven, testID = "admin-numbers" }) => {
  const { tokens } = useInk();
  const a = adminLayout(tokens);
  const [read, setRead] = useState<DayNumbers[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (given !== undefined) return;
    // Live builds read the day_numbers view (web dayNumbers); the stand-in counts its own order list.
    if (apiClient.live) { apiClient.getDayNumbers().then((r) => setRead(r ?? []), () => setFailed(true)); return; }
    apiClient.getCustomerOrders().then((o) => setRead(dayNumbers(o)), () => setFailed(true));
  }, [given]);

  const rows = given !== undefined ? given : read;
  // 6-S30: read once for the first kitchen row and today's India day, only in a live build with no waste prop. Sample: no block.
  const [wasteRead, setWasteRead] = useState<WasteDay | null | undefined>(undefined);
  const wasteKitchen = wasteGiven === undefined && apiClient.live ? rows?.[0]?.kitchen_id : undefined;
  useEffect(() => {
    if (wasteKitchen) liveBrain.readWasteDay(wasteKitchen, istDayOf(new Date().toISOString())).then(setWasteRead, () => setWasteRead(null));
  }, [wasteKitchen]);
  const waste = wasteGiven !== undefined ? wasteGiven : wasteRead;
  const [doorRead, setDoorRead] = useState<DoorRow[] | null>(null);
  const doorLive = doorGiven === undefined && apiClient.live;
  useEffect(() => {
    if (doorLive) liveBrain.listDoorRows(doorRowsFrom(new Date())).then(setDoorRead, () => setDoorRead(null));
  }, [doorLive]);
  if (givenError || failed) return <Text style={a.errorNote as TextStyle} accessibilityRole="alert">Could not load the numbers. Try again.</Text>;
  if (!rows) return <View style={a.pad as ViewStyle} testID={testID}><Text style={a.metaText as TextStyle}>Loading the numbers</Text></View>;

  const t = sumNumbers(rows);
  const open = kitchens ? kitchens.filter((k) => k.open && k.active).length : null;
  return (
    <ScrollCue testID="numbers-cue" meets={tokens.color.mdSurface}>{(cue) => (
    <ScrollView {...cue} style={a.grow as ViewStyle} contentContainerStyle={a.pad as ViewStyle} testID={testID}>
      {/* W15: yesterday's brief (F5-S13) as one block on top, QA's frame pick 12 Dec. Live only: off live it would show "Reading yesterday..." for ever. */}
      {apiClient.live && <BriefPage />}
      <View style={a.stats as ViewStyle}>
        <View style={a.stat as ViewStyle} testID="tile-orders"><Text style={a.statK as TextStyle}>Orders</Text><Text style={a.statV as TextStyle}>{t.orders}</Text>{live !== undefined && <Text style={a.statS as TextStyle}>{live} live</Text>}</View>
        <View style={a.stat as ViewStyle} testID="tile-delivered"><Text style={a.statK as TextStyle}>Delivered</Text><Text style={a.statV as TextStyle}>{t.delivered}</Text><Text style={a.statS as TextStyle}>{t.cancelled} cancelled</Text></View>
        <View style={a.stat as ViewStyle} testID="tile-cash"><Text style={a.statK as TextStyle}>Cash today</Text><Text style={a.statV as TextStyle}>{money(t.cash)}</Text></View>
        {open !== null && <View style={a.stat as ViewStyle} testID="tile-kitchens"><Text style={a.statK as TextStyle}>Kitchens open</Text><Text style={a.statV as TextStyle}>{open} of {kitchens!.length}</Text></View>}
      </View>
      <View style={a.group as ViewStyle} accessibilityLabel="Per kitchen">
        <Text style={a.h2 as TextStyle} accessibilityRole="header">Per kitchen</Text>
        {rows.map((r) => (
          <View key={r.kitchen_id} style={a.row as ViewStyle}>
            <View style={a.label as ViewStyle}>
              <Text style={a.rowLabel as TextStyle}>{r.kitchen_name}</Text>
              <Text style={a.rowSubMono as TextStyle}>{r.orders} orders · {r.delivered} delivered · {r.cancelled} cancelled</Text>
            </View>
            <Text style={a.mono as TextStyle}>{money(r.cash)}</Text>
          </View>
        ))}
      </View>
      {waste !== undefined && <WasteDayBlock day={waste} />}
      <WrongPins rows={doorGiven !== undefined ? doorGiven : doorRead} />
      {/* W16: the roster by hour (A4-S17) as a group at the end, QA's pick 12 Dec. Live only, as W15. */}
      {apiClient.live && <RosterByHour />}
    </ScrollView>
    )}</ScrollCue>
  );
};
