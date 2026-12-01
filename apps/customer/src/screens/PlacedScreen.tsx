// "Your order": port of web origin/main:app/src/screens/PlacedScreen.tsx (ac13c7ab).
// The slip with its stamp and the minutes, the rider row, the three-row tracker, the address, the rider line,
// the declined words, the delivery code, and the bottom buttons, one per line. The order comes in by props.
// Owner rules that win over web: minutes only (no clock for the future), the number never goes up, no km.
import React, { useEffect, useRef, useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Linking } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Palette, Radius, Spacing, Typography, FontFamilies, Elevation } from "@goserve/design-system";
import { GoIcon, TornTop } from "@goserve/ui-components";
import type { Order } from "@goserve/domain-models";
import { formatCurrencyINR } from "@goserve/shared-utils";
import { apiClient } from "@goserve/api-client";
import { CancelSheet } from "./CancelSheet";

export interface PlacedScreenProps {
  order?: Order | null;
  kitchenName?: string;
  kitchenPhone?: string | null;
  supportPhone?: string | null;
  backLabel?: string;                 // an order opened from History says "Back to History"
  times?: Record<string, string>;     // when each step happened (web status to ISO time); a step with no entry shows no time
  dropCode?: string | null;           // the delivery code, shown only while the order is on the way
  online?: boolean;
  onBackToHome?: () => void;          // the chevron
  onMenu?: () => void;                // "Order something else" on a declined order
  onFeedback?: () => void;            // "Share feedback" on a finished order
}

type WebStatus = "placed" | "accepted" | "preparing" | "ready" | "out_for_delivery" | "delivered" | "cancelled";
const WEB: Record<Order["status"], WebStatus> = {
  created: "placed", payment_pending: "placed", payment_failed: "placed", confirmed: "placed",
  kitchen_accepted: "accepted", preparing: "preparing",
  ready_for_pickup: "ready", rider_assigned: "ready",
  out_for_delivery: "out_for_delivery", arriving: "out_for_delivery",
  delivered: "delivered", cancelled: "cancelled",
};
export const webStatus = (s: Order["status"]): WebStatus => WEB[s] ?? "placed";

// Web lib/kitchen.ts: one label map; the tracker says the customer's words for two steps.
const FLOW: WebStatus[] = ["placed", "accepted", "preparing", "ready", "out_for_delivery", "delivered"];
const LABELS: Record<WebStatus, string> = { placed: "Placed", accepted: "Accepted", preparing: "Cooking", ready: "Ready", out_for_delivery: "On the way", delivered: "Delivered", cancelled: "Cancelled" };
const STEP_WORDS: Partial<Record<WebStatus, string>> = { ready: "Ready, rider picks up", delivered: "Delivered" };
const ROWS = 3;

// Web lib/clock.ts: every time reads h:mm am/pm, lower case ("8:12 pm").
const clock12 = (d: Date) => `${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, "0")} ${d.getHours() < 12 ? "am" : "pm"}`;

// Web lib/riderName.ts: first name up to 12 letters, else initials with dots; nothing gives "Your rider".
export const riderShortName = (name?: string | null): string => {
  const words = (name ?? "").trim().split(/\s+/).filter(Boolean);
  if (!words.length || words.join(" ") === "Your rider") return "Your rider";
  if ([...words[0]].length <= 12) return words[0];
  return words.map((w) => [...w][0] + ".").join("");
};

export type EtaView = { kind: "working" } | { kind: "time"; min: number; line: string };
// Web lib/eta.ts (etaView + holdView in one). The number counts down, never under 1, and never goes above `last`,
// the last minute this order showed. While it is held, the line under it says who the order waits on.
// ponytail: the minutes come from the order's own estimatedDeliveryTime; web reads eta_lo_min and eta_floor_min from the server (order_tracking). Wire those when the native API has them.
export const etaView = (estimatedAt: string | undefined, now: number, status: WebStatus, last?: number): EtaView => {
  const due = estimatedAt ? Date.parse(estimatedAt) : NaN;
  if (isNaN(due)) return { kind: "working" };
  const raw = Math.ceil((due - now) / 60_000);
  const min = Math.max(1, raw);
  const held = raw < 1 || (last !== undefined && min > last);
  const waiting = status === "ready" || status === "out_for_delivery" ? "Waiting on the rider" : "Waiting on the kitchen";
  return { kind: "time", min: last !== undefined ? Math.min(min, last) : min, line: held ? waiting : "On time" };
};

