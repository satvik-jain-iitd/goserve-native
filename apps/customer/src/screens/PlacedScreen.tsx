// "Your order": port of web origin/main:app/src/screens/PlacedScreen.tsx, parity pass 1 (states eta-working, eta-big,
// eta-late, cancelled, declined and tracker-rider-row at 62d2cf4, measured as a phone draws them).
// The slip with its stamp and the minutes, the rider row, the three-row tracker, the address, the rider line,
// the declined words, the delivery code, and the bottom buttons, one per line. The order comes in by props.
// Owner rules that win over web: minutes only (no clock for the future), the number never goes up, no km.
import React, { useEffect, useRef, useState } from "react";
import { View, Text, ScrollView, Pressable, Linking, Animated, Easing, Platform, type TextStyle, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { InkButton, InkHead, InkIcon, InkSlip, ScrollCue, InkSlipLine, InkSlipRule, inkType, sheetFoot, slipLayout, useInk, useInkMotion, type InkTokens } from "@goserve/ui-components";
import type { Order } from "@goserve/domain-models";
import { formatAmountINR, formatCurrencyINR } from "@goserve/shared-utils";
import { apiClient, liveCodes, liveOrders, type liveBrain } from "@goserve/api-client";
import { CancelSheet } from "./CancelSheet";
import { keepRider } from "../lib/riderCard";
import { RateCardLive, type RateDeps } from "../brain/RateCardLive";
import { PackPhotoCard } from "../brain/PackPhotoCard";
import { CancelReasonAsk } from "../brain/CancelReasonRows";

export interface PlacedScreenProps {
  initialAskCancel?: boolean;         // the Cancel order sheet is open (the preview of state cancel-sheet)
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
  eta?: liveOrders.Eta | null;        // the server's minutes (live): given, even as null, they are used; left out, the order's own estimate is
  rate?: RateDeps;
  packPhotos?: liveBrain.PackPhotoView[] | null;
  askWhy?: { save?: typeof liveBrain.saveStopReason };   // A2-S18: "Why did you cancel?" on the customer's own cancelled order, at the end. Left out: no ask   // 12-S14: the packed bag, at the end under the slip. Left out, null or none: nothing drawn                    // A5-S27: "How was it?" under the slip of a delivered order. Left out: no card (the live app is unchanged until App passes it)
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
// This one is the stand-in's: it counts from the order's own estimatedDeliveryTime. With the `eta` prop the screen uses serverEtaView.
export const etaView = (estimatedAt: string | undefined, now: number, status: WebStatus, last?: number): EtaView => {
  const due = estimatedAt ? Date.parse(estimatedAt) : NaN;
  if (isNaN(due)) return { kind: "working" };
  const raw = Math.ceil((due - now) / 60_000);
  const min = Math.max(1, raw);
  const held = raw < 1 || (last !== undefined && min > last);
  const waiting = status === "ready" || status === "out_for_delivery" ? "Waiting on the rider" : "Waiting on the kitchen";
  return { kind: "time", min: last !== undefined ? Math.min(min, last) : min, line: held ? waiting : "On time" };
};

// FND-0178: the server's minutes (order_tracking), web lib/eta.ts at d7bd1305: etaView, then holdView with `last`. Never a number
// the server did not give. The number counts down between answers and stops at 1. With a floor it stays at or above it and never
// above the server's lo; the line names the wait while the floor holds it (an older row with no floor: while it is late).
export const serverEtaView = (eta: liveOrders.Eta | null | undefined, now: number, status: WebStatus, last?: number): EtaView => {
  if (!eta || eta.lo === null) return { kind: "working" };
  const raw = Math.ceil(eta.lo - (now - new Date(eta.at).getTime()) / 60_000);
  const waiting = status === "ready" || status === "out_for_delivery" ? "Waiting on the rider" : "Waiting on the kitchen";
  const view: EtaView = eta.floor == null
    ? { kind: "time", min: Math.max(1, raw), line: eta.late ? waiting : "On time" }
    : { kind: "time", min: Math.max(1, Math.min(eta.lo, Math.max(eta.floor, raw))), line: raw < eta.floor ? waiting : "On time" };
  return last === undefined || view.min <= last ? view : { kind: "time", min: last, line: waiting };   // web holdView
};

// The mock API writes the estimate as words ("14 mins"), counted from the order's start; a real API sends a time.
export const dueAt = (o: Pick<Order, "createdAt" | "estimatedDeliveryTime">): string | undefined => {
  const m = /^(\d+)\s*min/.exec(o.estimatedDeliveryTime ?? "");
  return m ? new Date(Date.parse(o.createdAt) + Number(m[1]) * 60_000).toISOString() : o.estimatedDeliveryTime;
};

/** S24b, web lib/kitchen.ts 29-36 (d7bd130) cancelKind: who cancelled, from cancelled_by. A row from before the column is read
 *  from its words: none, or the old customer text, is the customer's; the rider's code is the rider's; any other words are the kitchen's. */
export type CancelKind = "customer" | "declined" | "rider" | null;
export const cancelKind = (o: Pick<Order, "status" | "cancelledBy" | "cancellationReason">): CancelKind => {
  if (o.status !== "cancelled") return null;
  if (o.cancelledBy === "customer") return "customer";
  if (o.cancelledBy === "kitchen" || o.cancelledBy === "admin") return "declined";
  if (o.cancelledBy === "rider") return "rider";
  const why = o.cancellationReason?.trim();
  return !why || why === "cancelled by customer" ? "customer" : why === "refused_at_door" ? "rider" : "declined";
};
/** The declined page's words (web App.tsx 1316: reason, or empty); null when the order was not declined. */
export const declinedReason = (o: Pick<Order, "status" | "cancelledBy" | "cancellationReason">): string | null =>
  cancelKind(o) === "declined" ? o.cancellationReason ?? "" : null;

// Web lib/riderMap.ts riderLink: Google Maps, the route from the rider to the order's pin.
const riderLink = (o: Order): string | null => {
  const r = o.riderLocation;
  const you = o.address?.location;
  if (!r) return null;
  return you
    ? `https://www.google.com/maps/dir/?api=1&origin=${r.latitude},${r.longitude}&destination=${you.latitude},${you.longitude}&travelmode=two-wheeler`
    : `https://www.google.com/maps/search/?api=1&query=${r.latitude},${r.longitude}`;
};

const plain = (n: number) => formatAmountINR(n);
const STAMP_KIND: Record<WebStatus, "placed" | "accepted" | "cooking" | "ready" | "out" | "delivered" | "cancelled"> = { placed: "placed", accepted: "accepted", preparing: "cooking", ready: "ready", out_for_delivery: "out", delivered: "delivered", cancelled: "cancelled" };

/** Web's order page numbers (ui.css 62 to 92, 293 to 301, 632 to 635, 803 to 808, 822 to 825, 1081 to 1083, 1109, 1137 to 1141; app.css .notice). */
export const placedLayout = ({ color, size, shadow }: InkTokens) =>
  ({
    screen: { flex: 1, backgroundColor: color.mdBackground },
    // the head's Live mark: DM Mono 12, muted, after an 8 dot in the action colour, 6 apart
    live: { flexDirection: "row", alignItems: "center", gap: 6 },
    liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: color.mdPrimary },
    meta: { ...inkType("mono", 400, 12, 17.4), color: color.textMuted },
    help: { minWidth: size.tap, minHeight: size.tap, alignItems: "center", justifyContent: "center" },
    helpText: { ...inkType("body", 400, 16, 23.2), color: color.mdPrimary, textDecorationLine: "underline" },
    offline: { marginTop: 12, paddingVertical: 10, paddingHorizontal: size.gutter, ...inkType("body", 400, 14, 20.3), backgroundColor: color.mdSurfaceVariant, color: color.mdOnSurface, borderBottomWidth: 1, borderBottomColor: color.mdOutlineVariant },
    // .ui-slip-stamp: 10 above, 4 under, centred; .ui-stamp: 8 and 16 inside, a 3 px line, square, Bricolage 800 34 / 34, spacing 2.04, turned -6 degrees
    stampRow: { alignItems: "center", paddingTop: 10, paddingBottom: 4 },
    stamp: { paddingVertical: 8, paddingHorizontal: 16, borderWidth: 3, transform: [{ rotate: "-6deg" }] },
    stampText: { ...inkType("display", 800, 34, 34), letterSpacing: 2.04 },
    // .ui-eta-big: 10 above, Bricolage 800 48 / 48, the action colour; .ui-clock: DM Mono 14 / 20.3, centred
    etaBig: { marginTop: 10, ...inkType("display", 800, 48, 48), letterSpacing: -0.96, color: color.mdPrimary, textAlign: "center" },
    etaLine: { minHeight: 24, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 },
    clock: { ...inkType("mono", 400, 14, 20.3), color: color.mdOnSurface, textAlign: "center" },
    // .ui-clock b: DM Mono 500 22 on the page's 1.45 line; the line holds both sizes on one baseline (31.9 high)
    clockRow: { flexDirection: "row", justifyContent: "center", alignItems: "baseline", minHeight: 31.9 },
    clockBold: { ...inkType("mono", 500, 22, 31.9), color: color.mdOnSurface },
    by: { marginTop: 4, color: color.textMuted },
    wait: { ...inkType("mono", 600, 14, 20.3) },
    // .ui-after: 16 above, 20 at the sides, 8 between
    after: { paddingTop: 16, paddingHorizontal: size.gutter, gap: 8 },
    // .ui-roll: three rows of 44 in a window (131 inside), a 1 px line, corners 6, the surface; the list slides 300 ms
    roll: { height: 3 * size.rollRow + 1, borderWidth: 1, borderColor: color.mdOutlineVariant, borderRadius: size.radiusS, backgroundColor: color.mdSurface, overflow: "hidden" },
    step: { height: size.rollRow, flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10, paddingHorizontal: 14, borderBottomWidth: 1, borderBottomColor: color.mdOutlineVariant },
    stepNow: { backgroundColor: color.raised },
    box: { width: 18, height: 18, borderWidth: 1, borderColor: color.mdOutlineVariant, borderRadius: 3 },
    boxDone: { backgroundColor: color.mdSurfaceVariant, borderColor: color.mdPrimary },
    boxNow: { backgroundColor: color.mdPrimary, borderColor: color.mdPrimary },
    stepText: { flex: 1, ...inkType("body", 400, 16, 23.2), color: color.textMuted },
    stepDone: { ...inkType("body", 500, 16, 23.2), color: color.mdOnSurface },
    stepNowText: { ...inkType("body", 600, 16, 23.2), color: color.mdOnSurface },
    stepRight: { ...inkType("mono", 400, 12, 17.4), color: color.textMuted },
    stepRightNow: { ...inkType("mono", 600, 12, 17.4), color: color.mdPrimary },
    addr: { ...inkType("mono", 400, 12, 17.4), color: color.textMuted },
    // .ui-locrow.ui-riderrow: 40 | words | 24, 12 apart, 12 and 14 inside, 64 high at least, a 1 px line, corners 6, the card and its shadow
    riderRow: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 64, paddingVertical: 12, paddingHorizontal: 14, borderWidth: 1, borderColor: color.mdOutlineVariant, borderRadius: size.radiusS, backgroundColor: color.card, boxShadow: [...shadow.elev1] },
    riderIcon: { width: 40, height: 40, borderRadius: size.radiusS, backgroundColor: color.mdSurfaceVariant, alignItems: "center", justifyContent: "center" },
    riderTitle: { ...inkType("body", 600, 16, 19.2), color: color.mdOnSurface },
    riderSub: { ...inkType("mono", 400, 12, 17.4), color: color.textMuted },
    // app.css .notice: the tertiary container, 12 inside, corners 12 (--gs-radius-m), 12 above and under
    notice: { marginVertical: 12, padding: 12, borderRadius: size.radiusM, backgroundColor: color.mdTertiaryContainer, flexDirection: "row" },
    noticeText: { ...inkType("body", 400, 16, 23.2), color: color.mdOnTertiaryContainer },
    noticeBold: { ...inkType("body", 700, 16, 23.2) },
    // .ui-declined: 12 and 14 inside, a 4 px red line on the left, the surface, corners 0 6 6 0, its shadow
    declined: { paddingVertical: 12, paddingHorizontal: 14, borderLeftWidth: 4, borderLeftColor: color.mdError, backgroundColor: color.mdSurface, borderTopRightRadius: 6, borderBottomRightRadius: 6, boxShadow: [...shadow.elev1], gap: 6 },
    declinedText: { ...inkType("body", 400, 16, 23.2), color: color.mdOnSurface },
    declinedBold: { ...inkType("body", 700, 16, 23.2) },
    declinedWhen: { marginTop: 2, ...inkType("mono", 400, 12, 17.4), color: color.textMuted },
    metaLine: { ...inkType("body", 400, 14, 20.3), color: color.textMuted },
    // .ui-dropcode: 12 and 16 inside, a 1 px line, corners 6, the card; the digits 18 / 600, spacing 0.2 em
    dropcode: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, paddingVertical: 12, paddingHorizontal: 16, borderWidth: 1, borderColor: color.mdOutlineVariant, borderRadius: size.radiusS, backgroundColor: color.card, boxShadow: [...shadow.elev1] },
    dropTitle: { marginBottom: 4, ...inkType("body", 600, 16, 23.2), color: color.mdOnSurface },
    dropLine: { ...inkType("mono", 400, 11, 15.95), color: color.textMuted },
    dropDigits: { ...inkType("mono", 600, 18, 26.1), letterSpacing: 3.6, color: color.mdOnSurface },
    error: { ...inkType("body", 600, 14, 20.3), color: color.mdError },
    // .ui-bottom: 12 above, 20 at the sides, 24 under; one button per line, 8 apart; a 1 px line above (none when empty)
    bottom: { paddingTop: 12, paddingHorizontal: size.gutter, gap: 8, borderTopWidth: 1, borderTopColor: color.mdOutlineVariant, backgroundColor: color.mdBackground },
  }) as const;

