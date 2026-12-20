// Port of web origin/main:app/src/screens/AdminOrders.tsx (ac13c7ab), boards A3 and A4.
// A3: today's orders, live then done. A4: one order with its slip, the calls, the timeline and a cancel with a reason.
import React, { useCallback, useEffect, useState } from "react";
import { View, Text, Pressable, ScrollView, Linking, Platform, type TextStyle, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { InkButton, InkField, InkIcon, InkInput, InkSlip, InkSlipLine, InkSlipRule, inkType, pageTop, ScrollCue, slipLayout, useInk, type InkTokens } from "@goserve/ui-components";
import { adminLayout } from "./adminLayout";
import type { Order } from "@goserve/domain-models";
import { formatRupees } from "@goserve/shared-utils";
import { apiClient, realtimeBus } from "@goserve/api-client";
import type { RiskChose, StopCode, StopLine } from "@goserve/brain";
import { RiskRow } from "../brain/RiskRow";
import { StopReasonFix } from "../brain/StopReasonFix";
import { CancelReasonRows, cancelThenSave } from "../brain/CancelReasonRows";

import { webStatus, type WebStatus } from "@goserve/domain-models";
export { webStatus, type WebStatus };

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
  /** A6-S14: the open order's shadow risk, a row under the bill. Left out, null or low: no row (nothing reads it yet). */
  risk?: RiskChose | null;
  /** A2-S21: the open cancelled order's stop line and the owner's fix save, at the end of the page. Left out: nothing. No onSave: the words only. */
  stopFix?: { line: StopLine; onSave?(code: StopCode): Promise<void> };
  /** W13: the open order (null when none), so the parent can read its risk and stop line. */
  onShow?: (o: Order | null) => void;
  testID?: string;
}

