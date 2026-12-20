// The kitchen app, section for section from web origin/main:app/src/screens/KitchenScreen.tsx (boards K3 to K6):
// New tickets, Cooking, the Today tab, and one ticket (K4) over the tabs. Parity pass 1 (states kitchen-empty,
// kitchen-new and kitchen-cooking at 62d2cf4, measured as a phone draws them): web's head, tickets, tags and tabs, Day and Night.
import React, { useCallback, useEffect, useRef, useState } from "react";
import { View, Text, TouchableOpacity, Pressable, ScrollView, StyleSheet, ActivityIndicator, Platform, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { NoteBand, shownEmail, InkButton, InkHead, InkIcon, InkSheet, InkSheetHead, InkSmallButton, InkStatusBar, InkSwitch, InkTabs, inkType, pageTop, ScrollCue, sheetLayout, useInk, type InkTokens } from "@goserve/ui-components";
import { MenuItem, Order, OrderStatus } from "@goserve/domain-models";
import { apiClient, liveOrder, realtimeBus } from "@goserve/api-client";
import { formatRupees, hhmm } from "@goserve/shared-utils";
import { startRing } from "@goserve/native-loud-alert";
import { OrderSheet } from "./OrderSheet";
import { KitchenTools } from "./KitchenTools";
import { PickupCodeSheet, LINES, PickupAnswer, PickupKind } from "./PickupCodeSheet";
import { KitchenGateState } from "./KitchenGate";
import { ForecastStrip, type ForecastRow } from "../brain/ForecastStrip";
import { BuyListPart, type BuyListPartRow } from "../brain/BuyListPart";
import { CountTodayRow } from "../brain/CountTodayRow";
import { CookPlanRows } from "../brain/CookPlanPart";
import type { CookPlanRow } from "../brain/cookPlanRows";
import type { WasteLine } from "@goserve/brain";

export type KitchenTab = "new" | "cooking" | "kitchen";

// ---- The pure part, a port of web origin/main:app/src/lib/kitchen.ts on the native Order ----

import { webStatus } from "@goserve/domain-models";
export { webStatus };

const STEPS: Record<string, { to: OrderStatus; label: string }> = {
  placed: { to: "kitchen_accepted", label: "Accept" },
  accepted: { to: "preparing", label: "Start" },
  preparing: { to: "ready_for_pickup", label: "Ready" },
};
/** The one button an order can have; after Ready the kitchen has none. */
export const nextStep = (status: OrderStatus) => STEPS[webStatus(status) ?? ""] ?? null;

const LABELS: Record<string, string> = { placed: "New", accepted: "Accepted", preparing: "Cooking", ready: "Ready", out_for_delivery: "On the way", delivered: "Delivered", cancelled: "Cancelled" };
/** Web's staffLabel: the staff apps say "New" for a placed order. */
export const staffLabel = (status: OrderStatus): string => LABELS[webStatus(status) ?? ""] ?? status;

// Oldest first: the kitchen cooks in the order the tickets came.
const oldestFirst = (a: Order, b: Order) => a.createdAt.localeCompare(b.createdAt);
const withStatus = (orders: Order[], ...web: string[]) => orders.filter((o) => web.includes(webStatus(o.status) ?? "")).sort(oldestFirst);
export const newTickets = (orders: Order[]): Order[] => withStatus(orders, "placed");
export const cookingTickets = (orders: Order[]): Order[] => withStatus(orders, "accepted", "preparing");
export const readyTickets = (orders: Order[]): Order[] => withStatus(orders, "ready");

/** The cancelled row says the word once: by the customer, or the kitchen's own reason. */
// ponytail: the native Order has no cancelled_by, so who cancelled is read from the reason text (web's rule for its old rows).
export const cancelLine = (o: Pick<Order, "cancellationReason">): string => {
  const why = o.cancellationReason?.trim();
  if (!why || why.toLowerCase() === "cancelled by customer") return "Cancelled by the customer · stop cooking";
  const words = why === "refused_at_door" ? "refused at the door" : why.replace(/^cancell?ed\b[\s:·-]*/i, "");
  return words ? `Cancelled · ${words} · stop cooking` : "Cancelled · stop cooking";
};

/** A ticket the cook had on Cooking that turned cancelled stays a minute. `goneAt` = when this screen saw each one turn. */
export const justCancelled = (orders: Order[], goneAt: Record<string, number>, now: number, ms = 60_000): Order[] =>
  orders.filter((o) => o.status === "cancelled" && goneAt[o.id] !== undefined && now - goneAt[o.id] < ms).sort(oldestFirst);

/** "11:00 PM", "23:00:00" or "23:00" to "23:00"; null when it is not a time. */
export const to24h = (t: string | null | undefined): string | null => {
  const m = t?.trim().match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*([AP]M)?$/i);
  if (!m) return null;
  const h = (Number(m[1]) % 12) + (m[3] ? (m[3].toUpperCase() === "PM" ? 12 : 0) : Number(m[1]) >= 12 ? 12 : 0);
  return `${String(h).padStart(2, "0")}:${m[2]}`;
};
/** True when "HH:MM" now lies outside the opening hours; a kitchen open 18:00 to 02:00 crosses midnight. Unknown hours: never outside. */
export const outsideHours = (opensAt: string | null, closesAt: string | null, now: string): boolean => {
  const opens = to24h(opensAt), closes = to24h(closesAt);
  if (!opens || !closes || opens === closes) return false;
  return opens < closes ? now < opens || now >= closes : now >= closes && now < opens;
};