/** The stamp's colours by the order's state (web ui.css 73 to 79). */
export const stampLook = (color: InkTokens["color"], kind: (typeof STAMP_KIND)[WebStatus]) =>
  kind === "cooking" ? { ink: color.mdOnTertiary, fill: color.statusCooking }
  : kind === "ready" ? { ink: color.mdOnTertiary, fill: color.statusReady }
  : { ink: kind === "placed" ? color.statusPlaced : kind === "accepted" ? color.statusAccepted : kind === "out" ? color.statusOutForDelivery : kind === "delivered" ? color.statusDelivered : color.mdError, fill: "transparent" };

/** Web's three-row window over the six steps; the list slides 300 ms when the step moves (still in parity mode). */
const Roll: React.FC<{ start: number; children: React.ReactNode }> = ({ start, children }) => {
  const { tokens } = useInk();
  const still = useInkMotion().still;
  const s = placedLayout(tokens);
  const y = useRef(new Animated.Value(-start * tokens.size.rollRow)).current;
  const first = useRef(true);
  useEffect(() => {
    if (first.current || still) { first.current = false; y.setValue(-start * tokens.size.rollRow); return; }
    Animated.timing(y, { toValue: -start * tokens.size.rollRow, duration: 300, easing: Easing.bezier(0.2, 0.7, 0.2, 1), useNativeDriver: true }).start();
  }, [start, still, tokens.size.rollRow, y]);
  return <View style={s.roll as ViewStyle} accessibilityLabel="Order progress"><Animated.View style={{ transform: [{ translateY: y }] }}>{children}</Animated.View></View>;
};
const open = (url: string) => { Linking.openURL(url).catch(() => {}); };