// The mock API writes the estimate as words ("14 mins"), counted from the order's start; a real API sends a time.
export const dueAt = (o: Pick<Order, "createdAt" | "estimatedDeliveryTime">): string | undefined => {
  const m = /^(\d+)\s*min/.exec(o.estimatedDeliveryTime ?? "");
  return m ? new Date(Date.parse(o.createdAt) + Number(m[1]) * 60_000).toISOString() : o.estimatedDeliveryTime;
};

// Web lib/kitchen.ts cancelKind, the old-row rule: no words is the customer's own cancel, a code is the rider's ("refused_at_door"), any other words are the kitchen's.
// ponytail: the native order has no cancelled_by, so GoServe's own cancel reads as "Declined" too. Add the field, then port web's "Cancelled" page.
export const declinedReason = (o: Pick<Order, "status" | "cancellationReason">): string | null => {
  const why = o.cancellationReason?.trim();
  return o.status === "cancelled" && why && !/^[a-z_]+$/.test(why) ? why : null;
};

// Web lib/riderMap.ts riderLink: Google Maps, the route from the rider to the order's pin.
const riderLink = (o: Order): string | null => {
  const r = o.riderLocation;
  const you = o.address?.location;
  if (!r) return null;
  return you
    ? `https://www.google.com/maps/dir/?api=1&origin=${r.latitude},${r.longitude}&destination=${you.latitude},${you.longitude}&travelmode=two-wheeler`
    : `https://www.google.com/maps/search/?api=1&query=${r.latitude},${r.longitude}`;
};

const plain = (n: number) => formatCurrencyINR(n).replace("₹", "");
const open = (url: string) => { Linking.openURL(url).catch(() => {}); };