type Hours = { opens: string | null; closes: string | null };
/** The cash day a time belongs to: a kitchen that closes past midnight keeps the night in one day. */
const dayOf = (iso: string | Date, hours?: Hours | null): string => {
  const d = new Date(iso);
  const opens = to24h(hours?.opens), closes = to24h(hours?.closes);
  if (opens && closes && closes < opens) { const [h, m] = closes.split(":").map(Number); d.setMinutes(d.getMinutes() - h * 60 - m); }
  return d.toDateString();
};
const deliveredAt = (o: Order): string => o.actualDeliveryTime ?? o.createdAt;
/** The orders delivered today, newest first (the done count and the cash). */
export const deliveredToday = (orders: Order[], now = new Date(), hours?: Hours | null): Order[] =>
  orders.filter((o) => o.status === "delivered" && dayOf(deliveredAt(o), hours) === dayOf(now, hours))
    .sort((a, b) => deliveredAt(b).localeCompare(deliveredAt(a)));

const isCash = (o: Order) => o.paymentMethod === "cod";
const riderKey = (o: Order) => o.riderId ?? o.riderName;
const rupees = (list: Order[]) => list.reduce((n, o) => n + (o.pricing?.grandTotal ?? 0), 0);
export type RiderCash = { rider: string; name: string; inHand: number; handed: number; older: number };
/** One line per rider with cash: in hand from today, handed over today, and older cash never handed over. Rupees. `handed` = order ids already confirmed. */
export const cashByRider = (today: Order[], all: Order[], handed: Set<string>): RiderCash[] => {
  const held = all.filter((o) => o.status === "delivered" && riderKey(o) && isCash(o) && !handed.has(o.id));
  const cash = [...today, ...held].filter((o) => riderKey(o) && isCash(o));
  return [...new Set(cash.map((o) => riderKey(o) as string))].map((rider) => {
    const own = today.filter((o) => riderKey(o) === rider && isCash(o));
    return {
      rider,
      name: cash.find((o) => riderKey(o) === rider)?.riderName || "Rider",
      inHand: rupees(own.filter((o) => !handed.has(o.id))),
      handed: rupees(own.filter((o) => handed.has(o.id))),
      older: rupees(held.filter((o) => riderKey(o) === rider && !today.includes(o))),
    };
  });
};

/** Today shows "19:00"; an order of another day shows "29 Nov 19:00". */
const { refusalLine } = liveOrder;   // FND-0189: one rule for kitchen and rider

export const ticketTime = (iso: string, now: number = Date.now()): string => {
  const d = new Date(iso);
  return d.toDateString() === new Date(now).toDateString() ? hhmm(iso) : `${d.toLocaleDateString("en-GB", { day: "numeric", month: "short" })} ${hhmm(iso)}`;
};
const ticketNo = (o: Order) => o.displayId || o.id.slice(0, 8);
const money = (r: number) => formatRupees(Math.round(r * 100));   // the native Order holds rupees; formatRupees takes paise

// ---- The screen ----

export interface KitchenScreenProps {
  gate?: KitchenGateState | null;
  /** The orders to show before the first read (tests, a warm start). */
  initialOrders?: Order[];
  initialTab?: KitchenTab;
  /** The dishes to show at once on Today (a preview or a test); without it the list loads from the api. */
  initialDishes?: MenuItem[];
  onFeedback?: () => void;
  /** 1-S20: tomorrow's busy hours, drawn at the bottom of Today. Left out: no strip (nothing reads the forecast yet). null: "No forecast yet." */
  forecast?: readonly ForecastRow[] | null;
  /** 10-S18: tomorrow's buy list, at the bottom of Today. Left out or null (no read): nothing. */
  buyList?: BuyListPartRow[] | null;
  /** 6-S24: today's count lines for the "Count today's leftovers" row, the last part of Today. Left out or null (no table): no row. */
  countLast?: WasteLine[] | null;
  /** 5-S27: today's cook plan rows, the last part of Today. Left out (no read): nothing. */
  cookPlan?: CookPlanRow[];
  /** A2-S20: the five reason rows on the decline step; the pick is saved after the decline. Left out: the step is as today. */
  reasonRows?: boolean;
  /** 6-S24: opens the count sheet (6-S23). */
  onCount?: () => void;
  /** Web's `pickup_code_on` switch: "Enter code" shows on a Ready ticket with a rider only while it is on. Off by default, as on web. */
  pickupCodeOn?: boolean;
  /** Checks the rider's code and, when right, moves the order On the way (web: kitchenHandover). */
  onCheckCode?: (order: Order, code: string) => Promise<PickupAnswer>;
  /** The ticket whose code sheet is open at the start (tests). */
  initialCodingId?: string;
  /** The ticket that is open at the start (tests). */
  initialOpenId?: string;
  /** This phone's new-order alerts (web: ask, blocked, on). Unknown (null): no band. The app has no push yet, so it passes none. */
  alerts?: "ask" | "blocked" | "on" | null;
  onTurnOnAlerts?: () => void;
  testID?: string;
}