/** S23a, web App.tsx 926-935 and 1319 (d7bd130): what the order's events said, kept with the order's id. */
type Heard = { id: string; times: Record<string, string> | null; arriving: boolean };
/** A new read: a failed times read keeps the last times of the same order only; Arriving once heard stays (web App.tsx 941). */
export const nextHeard = (cur: Heard | null, id: string, times: Record<string, string> | null, arriving: boolean): Heard =>
  ({ id, times: times ?? (cur?.id === id ? cur.times : null), arriving: arriving || (cur?.id === id && cur.arriving) });   // S23b: web sets Arriving only on yes
/** S23b, web App.tsx 902 and 937-945: while the order is on the way, Arriving is read again every 30 s (a missed event heals). */
export const rereadArriving = (status: string): boolean => status === "out_for_delivery";
/** The times and Arriving of this order; another order's never show. */
export const heardFor = (heard: Heard | null, id: string): { times: Record<string, string> | null; arriving: boolean } =>
  heard?.id === id ? { times: heard.times, arriving: heard.arriving } : { times: null, arriving: false };

export const PlacedScreen: React.FC<PlacedScreenProps> = ({
  order: given, kitchenName = "", kitchenPhone, supportPhone, backLabel, times, dropCode, online = true, onBackToHome, onMenu, onFeedback, initialAskCancel = false, eta, rate, packPhotos, askWhy,
}) => {
  const insets = useSafeAreaInsets();
  const { tokens } = useInk();
  const s = placedLayout(tokens);
  const sl = slipLayout(tokens);
  // The newest copy of this order: the one pushed by the server, else the one given.
  const [pushed, setPushed] = useState<Order | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [askCancel, setAskCancel] = useState(initialAskCancel);   // the preview of state cancel-sheet opens it at once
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

  const order = pushed && pushed.id === id ? keepRider(pushed, given) : given;   // the push has no rider: keep the given one (S16b-3)
  const help = supportPhone ? <Pressable style={s.help as ViewStyle} onPress={() => open(`tel:${supportPhone}`)} accessibilityRole="link"><Text style={s.helpText as TextStyle}>Help</Text></Pressable> : null;
  // ponytail: no order to show (a deep link with nothing placed). Web never opens this page without one, so only the header shows.
  if (!order) return <View style={s.screen as ViewStyle} testID="placed-screen"><InkHead title="Your order" chevron onBack={onBackToHome} backLabel={backLabel ?? "Back to menu"} right={help} testID="placed-back-button" /></View>;

  const status = webStatus(order.status);
  // Live builds (web lib/arriving.ts): the step times and the rider's Arriving come from the order's own events, read again on
  // each new one. The stand-in gives them through the props and the order's status.
  const [heard, setHeard] = useState<Heard | null>(null);
  useEffect(() => {
    if (!apiClient.live || !order.id) return;
    let on = true;
    const read = () => { void Promise.all([liveOrders.readStepTimes(order.id), liveOrders.readArriving(order.id)]).then(([t, a]) => { if (on) setHeard((cur) => nextHeard(cur, order.id, t, a)); }).catch(() => {}); };
    read();
    const stop = liveOrders.watchEvents(order.id, read);
    const tick = rereadArriving(order.status) ? setInterval(read, 30_000) : undefined;   // S23b
    return () => { on = false; stop(); clearInterval(tick); };
  }, [order.id, order.status]);
  const mine = heardFor(heard, order.id);
  times = times ?? mine.times ?? undefined;
  const atDoor = order.status === "arriving" || (mine.arriving && order.status === "out_for_delivery");
  const delivered = status === "delivered";
  const cancelled = status === "cancelled";
  const why = declinedReason(order);
  const declined = why !== null;
  const gone = cancelled && !declined;   // the customer's own cancel; a declined order keeps its own page
  const early = status === "placed" || status === "accepted";

  if (lastShown.current.id !== order.id) lastShown.current = { id: order.id };
  const view = eta !== undefined ? serverEtaView(eta, now, status, lastShown.current.min) : etaView(dueAt(order), now, status, lastShown.current.min);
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
  // Story 1668/1941 (live builds): the drop code is read while the order is on the way, every 30 s until one comes (web useDeliveryCode).
  const [liveCode, setLiveCode] = useState<string | null>(null);
  useEffect(() => {
    setLiveCode(null);
    if (!apiClient.live || status !== "out_for_delivery") return;
    return liveCodes.pollCode(() => liveCodes.dropCode(order.id), setLiveCode);
  }, [order.id, status]);
  const shownCode = dropCode ?? liveCode;
  const code = status === "out_for_delivery" && shownCode && /^\d{4,6}$/.test(shownCode) ? shownCode : null;
  // CR-0024: "See below" scrolls to the delivery code (web data-cue-target); its place = the after block's y + its own.
  const [afterY, setAfterY] = useState(0);
  const [codeAt, setCodeAt] = useState<{ top: number; bottom: number } | null>(null);

  const at = FLOW.indexOf(status);
  const start = Math.max(0, Math.min(at - Math.floor(ROWS / 2), FLOW.length - ROWS));
  const stepWord = (x: WebStatus) => (atDoor && x === "out_for_delivery" ? "Rider at your door" : STEP_WORDS[x] ?? LABELS[x]);

  const yesCancel = async () => {
    setAskCancel(false);
    setCancelling(true);
    setError(null);
    try { await apiClient.cancelOrder(order.id); }
    catch (e) { setError(e instanceof liveOrders.CancelError ? e.message : "Could not reach GoServe. Check your connection and try again."); }   // web cancelLine (story 904/1227)
    setCancelling(false);
  };

  // Web story 1572: one button per line, full width, never side by side. The main button is last.
  const buttons = [
    early && <InkButton key="cancel" variant="ghostDanger" label="Cancel order" onPress={() => setAskCancel(true)} disabled={cancelling} testID="cancel-order-button" />,
    riderPhone && <InkButton key="rider" variant="ghost" label="Call the rider" onPress={() => open(`tel:${riderPhone}`)} testID="call-rider-button" />,
    !riderPhone && kitchenPhone && (early || status === "preparing" || declined) && !gone && <InkButton key="kitchen" variant="ghost" label="Call the kitchen" onPress={() => open(`tel:${kitchenPhone}`)} testID="call-kitchen-button" />,
    declined && <InkButton key="else" label="Order something else" onPress={onMenu ?? onBackToHome ?? (() => {})} testID="order-else-button" />,
    (delivered || gone) && supportPhone && <InkButton key="support" variant="ghost" label="Call support" onPress={() => open(`tel:${supportPhone}`)} testID="call-support-button" />,
    (delivered || gone) && <InkButton key="feedback" label="Share feedback" onPress={onFeedback ?? (() => {})} testID="share-feedback-button" />,
  ].filter(Boolean);

  const byGoServe = order.cancelledBy === "admin";   // S24b, web PlacedScreen.tsx 110, 151, 181-184
  const declinedWord = byGoServe ? "Cancelled" : "Declined";
  const title = status === "placed" ? "Order placed" : declined ? declinedWord : "Your order";
  const liveMark = !delivered && !cancelled && status !== "placed"
    ? online
      ? <View style={s.live as ViewStyle}><View style={s.liveDot as ViewStyle} /><Text style={s.meta}>Live</Text></View>
      : <Text style={s.meta}>Offline</Text>
    : null;
  const kind = declined ? "cancelled" : STAMP_KIND[status];
  const look = stampLook(tokens.color, kind);

  return (
    <View style={s.screen as ViewStyle} testID="placed-screen">
      <InkHead title={title} chevron onBack={onBackToHome} backLabel={backLabel ?? "Back to menu"} right={<>{liveMark}{help}</>} testID="placed-back-button" />
      {/* CR-0024: the shared scroll cue; the list meets the foot, the page colour. ponytail: native has no live-order capsule yet, so nothing rides above the strip. */}
      <ScrollCue testID="placed-cue" off={early && askCancel} target={code && codeAt ? { top: afterY + codeAt.top, bottom: afterY + codeAt.bottom } : null}>{(cue) => (
      <ScrollView {...cue} style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 16 }} showsVerticalScrollIndicator={false}>
        {!online && <Text style={s.offline as TextStyle} accessibilityRole="alert">No connection. This page shows your last update and catches up when you are back online.</Text>}

        <InkSlip head={[kitchenName, order.address?.pincode].filter(Boolean).join(" · ")} headRight={`${delivered || gone ? `${placed.toLocaleDateString("en-GB", { day: "numeric", month: "short" })} ${clock12(placed)} · ` : ""}No. ${order.displayId}`}
          label={delivered ? "Order, delivered" : "Order"} testID="placed-slip">
          <View style={s.stampRow as ViewStyle}>
            <View style={[s.stamp as ViewStyle, { borderColor: look.ink, backgroundColor: look.fill }]}>
              <Text style={[s.stampText as TextStyle, { color: look.ink }]}>{declined ? declinedWord : LABELS[status]}</Text>
            </View>
          </View>
          {!cancelled && !delivered && view.kind === "time" && (
            <>
              <Text style={s.etaBig as TextStyle}>{view.min} min</Text>
              <View style={s.etaLine as ViewStyle} accessibilityRole="alert">
                {view.line !== "On time" && <View style={{ flexDirection: "row", gap: 3 }}><View style={{ width: 3, height: 10, backgroundColor: tokens.color.mdOnSurface }} /><View style={{ width: 3, height: 10, backgroundColor: tokens.color.mdOnSurface }} /></View>}
                <Text style={[s.clock as TextStyle, view.line !== "On time" && s.wait]}>{view.line}</Text>
              </View>
            </>
          )}
          {!cancelled && !delivered && view.kind === "working" && <Text style={[s.clock as TextStyle, s.by]}>Working out the time</Text>}
          {gone && cancelledAt ? <View style={s.clockRow as ViewStyle}><Text style={s.clock as TextStyle}>Cancelled at </Text><Text style={s.clockBold}>{clock12(new Date(cancelledAt))}</Text></View> : null}
          {delivered && doorAt ? <View style={s.clockRow as ViewStyle}><Text style={s.clock as TextStyle}>At your door </Text><Text style={s.clockBold}>{clock12(new Date(doorAt))}</Text></View> : null}
          <InkSlipRule />
          <View style={sl.lines as ViewStyle}>
            {lines.map((l, i) => <InkSlipLine key={i} words={`${l.qty} × ${l.name}`} figure={plain(l.price)} />)}
            {!(p.deliveryFee > 0) && <InkSlipLine words="Delivery" figure="Free" />}
            {adjust.filter(([, n]) => n > 0).map(([label, n, minus]) => <InkSlipLine key={label} words={label} figure={`${minus ? "−" : ""}${plain(n)}`} />)}
          </View>
          <InkSlipRule />
          <View style={sl.total as ViewStyle}>
            <Text style={sl.totalWord}>{totalLabel}</Text>
            <Text style={sl.totalFigure}>{formatCurrencyINR(cancelled ? 0 : p.grandTotal)}</Text>
          </View>
        </InkSlip>

        <View style={s.after as ViewStyle} onLayout={(e) => setAfterY(e.nativeEvent.layout.y)}>
          {delivered && rate !== undefined && <RateCardLive orderId={order.id} hadRider={Boolean(order.riderId || order.riderName)} {...rate} />}
          {mapUrl && (
            <Pressable style={s.riderRow as ViewStyle} onPress={() => open(mapUrl)} accessibilityRole="link" accessibilityLabel="See the rider on Google Maps" testID="rider-map-row">
              <View style={s.riderIcon as ViewStyle}><InkIcon name="map" size={22} color={tokens.color.mdPrimary} /></View>
              <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                <Text style={s.riderTitle} numberOfLines={1}>See your rider on the map</Text>
                {/* ponytail: web's line ("updated 10 sec ago", "Last seen ...") needs the time of the rider's last ping; the native order has none. */}
              </View>
              <InkIcon name="go" size={20} color={tokens.color.textMuted} />
            </Pressable>
          )}

          {!cancelled && !delivered && (
            <Roll start={start}>
              {FLOW.map((x, i) => {
                const right = i === at ? "Now" : i < at && times?.[x] ? clock12(new Date(times[x])) : null;
                return (
                  <View key={x} style={[s.step as ViewStyle, i === at && s.stepNow, i === FLOW.length - 1 && { borderBottomWidth: 0 }]}>
                    <View style={[s.box as ViewStyle, i < at && s.boxDone, i === at && s.boxNow]} />
                    <Text style={[s.stepText as TextStyle, i < at && s.stepDone, i === at && s.stepNowText]} numberOfLines={1}>{stepWord(x)}</Text>
                    {right ? <Text style={i === at ? s.stepRightNow : s.stepRight}>{right}</Text> : null}
                  </View>
                );
              })}
            </Roll>
          )}

          {!delivered && !cancelled && order.address ? (
            <Text style={s.addr}>{[order.address.houseNumber, order.address.streetName, order.address.city].filter((part, i, all) => part && !all.slice(0, i).some((x) => x?.includes(part))).join(", ")}</Text>
          ) : null}

          {order.riderName && status !== "placed" && status !== "accepted" && status !== "preparing" && !cancelled && !delivered && !mapUrl ? (
            <View style={s.notice as ViewStyle} testID="rider-card">
              <Text style={s.noticeText} numberOfLines={1}><Text style={s.noticeBold}>{riderShortName(order.riderName)}</Text> {atDoor ? "is at your door." : "is bringing your order."}</Text>
            </View>
          ) : null}

          {declined && (
            <>
              <View style={s.declined as ViewStyle} accessibilityRole="alert">
                <Text style={[s.declinedText, s.declinedBold]}>{byGoServe ? "GoServe cancelled this order." : `${kitchenName || "The kitchen"} could not take this order.`}</Text>
                {(!byGoServe || why?.trim()) ? <Text style={s.declinedText}>“{why}”</Text> : null}
                {/* ponytail: web's "Declined 8:12 pm · N min after you ordered" needs the time of the cancel; shown only when `times.cancelled` is given. */}
                {cancelledAt ? <Text style={s.declinedWhen}>{declinedWord} {clock12(new Date(cancelledAt))} · {Math.max(0, Math.round((Date.parse(cancelledAt) - placed.getTime()) / 60_000))} min after you ordered</Text> : null}
              </View>
              <Text style={s.metaLine}>Nothing was charged.</Text>
            </>
          )}

          {code && (
            <View style={s.dropcode as ViewStyle} testID="delivery-code" onLayout={(e) => { const { y, height } = e.nativeEvent.layout; setCodeAt({ top: y, bottom: y + height }); }}>
              <View style={{ flex: 1 }}>
                <Text style={s.dropTitle} accessibilityRole="header">Delivery code</Text>
                <Text style={s.dropLine}>Tell it to the rider when the food is in your hands.</Text>
              </View>
              <Text style={s.dropDigits}>{code}</Text>
            </View>
          )}

          {error ? <Text style={s.error} accessibilityRole="alert">{error}</Text> : null}
          <PackPhotoCard photos={packPhotos ?? null} />
          {gone && askWhy !== undefined && <CancelReasonAsk orderId={order.id} {...askWhy} />}
        </View>
      </ScrollView>
      )}</ScrollCue>

      {/* web's .ui-bottom: a flat line above the foot; a foot with no button has no line */}
      <View style={[s.bottom as ViewStyle, { paddingBottom: sheetFoot(Platform.OS, insets.bottom) }, buttons.length === 0 && { borderTopWidth: 0 }]}>{buttons}</View>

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