export const PlacedScreen: React.FC<PlacedScreenProps> = ({
  order: given, kitchenName = "", kitchenPhone, supportPhone, backLabel, times, dropCode, online = true, onBackToHome, onMenu, onFeedback,
}) => {
  const insets = useSafeAreaInsets();
  // The newest copy of this order: the one pushed by the server, else the one given.
  const [pushed, setPushed] = useState<Order | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [askCancel, setAskCancel] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lastShown = useRef<{ id?: string; min?: number }>({});
  const id = given?.id;

  useEffect(() => {
    if (!id) return;
    return apiClient.subscribeToOrder(id, (o) => setPushed({ ...o }));
  }, [id]);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 10_000);
    return () => clearInterval(t);
  }, []);

  const order = pushed && pushed.id === id ? pushed : given;
  const header = (title: string, live: React.ReactNode = null) => (
    <View style={[s.head, { paddingTop: Math.max(insets.top, Spacing.base) + Spacing.sm }]}>
      <TouchableOpacity style={s.back} onPress={onBackToHome} accessibilityRole="button" accessibilityLabel={backLabel ?? "Back to menu"} testID="placed-back-button">
        <GoIcon.Back size={20} color={Palette.ink} />
      </TouchableOpacity>
      <Text style={s.h1} accessibilityRole="header">{title}</Text>
      {live}
      {supportPhone ? <TouchableOpacity onPress={() => open(`tel:${supportPhone}`)} accessibilityRole="link"><Text style={s.help}>Help</Text></TouchableOpacity> : null}
    </View>
  );
  // ponytail: no order to show (a deep link with nothing placed). Web never opens this page without one, so only the header shows.
  if (!order) return <View style={s.screen} testID="placed-screen">{header("Your order")}</View>;

  const status = webStatus(order.status);
  const atDoor = order.status === "arriving";
  const delivered = status === "delivered";
  const cancelled = status === "cancelled";
  const why = declinedReason(order);
  const declined = why !== null;
  const gone = cancelled && !declined;   // the customer's own cancel; a declined order keeps its own page
  const early = status === "placed" || status === "accepted";

  if (lastShown.current.id !== order.id) lastShown.current = { id: order.id };
  const view = etaView(dueAt(order), now, status, lastShown.current.min);
  if (view.kind === "time") lastShown.current.min = view.min;

  const placed = new Date(order.createdAt);
  const cancelledAt = times?.cancelled;
  const doorAt = order.actualDeliveryTime ?? times?.delivered;
  const lines = order.items.map((i) => ({ name: i.name, qty: i.quantity, price: i.totalItemPrice }));
  const p = order.pricing;
  // Web AdjustLines: a line shows only when its amount is above zero, so the lines add up to the total.
  // Platform fee and Tip are not on web; the native bill has them, and a list and its total must agree.
  const adjust: [string, number, boolean][] = [
    ["Packaging", p.packagingFee, false], ["Delivery", p.deliveryFee, false], ["Platform fee", p.platformFee, false],
    ["Tax", p.gstAmount, false], ["Tip", p.tipAmount, false], ["Discount", p.discountAmount, true],
  ];
  // ponytail: native takes money at the door only (BillScreen: cash or UPI at the door), so web's online lines
  // ("Paid online", "To pay online", "Coming back to you") and its pay box are not here. Add them with online pay.
  const totalLabel = cancelled ? "Nothing to pay"
    : !delivered ? "To pay at door"
    : order.paymentMethod === "cod" ? "Cash paid"
    : order.paymentMethod === "upi_intent" ? "Paid by UPI at the door"
    : "Paid at the door";

  const riderPhone = (status === "out_for_delivery" || status === "ready" ? order.riderPhone : null) || null;
  const mapUrl = status === "out_for_delivery" ? riderLink(order) : null;
  const code = status === "out_for_delivery" && dropCode && /^\d{4,6}$/.test(dropCode) ? dropCode : null;

  const at = FLOW.indexOf(status);
  const start = Math.max(0, Math.min(at - Math.floor(ROWS / 2), FLOW.length - ROWS));
  const stepWord = (x: WebStatus) => (atDoor && x === "out_for_delivery" ? "Rider at your door" : STEP_WORDS[x] ?? LABELS[x]);

  const yesCancel = async () => {
    setAskCancel(false);
    setCancelling(true);
    setError(null);
    try { await apiClient.cancelOrder(order.id); }
    catch { setError("Could not reach GoServe. Check your connection and try again."); }
    setCancelling(false);
  };

  const btn = (label: string, onPress: (() => void) | undefined, kind: "ghost" | "danger" | "main", extra?: { disabled?: boolean; testID?: string }) => (
    <TouchableOpacity key={label} style={[s.btn, kind === "main" ? s.btnMain : kind === "danger" ? s.btnDanger : s.btnGhost, extra?.disabled && s.btnOff]}
      onPress={onPress} disabled={extra?.disabled} accessibilityRole="button" testID={extra?.testID}>
      <Text style={[s.btnText, { color: kind === "main" ? Palette.white : kind === "danger" ? Palette.error : Palette.forestGreen }]}>{label}</Text>
    </TouchableOpacity>
  );
  // Web story 1572: one button per line, full width. The main button is last.
  const buttons = [
    early && btn("Cancel order", () => setAskCancel(true), "danger", { disabled: cancelling, testID: "cancel-order-button" }),
    riderPhone && btn("Call the rider", () => open(`tel:${riderPhone}`), "ghost", { testID: "call-rider-button" }),
    !riderPhone && kitchenPhone && (early || status === "preparing" || declined) && !gone && btn("Call the kitchen", () => open(`tel:${kitchenPhone}`), "ghost"),
    declined && btn("Order something else", onMenu ?? onBackToHome, "main"),
    (delivered || gone) && supportPhone && btn("Call support", () => open(`tel:${supportPhone}`), "ghost"),
    (delivered || gone) && btn("Share feedback", onFeedback, "main"),
  ].filter(Boolean);

  const title = status === "placed" ? "Order placed" : declined ? "Declined" : "Your order";
  const live = !delivered && !cancelled && status !== "placed"
    ? online
      ? <View style={s.live}><View style={s.liveDot} /><Text style={s.meta}>Live</Text></View>
      : <Text style={s.meta}>Offline</Text>
    : null;

  return (
    <View style={s.screen} testID="placed-screen">
      {header(title, live)}
      <ScrollView style={s.fill} contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        {!online && <Text style={s.offline} accessibilityRole="alert">No connection. This page shows your last update and catches up when you are back online.</Text>}

        <View style={s.slip} accessibilityLabel={delivered ? "Order, delivered" : "Order"}>
          <TornTop style={s.torn} fillColor={Palette.paper} strokeColor={Palette.border} />
          <View style={s.slipHead}>
            <Text style={s.slipHeadText}>{[kitchenName, order.address?.pincode].filter(Boolean).join(" · ")}</Text>
            <Text style={s.slipHeadText}>
              {delivered || gone ? `${placed.toLocaleDateString("en-GB", { day: "numeric", month: "short" })} ${clock12(placed)} · ` : ""}No. {order.displayId}
            </Text>
          </View>
          <View style={s.stampRow}>
            <View style={[s.stamp, cancelled && { borderColor: Palette.error }]}>
              <Text style={[s.stampText, cancelled && { color: Palette.error }]}>{declined ? "Declined" : LABELS[status]}</Text>
            </View>
          </View>
          {!cancelled && !delivered && view.kind === "time" && (
            <>
              <Text style={s.etaBig}>{view.min} min</Text>
              <View style={s.etaLine} accessibilityRole="alert">
                {view.line !== "On time" && <View style={s.pause}><View style={s.pauseBar} /><View style={s.pauseBar} /></View>}
                <Text style={[s.clock, view.line !== "On time" && s.wait]}>{view.line}</Text>
              </View>
            </>
          )}
          {!cancelled && !delivered && view.kind === "working" && <Text style={s.clock}>Working out the time</Text>}
          {gone && cancelledAt ? <Text style={s.clock}>Cancelled at <Text style={s.bold}>{clock12(new Date(cancelledAt))}</Text></Text> : null}
          {delivered && doorAt ? <Text style={s.clock}>At your door <Text style={s.bold}>{clock12(new Date(doorAt))}</Text></Text> : null}
          <View style={s.rule} />
          <View style={s.lines}>
            {lines.map((l, i) => (
              <View key={i} style={s.line}><Text style={s.lineName}>{l.qty} × {l.name}</Text><Text style={s.lineAmt}>{plain(l.price)}</Text></View>
            ))}
            {!(p.deliveryFee > 0) && <View style={s.line}><Text style={s.lineName}>Delivery</Text><Text style={s.lineAmt}>Free</Text></View>}
            {adjust.map(([label, n, minus]) => n > 0 && (
              <View key={label} style={s.line}><Text style={s.lineName}>{label}</Text><Text style={s.lineAmt}>{minus ? "−" : ""}{plain(n)}</Text></View>
            ))}
          </View>
          <View style={s.rule} />
          <View style={s.line}>
            <Text style={s.totalLabel}>{totalLabel}</Text>
            <Text style={s.totalAmt}>{formatCurrencyINR(cancelled ? 0 : p.grandTotal)}</Text>
          </View>
        </View>

        {mapUrl && (
          <TouchableOpacity style={s.riderRow} onPress={() => open(mapUrl)} accessibilityRole="link" accessibilityLabel="See the rider on Google Maps" testID="rider-map-row">
            <GoIcon.Map size={22} color={Palette.forestGreen} />
            {/* ponytail: web's second line ("updated 10 sec ago", "Last seen ...") needs the time of the rider's last ping; the native order has none. */}
            <Text style={s.riderRowTitle}>See your rider on the map</Text>
            <GoIcon.ChevronRight size={20} color={Palette.ink} />
          </TouchableOpacity>
        )}

        {!cancelled && !delivered && (
          // ponytail: web slides the list behind a three-row window; here the three rows are simply swapped. Animate if the jump reads badly on a phone.
          <View style={s.timeline} accessibilityLabel="Order progress">
            {FLOW.slice(start, start + ROWS).map((x, n) => {
              const i = start + n;
              const right = i === at ? "Now" : i < at && times?.[x] ? clock12(new Date(times[x])) : null;
              return (
                <View key={x} style={s.step}>
                  <View style={[s.dot, i < at && s.dotDone, i === at && s.dotNow]} />
                  <Text style={[s.stepText, i === at && s.bold, i > at && { color: Palette.muted }]}>{stepWord(x)}</Text>
                  {right ? <Text style={s.stepRight}>{right}</Text> : null}
                </View>
              );
            })}
          </View>
        )}

        {!delivered && !cancelled && order.address ? (
          <Text style={s.addr}>{[order.address.houseNumber, order.address.streetName, order.address.city].filter((part, i, all) => part && !all.slice(0, i).some((x) => x?.includes(part))).join(", ")}</Text>
        ) : null}

        {order.riderName && status !== "placed" && status !== "accepted" && status !== "preparing" && !cancelled && !delivered && !mapUrl ? (
          <View style={s.notice} testID="rider-card">
            <Text style={s.noticeText} numberOfLines={1}><Text style={s.bold}>{riderShortName(order.riderName)}</Text> {atDoor ? "is at your door." : "is bringing your order."}</Text>
          </View>
        ) : null}

        {declined && (
          <>
            <View style={s.declined} accessibilityRole="alert">
              <Text style={[s.noticeText, s.bold]}>{kitchenName || "The kitchen"} could not take this order.</Text>
              <Text style={s.noticeText}>“{why}”</Text>
              {/* ponytail: web's "Declined 8:12 pm · N min after you ordered" needs the time of the cancel; shown only when `times.cancelled` is given. */}
              {cancelledAt ? <Text style={s.declinedWhen}>Declined {clock12(new Date(cancelledAt))} · {Math.max(0, Math.round((Date.parse(cancelledAt) - placed.getTime()) / 60_000))} min after you ordered</Text> : null}
            </View>
            <Text style={s.metaLine}>Nothing was charged.</Text>
          </>
        )}

        {code && (
          <View style={s.dropcode} testID="delivery-code">
            <View style={s.fill}>
              <Text style={s.dropTitle} accessibilityRole="header">Delivery code</Text>
              <Text style={s.metaLine}>Tell it to the rider when the food is in your hands.</Text>
            </View>
            <Text style={s.dropDigits}>{code}</Text>
          </View>
        )}

        {error ? <Text style={s.error} accessibilityRole="alert">{error}</Text> : null}
      </ScrollView>

      {/* The bottom part is cut from the page by one flat line across the full width. */}
      {buttons.length > 0 && <View style={[s.bottom, { paddingBottom: Math.max(insets.bottom, 0) + Spacing.lg }]}>{buttons}</View>}

      <CancelSheet
        visible={early && askCancel}
        lines={lines}
        kitchenName={kitchenName || "the kitchen"}
        paidOnline={false /* ponytail: money is taken at the door only; no online pay in native yet */}
        onKeep={() => setAskCancel(false)}
        onYes={yesCancel}
      />
    </View>
  );
};