// ponytail: the mock client has no hand-over code (no kitchen_handover, no code on the Order). Until the app passes onCheckCode,
// every code gets web's honest "switched off" line; nothing is marked handed over. Upgrade: an api-client call, passed in from App.
const noCodeCheck = async (): Promise<PickupAnswer> => ({ kind: "off" });

const getInitialKitchenTab = (): KitchenTab => {
  if (Platform.OS === "web" && typeof window !== "undefined" && window.location?.search) {
    const t = new URLSearchParams(window.location.search).get("tab");
    if (t === "new" || t === "cooking" || t === "kitchen") return t;
  }
  return "new";
};

export const KitchenScreen: React.FC<KitchenScreenProps> = ({ gate = null, initialOrders, initialTab, initialDishes, onFeedback, forecast, buyList, countLast, onCount, cookPlan, reasonRows = false, pickupCodeOn = false, onCheckCode = noCodeCheck, initialCodingId, initialOpenId, alerts = null, onTurnOnAlerts, testID = "kitchen-screen" }) => {
  const styles = useKitchenStyles();
  const { tokens } = useInk();
  const sheetLook = sheetLayout(tokens);
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<KitchenTab>(() => initialTab ?? getInitialKitchenTab());
  const [orders, setOrders] = useState<Order[]>(initialOrders ?? []);
  const [loading, setLoading] = useState(!initialOrders);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(initialOpenId ?? null);
  const [minute, setMinute] = useState(() => hhmm(new Date()));
  const [handed, setHanded] = useState<Set<string>>(() => new Set());
  const [asking, setAsking] = useState<RiderCash | null>(null);
  const [coding, setCoding] = useState<{ id: string; kind: PickupKind; line: string | null; reset: number } | null>(() => (initialCodingId ? { id: initialCodingId, kind: "idle", line: null, reset: 0 } : null));
  const closeCoding = useCallback(() => setCoding(null), []);
  const seen = useRef(new Set<string>());   // tickets the cook had on Cooking
  const goneAt = useRef<Record<string, number>>({});   // when each of them turned cancelled

  const load = useCallback(async () => {
    try {
      const all = await apiClient.getKitchenOrders();
      all.forEach((o) => { if (o.status === "cancelled" && seen.current.has(o.id) && goneAt.current[o.id] === undefined) goneAt.current[o.id] = Date.now(); });
      setOrders([...all]);
    } catch {
      setError("Could not read the orders. Try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setInterval(() => setMinute(hhmm(new Date())), 60_000);   // the minute tick moves "Oldest N min" and lets a cancelled stamp leave
    // A given list (a preview, a test, a parity state) stands as given: reading the data client would replace it on a phone.
    if (initialOrders) return () => clearInterval(t);
    void load();
    const off = realtimeBus.subscribe<Order>("ops:refresh", () => void load());   // every order change is told here (the stand-in's bus, or the live watch)
    return () => { off(); clearInterval(t); };
  }, [load, initialOrders]);

  const fresh = newTickets(orders);
  // Web (owner, 1 Dec 2026): while an order waits for Accept, a loud ring now and every 4 s, until Accept or Decline leaves none
  // waiting. On Android the phone rings itself, on the alarm volume, and keeps on with the app behind another (native-loud-alert).
  const waiting = !!gate && fresh.length > 0;
  useEffect(() => (waiting ? startRing() ?? undefined : undefined), [waiting]);
  const cooking = cookingTickets(orders);
  const ready = readyTickets(orders);
  cooking.forEach((o) => seen.current.add(o.id));
  const done = deliveredToday(orders, new Date(), gate ? { opens: gate.opensAt, closes: gate.closesAt } : null);
  const cash = cashByRider(done, orders, handed);
  const gone = justCancelled(orders, goneAt.current, Date.now());
  // CR-0024: "See below" goes to the first order under the edge (web data-cue="orders"), so each ticket tells its place.
  const [spans, setSpans] = useState<Record<string, { top: number; bottom: number }>>({});
  const lay = (k: string) => (e: { nativeEvent: { layout: { y: number; height: number } } }) => {
    const { y, height } = e.nativeEvent.layout;
    setSpans((p) => (p[k]?.top === y && p[k]?.bottom === y + height ? p : { ...p, [k]: { top: y, bottom: y + height } }));
  };
  const spansOf = (keys: string[]) => keys.map((k) => spans[k]).filter((x): x is { top: number; bottom: number } => !!x);
  // The strip comes back when an order arrives (oldest first, so the new one is last, below the edge when the list is long).
  // ponytail: web also checks the new order's top is below the edge; here the cue's 48 dp rule stands in. Upgrade: pass the newest span.
  const arrived = useRef({ fresh: fresh.length, cooking: cooking.length + ready.length, n: 0, c: 0 });
  if (fresh.length > arrived.current.fresh) arrived.current.n++;
  if (cooking.length + ready.length > arrived.current.cooking) arrived.current.c++;
  arrived.current.fresh = fresh.length; arrived.current.cooking = cooking.length + ready.length;
  const opened = openId ? orders.find((o) => o.id === openId) ?? null : null;
  const coded = coding ? orders.find((o) => o.id === coding.id) ?? null : null;
  const sheetOn = !!opened || !!(coding && coded) || !!asking;   // CR-0024: nothing under an open sheet

  const step = async (o: Order) => {
    const next = nextStep(o.status);
    if (!next) return;
    setBusyId(o.id);
    setError(null);
    try {
      await apiClient.updateTicketStatus(o.id, next.to);
      await load();
      if (openId) { setOpenId(null); if (next.to === "kitchen_accepted") setTab("cooking"); }
    } catch (e) {
      const line = refusalLine(e);   // FND-0189: the server's own words
      if (line) setError(line); else await load();
    } finally {
      setBusyId(null);
    }
  };
  const decline = async (o: Order, reason: string): Promise<string | null> => {
    setBusyId(o.id);
    try {
      await apiClient.cancelOrder(o.id, reason);
      await load();
      setOpenId(null);
      return null;
    } catch (e) {
      const line = refusalLine(e);   // FND-0189: the server's own words
      if (line) return line;
      await load(); setOpenId(null); return null;
    } finally {
      setBusyId(null);
    }
  };
  const handover = () => {
    if (!asking) return;
    // ponytail: the hand-over is not saved (the mock client has no kitchen_handover); it lives on this screen until the app closes.
    const theirs = orders.filter((o) => o.status === "delivered" && riderKey(o) === asking.rider && isCash(o)).map((o) => o.id);
    setHanded((old) => new Set([...old, ...theirs]));
    setAsking(null);
  };

  const checkCode = async (o: Order, code: string) => {
    const still = (c: typeof coding) => c?.id === o.id;   // the sheet may have closed, or moved to another ticket, while the check ran
    setCoding((c) => (still(c) ? { ...c!, kind: "checking", line: null } : c));
    let a: PickupAnswer;
    try { a = await onCheckCode(o, code); } catch { a = { kind: "net" }; }
    if (a.kind === "ok") { setCoding((c) => (still(c) ? { ...c!, kind: "done", line: null } : c)); await load(); return; }
    const kind: PickupKind = a.kind === "locked" ? "locked" : a.kind === "wrong" ? "wrong" : "other";
    const line = a.kind === "other" ? a.message : LINES[a.kind];
    setCoding((c) => (still(c) ? { ...c!, kind, line, reset: c!.reset + (kind === "locked" ? 0 : 1) } : c));   // empty boxes to type again
  };

  const lines = (o: Order) => (   // the dishes and counts only; the cook needs no prices
    <View style={styles.lines}>
      {o.items.map((i, n) => <Text key={i.id || n} style={styles.line}>{i.quantity} × {i.name}</Text>)}
    </View>
  );
  // ponytail: nothing in the native app fills kitchenNotes yet (web: orders.instructions), so the band stays hidden until the customer app sends it.
  const note = (o: Order) => (o.kitchenNotes?.trim() ? <NoteBand text={o.kitchenNotes.trim()} /> : null);
  const tag = (o: Order) => {   // web: cooking is the plain tag (yellow), ready is lime, placed and accepted are a muted outline
    const web = webStatus(o.status);
    const outline = web !== "preparing" && web !== "ready";
    return (
      <View style={[styles.tag, { flexShrink: 0 }, web === "ready" && styles.tagReady, outline && styles.tagOutline]}>
        <Text style={[styles.tagText, outline && styles.tagTextOutline]}>{staffLabel(o.status)}</Text>
      </View>
    );
  };
  // web story 1454 (board KC1): Start is an outline, Ready stays filled; same size, same place (56 high; 112 wide on a ticket)
  const stepButton = (o: Order, next: { to: OrderStatus; label: string }, wide = false) => (
    <InkButton variant={next.to === "preparing" ? "ghost" : "primary"} label={next.label} accessibilityLabel={`${next.label} ${ticketNo(o)}`} onPress={() => void step(o)} disabled={busyId === o.id}
      style={wide ? undefined : styles.stepButton} testID={`step-${ticketNo(o)}`} />
  );
  // ponytail: the rider's "N min" is not shown; the mock has no fresh rider location with a time on it, and a guessed minute would be false.
  const riderLine = (o: Order) => o.riderName || "Rider on the way";
  const row = (o: Order) => {
    const next = nextStep(o.status);
    const placed = webStatus(o.status) === "placed";
    return (
      <View key={o.id} style={styles.ticket} onLayout={lay(o.id)}>
        <TouchableOpacity style={styles.ticketOpen} onPress={() => setOpenId(o.id)} activeOpacity={0.8} accessibilityRole="button" accessibilityLabel={`Open ticket ${ticketNo(o)}`}>
          <View style={styles.ticketHead}>
            <Text style={styles.headText} numberOfLines={1}>No. {ticketNo(o)} · {ticketTime(o.createdAt)}</Text>
            {tag(o)}
          </View>
          {lines(o)}
          {note(o)}
        </TouchableOpacity>
        {placed ? null   // a new order is a tap target; Accept and Decline are on its sheet
          : next ? stepButton(o, next)
          : webStatus(o.status) === "ready" && o.riderId && pickupCodeOn ? (   // board k3code
            <InkButton label="Enter code" accessibilityLabel={`Enter code ${ticketNo(o)}`} onPress={() => setCoding({ id: o.id, kind: "idle", line: null, reset: 0 })} style={styles.stepButton} testID={`code-${ticketNo(o)}`} />
          )
          : <View style={styles.wait}>{riderLine(o).split(" · ").map((part) => <Text key={part} style={styles.waitText}>{part}</Text>)}</View>}
      </View>
    );
  };
  // ponytail: web's "Order declined" box for an admin's cancel is not shown; the native Order does not say who cancelled.
  const cancelledRow = (o: Order) => (
    <View key={o.id} style={[styles.ticket, styles.ticketCancelled]} onLayout={lay(o.id)}>
      <View style={styles.ticketOpen}>
        <View style={styles.ticketHead}><Text style={styles.headText} numberOfLines={1}>No. {ticketNo(o)} · {ticketTime(o.createdAt)}</Text></View>
        {lines(o)}
      </View>
      <View style={styles.wait}><Text style={styles.cancelLine}>{cancelLine(o)}</Text></View>
    </View>
  );
  const todayLine = (
    <Text style={[styles.mono, styles.foot]}>Today · {done.length} done{tab === "kitchen" ? ` · ${money(rupees(done))} cash today` : ""}</Text>
  );
  const errorNote = error ? <Text accessibilityRole="alert" style={styles.errorNote}>{error}</Text> : null;
  const top = { paddingTop: pageTop(Platform.OS, insets.top) };

  if (opened && webStatus(opened.status) !== "placed") {   // K4: one ticket over the tabs
    const next = nextStep(opened.status);
    return (
      <View style={styles.screen} testID={testID}>
        <InkStatusBar />
        <InkHead title="Ticket" meta={`No. ${ticketNo(opened)}`} onBack={() => setOpenId(null)} backLabel={`Back to ${tab === "cooking" ? "cooking" : "new"} tickets`} testID="ticket-head" />
        {errorNote}
        {/* CR-0024: the ticket meets the foot (the page colour) */}
        <ScrollCue testID="ticket-cue">{(cue) => (
        <ScrollView {...cue} contentContainerStyle={styles.scroll}>
          <View style={styles.slip} accessibilityLabel={`Order ${ticketNo(opened)}`}>
            <Text style={styles.mono}>Placed {ticketTime(opened.createdAt)}</Text>
            <View style={styles.slipStamp}>{tag(opened)}</View>
            {lines(opened)}
            {note(opened)}
          </View>
        </ScrollView>
        )}</ScrollCue>
        <View style={[styles.bottom, { paddingBottom: Math.max(24, insets.bottom) }]}>{next && stepButton(opened, next, true)}</View>
      </View>
    );
  }

  const state = gate ? (gate.open === null ? "Unknown" : gate.open ? "Open" : "Closed") : null;
  const pastClose = !!gate && outsideHours(gate.opensAt, gate.closesAt, minute);   // after closing time the customer app shows "closed" whatever the switch says
  const head = tab === "new" ? { h: "New", meta: state ? `${state} · ${fresh.length ? `${fresh.length} new` : "quiet"}` : `${fresh.length} new` }
    : tab === "cooking" ? { h: "Cooking", meta: state ? `${state} · ${cooking.length} on the stove` : `${cooking.length} on the stove` }
    : { h: "Today", meta: gate?.name ?? "" };
  const oldest = fresh.length ? Math.max(0, Math.floor((Date.now() - Math.min(...fresh.map((o) => new Date(o.createdAt).getTime()))) / 60_000)) : 0;
  // web's Tabs (ui/index.tsx): New with the count of new orders, Cooking, Today
  const tabs: { key: KitchenTab; label: string; icon: "tabNew" | "tabCooking" | "tabKitchen"; badge?: number }[] = [
    { key: "new", label: "New", icon: "tabNew", badge: fresh.length },
    { key: "cooking", label: "Cooking", icon: "tabCooking" },
    { key: "kitchen", label: "Today", icon: "tabKitchen" },
  ];

  return (
    <View style={styles.screen} testID={testID}>
      <InkStatusBar />
      <View style={[styles.head, top]}>
        <Text style={styles.h1} accessibilityRole="header">{head.h}</Text>
        {head.meta ? (
          <View style={styles.metaRow}>
            {gate && tab !== "kitchen" && <View style={[styles.dot, gate.open && styles.dotOn]} />}
            <Text style={styles.meta}>{head.meta}</Text>
          </View>
        ) : null}
      </View>
      {/* web (owner, 1 Dec): the answer is seen where the cook looks, with the one tap that fixes it. ponytail: the app has no
          push or ring yet, so it passes no alerts state and the band stays hidden; the ring is not wired either. */}
      {gate && (alerts === "ask" || alerts === "blocked") && (
        <View style={styles.kalert} accessibilityRole="alert" testID="kitchen-alerts">
          <Text style={[styles.kalertText, { flex: 1 }]}>{alerts === "ask" ? "New-order alerts are off on this phone." : "Alerts are blocked on this phone. Allow notifications in the phone's settings."}</Text>
          {alerts === "ask" && onTurnOnAlerts ? <InkSmallButton small label="Turn on" onPress={onTurnOnAlerts} /> : null}
        </View>
      )}
      {tab !== "new" && fresh.length > 0 && (   // a new order shows on every tab; a tap opens New
        <TouchableOpacity style={styles.newbar} onPress={() => setTab("new")} activeOpacity={0.88} accessibilityRole="button">
          <Text style={styles.newbarTitle}>{fresh.length === 1 ? "1 new order" : `${fresh.length} new orders`}</Text>
          <Text style={styles.newbarSee}>Oldest {oldest} min · See</Text>
        </TouchableOpacity>
      )}
      {!(opened && webStatus(opened.status) === "placed") && errorNote}
      {loading && orders.length === 0 && <ActivityIndicator style={styles.loading} color={tokens.color.mdPrimary} />}

      {tab === "new" && (fresh.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.emptyTitle} accessibilityRole="header">No new tickets</Text>
          <Text style={styles.emptyText}>No new orders. Keep this page open.</Text>
          {todayLine}
        </View>
      ) : (
        <ScrollCue testID="new-cue" meets={tokens.color.mdSurface} off={sheetOn} items={spansOf(fresh.map((o) => o.id))} again={arrived.current.n}>{(cue) => (
          <ScrollView {...cue} contentContainerStyle={styles.scroll}>{fresh.map(row)}</ScrollView>
        )}</ScrollCue>
      ))}

      {tab === "cooking" && (
        <ScrollCue testID="cooking-cue" meets={tokens.color.mdSurface} off={sheetOn} items={spansOf([...gone.map((o) => o.id), ...cooking.map((o) => o.id), "ready"])} again={arrived.current.c}>{(cue) => (
        <ScrollView {...cue} contentContainerStyle={styles.scroll}>
          {gone.map(cancelledRow)}
          {cooking.length === 0 && ready.length === 0 && gone.length === 0 && (
            <View style={styles.empty}>
              <Text style={styles.emptyTitle}>Nothing on the stove</Text>
              <Text style={styles.emptyText}>Accepted tickets come here. Start when the pan is on, Ready when it is packed.</Text>
            </View>
          )}
          {cooking.map(row)}
          {ready.length > 0 && (
            <View style={styles.group} onLayout={lay("ready")}>
              <Text style={styles.h2}>Ready · give to the rider</Text>
              {ready.map(row)}
            </View>
          )}
        </ScrollView>
        )}</ScrollCue>
      )}

      {tab === "kitchen" && (
        <ScrollCue testID="today-cue" meets={tokens.color.mdSurface} off={sheetOn}>{(cue) => (
        <ScrollView {...cue} contentContainerStyle={styles.today}>
          {todayLine}
          {gate ? (
            <>
              <View style={[styles.row, styles.rowTall]}>
                <View style={styles.label}>
                  <Text style={styles.rowLabel}>Open for orders</Text>
                  <Text style={styles.rowSub}>
                    {gate.open === null ? "Could not read the kitchen." : !gate.open ? "Closed · customers see it now" : pastClose ? `Past ${gate.closesAt} · "closed" till opening time` : `${gate.closesAt ? `Till ${gate.closesAt} · off` : "Off"} shows "closed" at once`}
                  </Text>
                </View>
                {gate.open === null
                  ? <InkSmallButton ghost small label="Try again" onPress={gate.retry} />
                  : <InkSwitch value={gate.open} onValueChange={() => void gate.flipOpen()} label="Open for orders" testID="open-switch" />}
              </View>
              <KitchenTools kitchenId={gate.kitchenId} initialItems={initialDishes} />
              {cash.length > 0 && (
                <View style={styles.group} accessibilityLabel="Cash from riders">
                  <Text style={styles.h2} accessibilityRole="header">Cash from riders</Text>
                  {cash.map((r) => (
                    <View key={r.rider} style={styles.row}>
                      <View style={styles.label}>
                        <Text style={styles.rowLabel}>{r.name}</Text>
                        <Text style={styles.rowSub}>{money(r.inHand)} in hand{r.handed > 0 ? ` · ${money(r.handed)} handed over` : ""}{r.older > 0 ? ` · older: ${money(r.older)}` : ""}</Text>
                      </View>
                      <InkSmallButton ghost small label="Confirm hand-over" disabled={r.inHand + r.older === 0} onPress={() => setAsking(r)} accessibilityLabel={`Confirm hand-over ${r.name}`} />
                    </View>
                  ))}
                </View>
              )}
              <View style={styles.group} accessibilityLabel="Account">
                <Text style={styles.h2} accessibilityRole="header">Account</Text>
                <View style={[styles.row, styles.rowTall]} testID="signed-in-row">
                  <View style={styles.label}>
                    <Text style={styles.rowLabel}>Signed in as</Text>
                    <Text style={styles.rowSub}>{shownEmail(gate.email) ?? "This Google account"}</Text>
                  </View>
                  <InkSmallButton ghost small label="Sign out" onPress={gate.signOut} />
                </View>
              </View>
              {/* ponytail: Send feedback opens nothing unless the app passes onFeedback; the kitchen app has no feedback sheet yet. */}
              <Pressable style={[styles.row, styles.rowButton]} onPress={onFeedback} accessibilityRole="button">
                <Text style={styles.rowText}>Send feedback</Text>
                <Text style={styles.go} accessibilityElementsHidden importantForAccessibility="no">›</Text>
              </Pressable>
              {forecast !== undefined && <ForecastStrip rows={forecast} />}
              <BuyListPart rows={buyList ?? null} />
              <CountTodayRow last={countLast ?? null} onCount={onCount ?? (() => {})} />
              {cookPlan ? <CookPlanRows rows={cookPlan} testID="cook-plan" /> : null}
            </>
          ) : <Text style={styles.noGate}>The open switch and the dishes are on the kitchen app, after a Google sign-in.</Text>}
        </ScrollView>
        )}</ScrollCue>
      )}

      <InkTabs current={tab} onPick={setTab} tabs={tabs} />

      <OrderSheet
        order={opened}
        visible={!!opened && webStatus(opened.status) === "placed"}
        busy={busyId === opened?.id}
        error={error}
        onAccept={(o) => void step(o)}
        onDecline={decline}
        onClose={() => setOpenId(null)}
        reasonRows={reasonRows}
      />

      {coding && coded && (
        <PickupCodeSheet short={ticketNo(coded)} ticket={coded.items.map((i) => `${i.quantity} × ${i.name}`).join(", ")}
          kind={coding.kind} line={coding.line} resetKey={coding.reset} onFull={(code) => void checkCode(coded, code)} onClose={closeCoding} />
      )}

      {/* web's Confirm hand-over? sheet: the head with Close, one sentence, then Not now and Confirm side by side, 20 under the words */}
      <InkSheet label="Confirm hand-over?" visible={!!asking} onClose={() => setAsking(null)} testID="handover-sheet">
        <InkSheetHead title="Confirm hand-over?" onClose={() => setAsking(null)} />
        {asking && (
          <Text style={sheetLook.lead}>
            {money(asking.inHand + asking.older)}{asking.older > 0 ? ` (${money(asking.older)} from older days)` : ""} handed over by {asking.name}. This cannot be undone.
          </Text>
        )}
        <View style={styles.acts}>
          <InkButton variant="ghost" label="Not now" onPress={() => setAsking(null)} style={styles.half} testID="handover-not-now" />
          <InkButton label="Confirm" onPress={handover} style={styles.half} testID="handover-confirm" />
        </View>
      </InkSheet>
    </View>
  );
};

