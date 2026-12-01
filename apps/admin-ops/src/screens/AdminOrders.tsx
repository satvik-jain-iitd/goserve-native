// Port of web origin/main:app/src/screens/AdminOrders.tsx (ac13c7ab), boards A3 and A4.
// A3: today's orders, live then done. A4: one order with its slip, the calls, the timeline and a cancel with a reason.
import React, { useCallback, useEffect, useState } from "react";
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet, Linking } from "react-native";
import { Palette, Radius, Spacing, Typography, FontFamilies } from "@goserve/design-system";
import type { Order } from "@goserve/domain-models";
import { formatCurrencyINR } from "@goserve/shared-utils";
import { apiClient, realtimeBus } from "@goserve/api-client";

export type WebStatus = "placed" | "accepted" | "preparing" | "ready" | "out_for_delivery" | "delivered" | "cancelled";

/** Native order steps in web's words. An order not yet confirmed (unpaid, failed) is not shown to the admin. */
export const webStatus = (s: Order["status"]): WebStatus | null =>
  s === "confirmed" ? "placed"
    : s === "kitchen_accepted" ? "accepted"
    : s === "preparing" ? "preparing"
    : s === "ready_for_pickup" || s === "rider_assigned" ? "ready"
    : s === "out_for_delivery" || s === "arriving" ? "out_for_delivery"
    : s === "delivered" ? "delivered"
    : s === "cancelled" ? "cancelled"
    : null;

const LABELS: Record<WebStatus, string> = { placed: "Placed", accepted: "Accepted", preparing: "Cooking", ready: "Ready", out_for_delivery: "On the way", delivered: "Delivered", cancelled: "Cancelled" };
/** The staff apps say "New" for a placed order; the customer sees "Placed". */
export const staffLabel = (s: WebStatus): string => (s === "placed" ? "New" : LABELS[s]);

const LIVE: WebStatus[] = ["placed", "accepted", "preparing", "ready", "out_for_delivery"];
const FLOW: WebStatus[] = ["placed", "accepted", "preparing", "ready", "out_for_delivery", "delivered"];
const STEP_WORDS: Partial<Record<WebStatus, string>> = { ready: "Ready, rider picks up" };
// Web story #1792: an admin may cancel at any step before delivered.
const CANCELLABLE = LIVE;

type Row = { order: Order; status: WebStatus };
const rowsOf = (orders: Order[]): Row[] => orders.flatMap((order) => { const status = webStatus(order.status); return status ? [{ order, status }] : []; });
export const liveOrders = (orders: Order[]): Order[] => rowsOf(orders).filter((r) => LIVE.includes(r.status)).map((r) => r.order);
export const doneOrders = (orders: Order[]): Order[] => rowsOf(orders).filter((r) => !LIVE.includes(r.status)).map((r) => r.order);
export const trackerSteps = (status: WebStatus) => {
  const at = FLOW.indexOf(status);
  return FLOW.map((s, i) => ({ status: s, label: STEP_WORDS[s] ?? LABELS[s], state: at < 0 || i > at ? "todo" : i === at ? "current" : "done" }));
};

const hhmm = (iso: string) => { const d = new Date(iso); return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; };
const addressWords = (o: Order) => [o.address?.houseNumber, o.address?.streetName, o.address?.landmark, o.address?.pincode].filter(Boolean).join(", ");

export interface AdminOrdersProps {
  onCount?: (live: number, total: number) => void;
  openOrderId?: string | null;
  onOpenOrder?: (id: string | null) => void;
  onError?: (message: string | null) => void;
  kitchenName?: string;
  kitchenPhone?: string | null;
  /** For tests: the orders, so the screen does not wait for a read. */
  initialOrders?: Order[];
  testID?: string;
}