const mono = { fontFamily: FontFamilies.mono, fontSize: 12, lineHeight: 18 } as const;
const card = { backgroundColor: Palette.surface, borderWidth: 1, borderColor: Palette.border, borderRadius: Radius.sm, padding: Spacing.md } as const;

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Palette.cream },
  fill: { flex: 1 },
  head: { flexDirection: "row", alignItems: "center", gap: Spacing.sm, paddingHorizontal: Spacing.md, paddingBottom: Spacing.sm, borderBottomWidth: 1, borderBottomColor: Palette.border },
  back: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  h1: { flex: 1, ...Typography.title, color: Palette.ink },
  live: { flexDirection: "row", alignItems: "center", gap: Spacing.xs },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: Palette.forestGreen },
  meta: { ...mono, color: Palette.forestGreen },
  help: { ...Typography.bodyMedium, color: Palette.forestGreen, textDecorationLine: "underline", paddingHorizontal: Spacing.sm },
  scroll: { padding: Spacing.base, gap: Spacing.md },
  offline: { ...Typography.bodyMedium, color: Palette.ink, ...card },

  slip: { backgroundColor: Palette.paper, borderWidth: 1, borderTopWidth: 0, borderColor: Palette.border, borderBottomLeftRadius: Radius.sm, borderBottomRightRadius: Radius.sm, padding: Spacing.base, marginTop: 10, ...Elevation.card },
  torn: { position: "absolute", top: -9.5, left: -1, right: -1, height: 10 },
  slipHead: { flexDirection: "row", justifyContent: "space-between", gap: Spacing.sm },
  slipHeadText: { ...mono, color: Palette.muted, flexShrink: 1 },
  stampRow: { alignItems: "center", marginTop: Spacing.md },
  stamp: { borderWidth: 2, borderColor: Palette.forestGreen, borderRadius: Radius.xs, paddingHorizontal: Spacing.md, paddingVertical: Spacing.xs, transform: [{ rotate: "-2deg" }] },
  stampText: { fontFamily: FontFamilies.mono, fontSize: 13, letterSpacing: 1, textTransform: "uppercase", color: Palette.forestGreen },
  etaBig: { fontFamily: FontFamilies.display, fontSize: 44, lineHeight: 52, color: Palette.ink, textAlign: "center", marginTop: Spacing.md },
  etaLine: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: Spacing.xs },
  pause: { flexDirection: "row", gap: 3 },
  pauseBar: { width: 3, height: 12, borderRadius: 1, backgroundColor: Palette.statusCooking },
  clock: { ...mono, fontSize: 13, color: Palette.muted, textAlign: "center", marginTop: Spacing.xs },
  wait: { color: Palette.statusCooking },
  bold: { fontFamily: FontFamilies.bodyBold, color: Palette.ink },
  rule: { height: 1, backgroundColor: Palette.border, marginVertical: Spacing.md },
  lines: { gap: Spacing.sm },
  line: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: Spacing.md },
  lineName: { flex: 1, ...Typography.bodyMedium, color: Palette.ink },
  lineAmt: { fontFamily: FontFamilies.mono, fontSize: 14, color: Palette.ink },
  totalLabel: { flex: 1, fontFamily: FontFamilies.bodyBold, fontSize: 15, lineHeight: 22, color: Palette.ink },
  totalAmt: { fontFamily: FontFamilies.mono, fontSize: 18, color: Palette.ink },

  riderRow: { ...card, flexDirection: "row", alignItems: "center", gap: Spacing.md, minHeight: 56 },
  riderRowTitle: { flex: 1, ...Typography.bodyMedium, color: Palette.ink },
  timeline: { ...card, gap: Spacing.md },
  step: { flexDirection: "row", alignItems: "center", gap: Spacing.md },
  dot: { width: 10, height: 10, borderRadius: 5, borderWidth: 1, borderColor: Palette.muted },
  dotDone: { backgroundColor: Palette.forestGreen, borderColor: Palette.forestGreen },
  dotNow: { backgroundColor: Palette.statusCooking, borderColor: Palette.statusCooking },
  stepText: { flex: 1, ...Typography.bodyMedium, color: Palette.ink },
  stepRight: { ...mono, color: Palette.muted },
  addr: { ...mono, color: Palette.ink },
  notice: { ...card },
  noticeText: { ...Typography.bodyMedium, color: Palette.ink },
  declined: { ...card, gap: Spacing.xs, borderColor: Palette.error },
  declinedWhen: { ...mono, color: Palette.muted },
  metaLine: { ...Typography.bodySmall, color: Palette.muted },
  dropcode: { ...card, flexDirection: "row", alignItems: "center", gap: Spacing.md },
  dropTitle: { ...Typography.headline, color: Palette.ink },
  dropDigits: { fontFamily: FontFamilies.mono, fontSize: 28, letterSpacing: 4, color: Palette.ink },
  error: { ...Typography.bodyMedium, color: Palette.error },

  bottom: { borderTopWidth: 1, borderTopColor: Palette.border, backgroundColor: Palette.cream, paddingHorizontal: Spacing.base, paddingTop: Spacing.md, gap: Spacing.sm },
  btn: { height: 56, borderRadius: Radius.sm, alignItems: "center", justifyContent: "center", borderWidth: 1 },
  btnMain: { backgroundColor: Palette.forestGreen, borderColor: Palette.forestGreen },
  btnGhost: { backgroundColor: Palette.surface, borderColor: Palette.forestGreen },
  btnDanger: { backgroundColor: Palette.surface, borderColor: Palette.error },
  btnOff: { opacity: 0.5 },
  btnText: { ...Typography.bodyMedium },
});