export const AdminOrders: React.FC<AdminOrdersProps> = ({ onCount, openOrderId = null, onOpenOrder, onError, kitchenName = "GoServe Central Patna", kitchenPhone = null, initialOrders, risk, stopFix, onShow, testID = "admin-orders" }) => {
  const [orders, setOrders] = useState<Order[]>(initialOrders ?? []);
  const [line, setLine] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [reason, setReason] = useState("");
  const [picked, setPicked] = useState<StopCode | null>(null);   // L2: the admin's reason, saved after the cancel
  const say = useCallback((m: string | null) => { setLine(m); onError?.(m); }, [onError]);

  const load = useCallback(async () => {
    // Web listTodayOrders across kitchens (live builds); the stand-in has one list for every kitchen.
    try { setOrders(await apiClient.getAdminOrders()); } catch { say("Could not load the orders. Try again."); }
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
    if (!picked) return say("Pick a reason for the cancel.");
    if (!reason.trim()) return say("Give a reason for the cancel.");
    const err = await cancelThenSave(async () => {
      try { await apiClient.adminCancel(id, reason.trim()); return null; } catch (e) { return apiClient.live && e instanceof Error ? e.message : "Could not cancel the order. Try again."; }
    }, id, apiClient.live ? picked : null, reason.trim());
    if (err) return say(err);
    say(null); setCancelling(false); setReason(""); setPicked(null);
    await load();
  };

  const { tokens } = useInk();
  const insets = useSafeAreaInsets();
  const a = adminLayout(tokens);
  const t = timelineLayout(tokens);
  const money = (r: number) => formatRupees(Math.round(r * 100));   // the native Order holds rupees
  const tag = (st: WebStatus) => {   // web's TAG classes: placed and accepted outlined muted; cancelled outlined red; ready lime; out dark; delivered green; cooking yellow
    const look = st === "placed" || st === "accepted" ? { box: [a.tagOutline, { borderColor: tokens.color.textMuted }], text: { color: tokens.color.textMuted } }
      : st === "cancelled" ? { box: [a.tagOutline, { borderColor: tokens.color.mdError }], text: { color: tokens.color.mdError } }
      : st === "ready" ? { box: [{ backgroundColor: tokens.color.statusReady }], text: {} }
      // story 2010 (web dev ab68460): at Night white on the earth fill was 2.55:1, so the words take the dark ink; Day as before
      : st === "out_for_delivery" ? { box: [{ backgroundColor: tokens.color.statusOutForDelivery }], text: { color: tokens.theme === "night" ? tokens.color.mdOnTertiary : tokens.color.paper } }
      : st === "delivered" ? { box: [{ backgroundColor: tokens.color.statusDelivered }], text: { color: tokens.color.onAction } }
      : { box: [], text: {} };
    return <View style={[a.tag as ViewStyle, ...(look.box as ViewStyle[])]}><Text style={[a.tagText as TextStyle, look.text as TextStyle]}>{staffLabel(st)}</Text></View>;
  };
  const row = (o: Order) => {
    const status = webStatus(o.status)!;
    return (
      <Pressable key={o.id} style={a.orderRow as ViewStyle} onPress={() => onOpenOrder?.(o.id)} accessibilityRole="button" accessibilityLabel={`Open order ${o.displayId}, ${o.customerName || "no name"}`} testID={`admin-order-${o.id}`}>
        <View style={a.orderMain as ViewStyle}>
          <Text style={a.orderNo as TextStyle}>No. {o.displayId} · {hhmm(o.createdAt)}</Text>
          <Text style={a.orderItems as TextStyle}>{o.customerName || "No name"}</Text>
          <Text style={a.orderSub as TextStyle}>{kitchenName} · <Text style={a.orderSubMono as TextStyle}>{money(o.pricing.grandTotal)}</Text></Text>
        </View>
        {tag(status)}
      </Pressable>
    );
  };

  const o = openOrderId ? orders.find((x) => x.id === openOrderId) ?? null : null;
  const st = o ? webStatus(o.status) : null;
  useEffect(() => { onShow?.(o); }, [o?.id, o?.status]);   // eslint-disable-line react-hooks/exhaustive-deps -- a new order or a new status, not each render
  if (o && st) { // A4
    const steps = trackerSteps(st);
    const canCancel = CANCELLABLE.includes(st);
    const call = (who: string, kind: string, phone?: string | null) => (
      <View style={[a.row as ViewStyle, a.rowTall as ViewStyle]}>
        <View style={a.label as ViewStyle}><Text style={a.rowLabel as TextStyle}>{who}</Text><Text style={a.rowSubMono as TextStyle}>{kind}{phone ? ` · ${phone}` : ""}</Text></View>
        {phone ? (
          <Pressable style={t.call as ViewStyle} onPress={() => void Linking.openURL(`tel:${phone}`).catch(() => {})} accessibilityRole="button" accessibilityLabel={`Call ${who}`}>
            <InkIcon name="call" size={20} color={tokens.color.mdPrimary} />
          </Pressable>
        ) : null}
      </View>
    );
    return (
      <View style={a.screen as ViewStyle} testID={testID}>
        <View style={[a.head as ViewStyle, { paddingTop: pageTop(Platform.OS, insets.top) }]}>
          <Pressable style={a.back as ViewStyle} onPress={() => { setCancelling(false); setPicked(null); onOpenOrder?.(null); }} accessibilityRole="button" accessibilityLabel="Back to orders" testID="admin-order-back">
            <InkIcon name="backRound" size={24} color={tokens.color.mdPrimary} />
          </Pressable>
          <Text style={a.h1 as TextStyle} accessibilityRole="header">Order</Text>
          <Text style={a.meta as TextStyle}>No. {o.displayId}</Text>
        </View>
        <ScrollCue testID="order-cue">{(cue) => (
        <ScrollView {...cue} style={a.grow as ViewStyle} contentContainerStyle={{ paddingBottom: 16 }}>
          <InkSlip flat label={`Order ${o.displayId}`} head={kitchenName} headRight="Cash">
            <View style={t.stampRow as ViewStyle}><View style={[t.stamp as ViewStyle, { borderColor: stampInk(tokens, st), backgroundColor: stampFill(tokens, st) }]}><Text style={[t.stampText as TextStyle, { color: stampInk(tokens, st) }]}>{staffLabel(st)}</Text></View></View>
            <View style={{ gap: 8 }}>{o.items.map((i, n) => <InkSlipLine key={n} words={`${i.quantity} × ${i.name}`} figure={money(i.totalItemPrice)} />)}</View>
            <InkSlipRule />
            <Text style={t.addr as TextStyle}>{addressWords(o)}</Text>
            <InkSlipRule />
            <View style={slipLayout(tokens).total as ViewStyle}><Text style={slipLayout(tokens).totalWord as TextStyle}>Cash at door</Text><Text style={slipLayout(tokens).totalFigure as TextStyle}>{money(o.pricing.grandTotal)}</Text></View>
          </InkSlip>
          {risk !== undefined && <RiskRow chose={risk} />}
          <View style={[a.group as ViewStyle, a.pad as ViewStyle]} accessibilityLabel="Call">
            <Text style={a.h2 as TextStyle} accessibilityRole="header">Call</Text>
            {call(o.customerName || "No name", "Customer", o.customerPhone)}
            {call(kitchenName, "Kitchen", kitchenPhone)}
            <View style={[a.row as ViewStyle, a.rowTall as ViewStyle]}>
              <View style={a.label as ViewStyle}><Text style={a.rowLabel as TextStyle}>{o.riderId || o.riderName ? "Rider assigned" : "No rider yet"}</Text><Text style={a.rowSubMono as TextStyle}>Rider</Text></View>
              <Text style={a.rowSubMono as TextStyle}>{o.riderId || o.riderName ? "On the job" : "Not assigned yet"}</Text>
            </View>
          </View>
          {st !== "cancelled" && (
            <View style={a.pad as ViewStyle}>
              <View style={t.box as ViewStyle} accessibilityLabel="Order status">
                {steps.map((step, n) => (
                  <View key={step.status} style={[t.li as ViewStyle, n === steps.length - 1 && { borderBottomWidth: 0 }, step.state === "current" && (t.liNow as ViewStyle)]} accessibilityState={{ selected: step.state === "current" }}>
                    <View style={[t.mark as ViewStyle, step.state === "done" && (t.markDone as ViewStyle), step.state === "current" && (t.markNow as ViewStyle)]} />
                    <Text style={[t.text as TextStyle, step.state === "done" && (t.textDone as TextStyle), step.state === "current" && (t.textNow as TextStyle)]}>{step.label}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}
          {st === "cancelled" && stopFix?.line.orderId === o.id && <StopReasonFix line={stopFix.line} onSave={stopFix.onSave} />}
          {cancelling && (
            <View style={a.pad as ViewStyle}>
              <CancelReasonRows value={picked} onPick={(code, words) => { setPicked(code); setReason(words); }} />
              <InkField label="Reason"><InkInput value={reason} onChangeText={setReason} accessibilityLabel="Reason" testID="admin-cancel-reason" /></InkField>
            </View>
          )}
          {line && <Text style={a.errorNote as TextStyle} accessibilityRole="alert">{line}</Text>}
        </ScrollView>
        )}</ScrollCue>
        {canCancel && (
          <View style={[t.bottom as ViewStyle, { paddingBottom: Math.max(24, insets.bottom) }]}>
            {cancelling
              ? <InkButton variant="danger" label="Confirm cancel" onPress={() => void confirm(o.id)} testID="admin-cancel-confirm" />
              : <InkButton variant="ghostDanger" label="Cancel order" onPress={() => { say(null); setCancelling(true); }} testID="admin-cancel" />}
          </View>
        )}
      </View>
    );
  }

  return ( // A3
    <ScrollCue testID="orders-cue" meets={tokens.color.mdSurface}>{(cue) => (
    <ScrollView {...cue} style={a.grow as ViewStyle} contentContainerStyle={a.orders as ViewStyle} testID={testID}>
      {/* ponytail: "Needs you" (web admin_alarms_v1) is not ported; the mock has no alarms. */}
      {line && <Text style={a.errorNote as TextStyle} accessibilityRole="alert">{line}</Text>}
      <View style={a.group as ViewStyle} accessibilityLabel="Live">
        <View style={{ flexDirection: "row" }} accessibilityRole="header"><Text style={a.h2 as TextStyle}>Live </Text><Text style={[a.h2 as TextStyle, a.h2Count as TextStyle]}>{live.length}</Text></View>
        {live.length === 0 && <Text style={a.metaText as TextStyle}>No live order right now.</Text>}
        {live.map(row)}
      </View>
      <View style={a.group as ViewStyle} accessibilityLabel="Done">
        <View style={{ flexDirection: "row" }} accessibilityRole="header"><Text style={a.h2 as TextStyle}>Done </Text><Text style={[a.h2 as TextStyle, a.h2Count as TextStyle]}>{done.length}</Text></View>
        {done.length === 0 && <Text style={a.metaText as TextStyle}>Nothing done yet today.</Text>}
        {done.map(row)}
      </View>
    </ScrollView>
    )}</ScrollCue>
  );
};

const stampInk = ({ color }: InkTokens, st: WebStatus) => st === "preparing" || st === "ready" ? color.mdOnTertiary : st === "placed" ? color.statusPlaced : st === "accepted" ? color.statusAccepted : st === "out_for_delivery" ? color.statusOutForDelivery : st === "delivered" ? color.statusDelivered : color.mdError;
const stampFill = ({ color }: InkTokens, st: WebStatus) => (st === "preparing" ? color.statusCooking : st === "ready" ? color.statusReady : "transparent");

/** Web's one-order parts (ui.css 62, 72, 83 to 92, 170, 299). */
export const timelineLayout = ({ color, size, shadow }: InkTokens) =>
  ({
    stampRow: { alignItems: "center", paddingTop: 10, paddingBottom: 4 },
    stamp: { paddingVertical: 8, paddingHorizontal: 16, borderWidth: 3, transform: [{ rotate: "-6deg" }] },
    stampText: { ...inkType("display", 800, 34, 34), letterSpacing: 2.04 },
    addr: { ...inkType("mono", 400, 14, 20.3), color: color.mdOnSurface },
    call: { width: 44, height: 44, borderRadius: size.radiusS, borderWidth: 1, borderColor: color.mdOutline, alignItems: "center", justifyContent: "center" },
    // .ui-timeline: 16 above and below, a 1 px box with 6 corners on the field paper; rows 10 and 14 inside, 12 to the mark, a line between
    box: { marginVertical: 16, borderWidth: 1, borderColor: color.mdOutlineVariant, borderRadius: size.radiusS, backgroundColor: color.mdSurface, overflow: "hidden" },
    li: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10, paddingHorizontal: 14, borderBottomWidth: 1, borderBottomColor: color.mdOutlineVariant },
    liNow: { backgroundColor: color.raised },
    mark: { width: 18, height: 18, borderWidth: 1, borderColor: color.mdOutlineVariant, borderRadius: 3 },
    markDone: { backgroundColor: color.mdSurfaceVariant, borderColor: color.mdPrimary },
    markNow: { backgroundColor: color.mdPrimary, borderColor: color.mdPrimary },
    text: { ...inkType("body", 400, 16, 23.2), color: color.textMuted },
    textDone: { ...inkType("body", 500, 16, 23.2), color: color.mdOnSurface },
    textNow: { ...inkType("body", 600, 16, 23.2), color: color.mdOnSurface },
    bottom: { gap: 8, paddingTop: 12, paddingHorizontal: size.gutter, borderTopWidth: 1, borderTopColor: color.mdOutlineVariant, backgroundColor: color.mdBackground, boxShadow: [...shadow.elevUp] },
  }) as const;