export const AdminOrders: React.FC<AdminOrdersProps> = ({ onCount, openOrderId = null, onOpenOrder, onError, kitchenName = "GoServe Central Patna", kitchenPhone = null, initialOrders, testID = "admin-orders" }) => {
  const [orders, setOrders] = useState<Order[]>(initialOrders ?? []);
  const [line, setLine] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [reason, setReason] = useState("");
  const say = useCallback((m: string | null) => { setLine(m); onError?.(m); }, [onError]);

  const load = useCallback(async () => {
    // ponytail: the mock client has one order list for every kitchen; web reads listTodayOrders across kitchens.
    try { setOrders(await apiClient.getKitchenOrders()); } catch { say("Could not load the orders. Try again."); }
  }, [say]);
  useEffect(() => {
    if (initialOrders) return;
    void load();
    return realtimeBus.subscribe("ops:refresh", () => void load());
  }, [load, initialOrders]);

  const shown = rowsOf(orders);
  const live = liveOrders(orders), done = doneOrders(orders);
  useEffect(() => { onCount?.(live.length, shown.length); }, [live.length, shown.length, onCount]);

  const confirm = async (id: string) => {
    if (!reason.trim()) return say("Give a reason for the cancel.");
    try { await apiClient.cancelOrder(id, reason.trim()); } catch { return say("Could not cancel the order. Try again."); }
    say(null); setCancelling(false); setReason("");
    await load();
  };

  const row = (o: Order) => {
    const status = webStatus(o.status)!;
    return (
      <TouchableOpacity key={o.id} style={s.row} onPress={() => onOpenOrder?.(o.id)} accessibilityRole="button" accessibilityLabel={`Open order ${o.displayId}, ${o.customerName || "no name"}`} testID={`admin-order-${o.id}`}>
        <View style={s.rowMain}>
          <Text style={s.no}>No. {o.displayId} · {hhmm(o.createdAt)}</Text>
          <Text style={s.name}>{o.customerName || "No name"}</Text>
          <Text style={s.sub}>{kitchenName} · <Text style={s.mono}>{formatCurrencyINR(o.pricing.grandTotal)}</Text></Text>
        </View>
        <View style={[s.tag, status === "cancelled" && s.tagBad]}><Text style={[s.tagText, status === "cancelled" && s.tagBadText]}>{staffLabel(status)}</Text></View>
      </TouchableOpacity>
    );
  };

  const o = openOrderId ? orders.find((x) => x.id === openOrderId) ?? null : null;
  const st = o ? webStatus(o.status) : null;
  if (o && st) { // A4
    const steps = trackerSteps(st);
    const canCancel = CANCELLABLE.includes(st);
    const call = (who: string, kind: string, phone?: string | null) => (
      <View style={s.callRow}>
        <View style={s.rowMain}><Text style={s.name}>{who}</Text><Text style={s.sub}>{kind}{phone ? ` · ${phone}` : ""}</Text></View>
        {phone ? (
          <TouchableOpacity style={s.callBtn} onPress={() => void Linking.openURL(`tel:${phone}`).catch(() => {})} accessibilityRole="button" accessibilityLabel={`Call ${who}`}>
            <Text style={s.callText}>Call</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    );
    return (
      <View style={s.screen} testID={testID}>
        <View style={s.head}>
          <TouchableOpacity style={s.back} onPress={() => { setCancelling(false); onOpenOrder?.(null); }} accessibilityRole="button" accessibilityLabel="Back to orders" testID="admin-order-back">
            <Text style={s.backText}>‹</Text>
          </TouchableOpacity>
          <Text style={s.h1} accessibilityRole="header">Order</Text>
          <Text style={s.meta}>No. {o.displayId}</Text>
        </View>
        <ScrollView contentContainerStyle={s.pad}>
          <View style={s.slip} accessibilityLabel={`Order ${o.displayId}`}>
            <View style={s.slipHead}><Text style={s.mono}>{kitchenName}</Text><Text style={s.mono}>Cash</Text></View>
            <View style={s.stampWrap}><View style={[s.stamp, st === "cancelled" && s.stampBad]}><Text style={[s.stampText, st === "cancelled" && s.tagBadText]}>{staffLabel(st)}</Text></View></View>
            {o.items.map((i, n) => (
              <View key={n} style={s.slipLine}><Text style={s.slipItem}>{i.quantity} × {i.name}</Text><Text style={s.mono}>{formatCurrencyINR(i.totalItemPrice)}</Text></View>
            ))}
            {o.pricing.deliveryFee === 0 && <View style={s.slipLine}><Text style={s.slipItem}>Delivery</Text><Text style={s.mono}>Free</Text></View>}
            <View style={s.rule} />
            <Text style={s.addr}>{addressWords(o)}</Text>
            <View style={s.rule} />
            <View style={s.slipLine}><Text style={s.total}>Cash at door</Text><Text style={s.totalMono}>{formatCurrencyINR(o.pricing.grandTotal)}</Text></View>
          </View>

          <Text style={s.h2} accessibilityRole="header">Call</Text>
          {call(o.customerName || "No name", "Customer", o.customerPhone)}
          {call(kitchenName, "Kitchen", kitchenPhone)}
          <View style={s.callRow}>
            <View style={s.rowMain}><Text style={s.name}>{o.riderId || o.riderName ? "Rider assigned" : "No rider yet"}</Text><Text style={s.sub}>Rider</Text></View>
            <Text style={s.sub}>{o.riderId || o.riderName ? "On the job" : "Not assigned yet"}</Text>
          </View>

          {st !== "cancelled" && (
            <View style={s.timeline} accessibilityLabel="Order status">
              {steps.map((step) => (
                <View key={step.status} style={s.step}>
                  <View style={[s.dot, step.state === "done" && s.dotDone, step.state === "current" && s.dotNow]} />
                  <Text style={[s.stepText, step.state === "todo" && s.stepTodo, step.state === "current" && s.stepNow]}>{step.label}</Text>
                </View>
              ))}
            </View>
          )}
          {cancelling && (
            <View style={s.field}>
              <Text style={s.fieldLabel}>Reason</Text>
              <TextInput style={s.input} value={reason} onChangeText={setReason} accessibilityLabel="Reason" testID="admin-cancel-reason" />
            </View>
          )}
          {line && <Text style={s.error} accessibilityRole="alert">{line}</Text>}
        </ScrollView>
        {canCancel && (
          <View style={s.bottom}>
            {cancelling ? (
              <TouchableOpacity style={[s.big, s.danger]} onPress={() => void confirm(o.id)} accessibilityRole="button" testID="admin-cancel-confirm"><Text style={s.dangerText}>Confirm cancel</Text></TouchableOpacity>
            ) : (
              <TouchableOpacity style={[s.big, s.dangerGhost]} onPress={() => { say(null); setCancelling(true); }} accessibilityRole="button" testID="admin-cancel"><Text style={s.dangerGhostText}>Cancel order</Text></TouchableOpacity>
            )}
          </View>
        )}
      </View>
    );
  }

  return ( // A3
    <ScrollView style={s.screen} contentContainerStyle={s.pad} testID={testID}>
      {/* ponytail: "Needs you" (web admin_alarms_v1) is not ported; the mock has no alarms. */}
      {line && <Text style={s.error} accessibilityRole="alert">{line}</Text>}
      <Text style={s.h2} accessibilityRole="header">Live <Text style={s.mono}>{live.length}</Text></Text>
      {live.length === 0 && <Text style={s.metaLine}>No live order right now.</Text>}
      {live.map(row)}
      <Text style={[s.h2, s.gap]} accessibilityRole="header">Done <Text style={s.mono}>{done.length}</Text></Text>
      {done.length === 0 && <Text style={s.metaLine}>Nothing done yet today.</Text>}
      {done.map(row)}
    </ScrollView>
  );
};

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Palette.cream },
  pad: { padding: Spacing.base, paddingBottom: Spacing.xxl },
  head: { flexDirection: "row", alignItems: "center", gap: Spacing.sm, paddingHorizontal: Spacing.sm, paddingVertical: Spacing.md, borderBottomWidth: 1, borderBottomColor: Palette.border },
  back: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  backText: { fontSize: 28, lineHeight: 32, color: Palette.ink },
  h1: { ...Typography.title, color: Palette.ink, flex: 1 },
  meta: { fontFamily: FontFamilies.mono, fontSize: 12, lineHeight: 18, color: Palette.muted, paddingRight: Spacing.sm },
  h2: { ...Typography.titleMedium, color: Palette.ink, marginBottom: Spacing.sm },
  gap: { marginTop: Spacing.lg },
  metaLine: { ...Typography.bodySmall, color: Palette.muted },
  row: { flexDirection: "row", alignItems: "center", minHeight: 64, paddingVertical: Spacing.md, borderBottomWidth: 1, borderBottomColor: Palette.border },
  rowMain: { flex: 1, paddingRight: Spacing.md },
  no: { fontFamily: FontFamilies.mono, fontSize: 12, lineHeight: 18, color: Palette.muted },
  name: { ...Typography.bodyMedium, color: Palette.ink },
  sub: { ...Typography.bodySmall, color: Palette.muted },
  mono: { fontFamily: FontFamilies.mono, fontSize: 13, lineHeight: 20, color: Palette.ink },
  tag: { borderWidth: 1, borderColor: Palette.border, borderRadius: Radius.xs, paddingHorizontal: Spacing.sm, paddingVertical: Spacing.xs, backgroundColor: Palette.surface },
  tagText: { ...Typography.bodySmall, color: Palette.ink },
  tagBad: { borderColor: Palette.error },
  tagBadText: { color: Palette.error },
  slip: { backgroundColor: Palette.surface, borderWidth: 1, borderColor: Palette.border, borderRadius: Radius.sm, padding: Spacing.base },
  slipHead: { flexDirection: "row", justifyContent: "space-between" },
  stampWrap: { alignItems: "flex-start", marginVertical: Spacing.md },
  stamp: { borderWidth: 2, borderColor: Palette.forestGreen, borderRadius: Radius.xs, paddingHorizontal: Spacing.md, paddingVertical: Spacing.xs },
  stampBad: { borderColor: Palette.error },
  stampText: { fontFamily: FontFamilies.mono, fontSize: 14, lineHeight: 20, color: Palette.forestGreen },
  slipLine: { flexDirection: "row", justifyContent: "space-between", gap: Spacing.md, paddingVertical: Spacing.xs },
  slipItem: { ...Typography.bodyMedium, color: Palette.ink, flex: 1 },
  rule: { height: 1, backgroundColor: Palette.border, marginVertical: Spacing.md },
  addr: { fontFamily: FontFamilies.mono, fontSize: 13, lineHeight: 20, color: Palette.ink },
  total: { ...Typography.bodyMedium, color: Palette.ink, fontWeight: "700" },
  totalMono: { fontFamily: FontFamilies.mono, fontSize: 16, lineHeight: 22, color: Palette.ink },
  callRow: { flexDirection: "row", alignItems: "center", minHeight: 64, paddingVertical: Spacing.sm, borderBottomWidth: 1, borderBottomColor: Palette.border },
  callBtn: { minWidth: 64, height: 44, borderWidth: 1, borderColor: Palette.forestGreen, borderRadius: Radius.sm, alignItems: "center", justifyContent: "center", paddingHorizontal: Spacing.md },
  callText: { ...Typography.bodyMedium, color: Palette.forestGreen },
  timeline: { marginTop: Spacing.lg, gap: Spacing.sm },
  step: { flexDirection: "row", alignItems: "center", gap: Spacing.md },
  dot: { width: 12, height: 12, borderRadius: 6, borderWidth: 2, borderColor: Palette.muted, backgroundColor: Palette.surface },
  dotDone: { borderColor: Palette.forestGreen, backgroundColor: Palette.forestGreen },
  dotNow: { borderColor: Palette.forestGreen },
  stepText: { ...Typography.bodyMedium, color: Palette.ink },
  stepTodo: { color: Palette.muted },
  stepNow: { fontWeight: "700" },
  field: { marginTop: Spacing.lg, gap: Spacing.xs },
  fieldLabel: { ...Typography.bodySmall, color: Palette.ink },
  input: { height: 48, borderWidth: 1, borderColor: Palette.muted, borderRadius: Radius.sm, paddingHorizontal: Spacing.md, fontSize: 16, color: Palette.ink, backgroundColor: Palette.surface },
  error: { ...Typography.bodyMedium, color: Palette.error, marginVertical: Spacing.sm },
  bottom: { padding: Spacing.base, paddingBottom: Spacing.base + 24, borderTopWidth: 1, borderTopColor: Palette.border, backgroundColor: Palette.cream },
  big: { height: 56, borderRadius: Radius.sm, alignItems: "center", justifyContent: "center" },
  danger: { backgroundColor: Palette.error },
  dangerText: { ...Typography.bodyMedium, color: Palette.white },
  dangerGhost: { borderWidth: 1, borderColor: Palette.error, backgroundColor: Palette.surface },
  dangerGhostText: { ...Typography.bodyMedium, color: Palette.error },
});