/** Web's kitchen numbers (ui.css 99, 130 to 135, 149 to 156, 329, 409 to 426, 636, 1188), as plain values for the tests. */
export const kitchenLayout = ({ color, size, shadow }: InkTokens) =>
  ({
    screen: { flex: 1, backgroundColor: color.mdBackground },
    grow: { flex: 1 },
    // .ui-head with no Back: 12 at the top (below the status bar), the title, 12 under, a 1 px line; the meta at the right
    head: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: size.gutter, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: color.mdOutlineVariant },
    h1: { flex: 1, ...inkType("display", 800, 24, 24), letterSpacing: -0.48, color: color.mdPrimary },
    // .ui-group h2 (ui.css 428): mono 12, bold, muted, 8 under
    h2: { ...inkType("mono", 700, 12, 17.4), color: color.textMuted, marginBottom: 8 },
    metaRow: { flexDirection: "row", alignItems: "center" },
    meta: { ...inkType("mono", 400, 12, 17.4), color: color.textMuted },
    // .ui-state-dot: 8, 6 before the words; on: the action colour, off: muted
    dot: { width: 8, height: 8, borderRadius: 4, marginRight: 6, backgroundColor: color.textMuted },
    dotOn: { backgroundColor: color.mdPrimary },
    newbar: { minHeight: 44, flexDirection: "row", justifyContent: "space-between", alignItems: "center", backgroundColor: color.mdPrimary, paddingHorizontal: size.gutter },
    newbarTitle: { ...inkType("display", 800, 14, 20.3), color: color.mdOnPrimary },
    newbarSee: { ...inkType("mono", 400, 12, 17.4), color: color.mdOnPrimary },
    errorNote: { ...inkType("body", 600, 14, 20.3), color: color.mdError, paddingHorizontal: size.gutter, paddingVertical: 8 },
    // .ui-kalert: 12 and 20 around, 12 inside, a 1 px line, corners 6, the surface; 14 / 18.9
    kalert: { flexDirection: "row", alignItems: "center", gap: 12, marginVertical: 12, marginHorizontal: size.gutter, padding: 12, borderWidth: 1, borderColor: color.mdOutlineVariant, borderRadius: size.radiusS, backgroundColor: color.mdSurface },
    kalertText: { ...inkType("body", 400, 14, 18.9), color: color.mdOnSurface },
    loading: { marginTop: 24 },
    // the list: 12 at the top, 20 at the sides; a ticket every 12
    scroll: { paddingTop: 12, paddingHorizontal: size.gutter, paddingBottom: 16 },
    // .ui-empty: centred in the room, 8 between; the title Bricolage 800 24, the line 14 muted
    center: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: size.gutter, gap: 8 },
    empty: { alignItems: "center", paddingVertical: 48, paddingHorizontal: size.gutter, gap: 8 },
    emptyTitle: { ...inkType("display", 800, 24, 24), letterSpacing: -0.48, color: color.mdOnSurface, textAlign: "center" },
    emptyText: { ...inkType("body", 400, 14, 20.3), color: color.textMuted, textAlign: "center" },
    mono: { ...inkType("mono", 400, 12, 17.4), color: color.textMuted },
    // .ui-foot: 16 above, DM Mono 11, centred, muted
    foot: { marginTop: 16, ...inkType("mono", 400, 11, 15.95), color: color.textMuted, textAlign: "center" },
    // .ui-ticket: 14 inside, 12 under, corners 6, the card and its small shadow; the words, 12, a 112 column
    ticket: { flexDirection: "row", alignItems: "flex-start", gap: 12, padding: 14, marginBottom: 12, borderRadius: size.radiusS, backgroundColor: color.card, boxShadow: [...shadow.elev1] },
    ticketOpen: { flex: 1, minWidth: 0, gap: 4 },
    ticketCancelled: { opacity: 0.85 },
    // .ui-ticket-head: one line that never wraps (web: white-space nowrap), the number then the tag, 8 apart
    ticketHead: { flexDirection: "row", alignItems: "center", gap: 8 },
    headText: { ...inkType("mono", 400, 12, 17.4), color: color.textMuted, flexShrink: 0 },
    // the dishes: DM Mono 20 / 26, 8 apart
    lines: { gap: 8 },
    line: { ...inkType("mono", 400, 20, 26), color: color.mdOnSurface },
    // .ui-tag at 12 / 15.6, spacing 0.72, 3 and 8 inside; cooking: the cooking yellow with dark ink; ready: lime; placed and accepted: a muted 1.5 outline
    tag: { paddingVertical: 3, paddingHorizontal: 8, backgroundColor: color.statusCooking },
    tagReady: { backgroundColor: color.statusReady },
    tagOutline: { backgroundColor: "transparent", borderWidth: 1.5, borderColor: color.textMuted, paddingVertical: 1.5, paddingHorizontal: 6.5 },
    tagText: { ...inkType("display", 800, 12, 15.6), letterSpacing: 0.72, color: color.mdOnTertiary },
    tagTextOutline: { color: color.textMuted },
    // .ui-ticket-wait: 112 wide, at the right, DM Mono 12 muted
    wait: { width: 112, alignItems: "flex-end" },
    waitText: { ...inkType("mono", 400, 12, 17.4), color: color.textMuted, textAlign: "right" },
    cancelLine: { ...inkType("mono", 400, 12, 17.4), color: color.mdError },
    stepButton: { width: 112, paddingHorizontal: 0 },
    slip: { backgroundColor: color.card, borderWidth: 1, borderColor: color.mdOutlineVariant, padding: 18, gap: 12, boxShadow: [...shadow.elev1] },
    slipStamp: { alignItems: "flex-start" },
    bottom: { paddingHorizontal: size.gutter, paddingTop: 12, gap: 8, borderTopWidth: 1, borderTopColor: color.mdOutlineVariant, backgroundColor: color.mdBackground },
    // web's Today (ui.css 163, 348 to 352, 403, 427, 1137): rows 52 high (tall 64) with a line under; the label column has 8 above and below
    today: { paddingHorizontal: size.gutter, paddingBottom: 16 },
    group: { paddingTop: 16 },
    // web's rows are content-box: 52 (64) inside plus the 1 line, so 53 (65) in all
    row: { minHeight: 53, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, borderBottomWidth: 1, borderBottomColor: color.mdOutlineVariant },
    rowTall: { minHeight: 65 },
    rowButton: { minHeight: 52 },   // a button row is border-box in a browser: 52 with its line
    label: { flex: 1, paddingVertical: 8, gap: 2 },
    rowLabel: { ...inkType("body", 600, 16, 23.2), color: color.mdOnSurface },
    rowText: { flex: 1, ...inkType("body", 400, 16, 23.2), color: color.mdOnSurface },
    rowSub: { ...inkType("mono", 400, 12, 17.4), color: color.textMuted },
    // .ui-meta.ui-pad inside .ui-today: 14 muted, a second gutter at the sides
    // .ui-sheet-acts > .ui-row-pair: web has 12 under the lead and 20 more above the pair; the sheet's 12 gap plus 20 gives the same 32. Two equal halves 12 apart
    acts: { flexDirection: "row", gap: 12, marginTop: 20 },
    half: { flex: 1, paddingHorizontal: 12 },
    noGate: { ...inkType("body", 400, 14, 20.3), color: color.textMuted, paddingHorizontal: size.gutter },
    go: { ...inkType("body", 400, 20, 20), color: color.mdPrimary },
  }) as const;

const useKitchenStyles = () => {
  const { tokens } = useInk();
  return React.useMemo(() => StyleSheet.create(kitchenLayout(tokens) as never) as unknown as { [K in keyof ReturnType<typeof kitchenLayout>]: any }, [tokens]);
};
