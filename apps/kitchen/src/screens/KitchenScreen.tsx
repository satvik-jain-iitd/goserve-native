// The kitchen app, section for section from web origin/main (ac13c7ab):app/src/screens/KitchenScreen.tsx (boards K3 to K6):
// New tickets, Cooking, the Today tab, and one ticket (K4) over the tabs.
import React, { useCallback, useEffect, useRef, useState } from "react";
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, ActivityIndicator, Modal, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Palette, Radius, Spacing, FontFamilies } from "@goserve/design-system";
import { NoteBand, GoIcon } from "@goserve/ui-components";
import { Order, OrderStatus } from "@goserve/domain-models";
import { apiClient, realtimeBus } from "@goserve/api-client";
import { formatRupees, hhmm } from "@goserve/shared-utils";
import { OrderSheet } from "./OrderSheet";
import { KitchenTools } from "./KitchenTools";
import { PickupCodeSheet, LINES, PickupAnswer, PickupKind } from "./PickupCodeSheet";
import { KitchenGateState } from "./KitchenGate";

export type KitchenTab = "new" | "cooking" | "kitchen";

// ---- The pure part, a port of web origin/main:app/src/lib/kitchen.ts on the native Order ----

/** The web status a native status stands for; null = not the kitchen's yet (web shows an order only once it is placed and paid). */
const WEB: Record<OrderStatus, string | null> = {
  created: null, payment_pending: null, payment_failed: null,
  confirmed: "placed",
  kitchen_accepted: "accepted",
  preparing: "preparing",
  ready_for_pickup: "ready", rider_assigned: "ready",   // a rider is named, the food is still on the counter
  out_for_delivery: "out_for_delivery", arriving: "out_for_delivery",
  delivered: "delivered",
  cancelled: "cancelled",
};
export const webStatus = (status: OrderStatus): string | null => WEB[status] ?? null;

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
  onFeedback?: () => void;
  /** Web's `pickup_code_on` switch: "Enter code" shows on a Ready ticket with a rider only while it is on. Off by default, as on web. */
  pickupCodeOn?: boolean;
  /** Checks the rider's code and, when right, moves the order On the way (web: kitchenHandover). */
  onCheckCode?: (order: Order, code: string) => Promise<PickupAnswer>;
  /** The ticket whose code sheet is open at the start (tests). */
  initialCodingId?: string;
  /** The ticket that is open at the start (tests). */
  initialOpenId?: string;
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

export const KitchenScreen: React.FC<KitchenScreenProps> = ({ gate = null, initialOrders, initialTab, onFeedback, pickupCodeOn = false, onCheckCode = noCodeCheck, initialCodingId, initialOpenId, testID = "kitchen-screen" }) => {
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
    void load();
    const off = realtimeBus.subscribe<Order>("ops:refresh", () => void load());   // the mock says every order change here
    const t = setInterval(() => setMinute(hhmm(new Date())), 60_000);   // the minute tick moves "Oldest N min" and lets a cancelled stamp leave
    return () => { off(); clearInterval(t); };
  }, [load]);

  const fresh = newTickets(orders);
  const cooking = cookingTickets(orders);
  const ready = readyTickets(orders);
  cooking.forEach((o) => seen.current.add(o.id));
  const done = deliveredToday(orders, new Date(), gate ? { opens: gate.opensAt, closes: gate.closesAt } : null);
  const cash = cashByRider(done, orders, handed);
  const gone = justCancelled(orders, goneAt.current, Date.now());
  const opened = openId ? orders.find((o) => o.id === openId) ?? null : null;
  const coded = coding ? orders.find((o) => o.id === coding.id) ?? null : null;

  const step = async (o: Order) => {
    const next = nextStep(o.status);
    if (!next) return;
    setBusyId(o.id);
    setError(null);
    try {
      await apiClient.updateTicketStatus(o.id, next.to);
      await load();
      if (openId) { setOpenId(null); if (next.to === "kitchen_accepted") setTab("cooking"); }
    } catch {
      setError("Could not save. Try again.");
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
    } catch {
      return "Could not save. Try again.";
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
  const tag = (o: Order) => {
    const web = webStatus(o.status);
    return (
      <View style={[styles.tag, web === "ready" && styles.tagReady, web === "preparing" && styles.tagCooking]}>
        <Text style={[styles.tagText, web === "ready" && styles.tagTextReady]}>{staffLabel(o.status)}</Text>
      </View>
    );
  };
  const stepButton = (o: Order, next: { to: OrderStatus; label: string }) => (   // Start is an outline, Ready stays filled; same size, same place
    <TouchableOpacity
      style={[styles.btn, next.to === "preparing" && styles.btnGhost, busyId === o.id && styles.btnOff]}
      onPress={() => void step(o)} disabled={busyId === o.id} activeOpacity={0.8}
      accessibilityRole="button" accessibilityLabel={`${next.label} ${ticketNo(o)}`}
    >
      <Text style={[styles.btnText, next.to === "preparing" && styles.btnGhostText]}>{next.label}</Text>
    </TouchableOpacity>
  );
  // ponytail: the rider's "N min" is not shown; the mock has no fresh rider location with a time on it, and a guessed minute would be false.
  const riderLine = (o: Order) => o.riderName || "Rider on the way";
  const row = (o: Order) => {
    const next = nextStep(o.status);
    const placed = webStatus(o.status) === "placed";
    return (
      <View key={o.id} style={styles.ticket}>
        <TouchableOpacity onPress={() => setOpenId(o.id)} activeOpacity={0.8} accessibilityRole="button" accessibilityLabel={`Open ticket ${ticketNo(o)}`}>
          <View style={styles.ticketHead}>
            <Text style={styles.mono}>No. {ticketNo(o)} · {ticketTime(o.createdAt)}</Text>
            {tag(o)}
          </View>
          {lines(o)}
          {note(o)}
        </TouchableOpacity>
        {placed ? null   // a new order is a tap target; Accept and Decline are on its sheet
          : next ? stepButton(o, next)
          : webStatus(o.status) === "ready" && o.riderId && pickupCodeOn ? (   // board k3code
            <TouchableOpacity style={styles.btn} onPress={() => setCoding({ id: o.id, kind: "idle", line: null, reset: 0 })} activeOpacity={0.8} accessibilityRole="button" accessibilityLabel={`Enter code ${ticketNo(o)}`}>
              <Text style={styles.btnText}>Enter code</Text>
            </TouchableOpacity>
          )
          : <Text style={[styles.mono, styles.wait]}>{riderLine(o)}</Text>}
      </View>
    );
  };
  // ponytail: web's "Order declined" box for an admin's cancel is not shown; the native Order does not say who cancelled.
  const cancelledRow = (o: Order) => (
    <View key={o.id} style={[styles.ticket, styles.ticketCancelled]}>
      <View style={styles.ticketHead}><Text style={styles.mono}>No. {ticketNo(o)} · {ticketTime(o.createdAt)}</Text></View>
      {lines(o)}
      <Text style={[styles.mono, styles.cancelLine]}>{cancelLine(o)}</Text>
    </View>
  );
  const todayLine = (
    <Text style={[styles.mono, styles.foot]}>Today · {done.length} done{tab === "kitchen" ? ` · ${money(rupees(done))} cash today` : ""}</Text>
  );
  const errorNote = error ? <Text accessibilityRole="alert" style={styles.errorNote}>{error}</Text> : null;
  const top = { paddingTop: Math.max(insets.top, Spacing.base) + 6 };
  const bottom = { paddingBottom: Math.max(insets.bottom, Spacing.md) };

  if (opened && webStatus(opened.status) !== "placed") {   // K4: one ticket over the tabs
    const next = nextStep(opened.status);
    return (
      <View style={styles.screen} testID={testID}>
        <StatusBar style="dark" />
        <View style={[styles.head, styles.headTicket, top]}>
          <TouchableOpacity style={styles.back} onPress={() => setOpenId(null)} accessibilityRole="button" accessibilityLabel={`Back to ${tab === "cooking" ? "cooking" : "new"} tickets`}>
            <GoIcon.Back size={24} color={Palette.ink} />
          </TouchableOpacity>
          <Text style={[styles.h1, styles.grow]}>Ticket</Text>
          <Text style={styles.meta}>No. {ticketNo(opened)}</Text>
        </View>
        {errorNote}
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={styles.slip} accessibilityLabel={`Order ${ticketNo(opened)}`}>
            <Text style={styles.mono}>Placed {ticketTime(opened.createdAt)}</Text>
            <View style={styles.slipStamp}>{tag(opened)}</View>
            {lines(opened)}
            {note(opened)}
          </View>
        </ScrollView>
        <View style={[styles.bottom, bottom]}>{next && stepButton(opened, next)}</View>
      </View>
    );
  }

  const state = gate ? (gate.open === null ? "Unknown" : gate.open ? "Open" : "Closed") : null;
  const pastClose = !!gate && outsideHours(gate.opensAt, gate.closesAt, minute);   // after closing time the customer app shows "closed" whatever the switch says
  const head = tab === "new" ? { h: "New", meta: state ? `${state} · ${fresh.length ? `${fresh.length} new` : "quiet"}` : `${fresh.length} new` }
    : tab === "cooking" ? { h: "Cooking", meta: state ? `${state} · ${cooking.length} on the stove` : `${cooking.length} on the stove` }
    : { h: "Today", meta: gate?.name ?? "" };
  const oldest = fresh.length ? Math.max(0, Math.floor((Date.now() - Math.min(...fresh.map((o) => new Date(o.createdAt).getTime()))) / 60_000)) : 0;
  const tabs: { key: KitchenTab; label: string; Icon: typeof GoIcon.Clock; badge?: number }[] = [
    { key: "new", label: "New", Icon: GoIcon.Lightning, badge: fresh.length },
    { key: "cooking", label: "Cooking", Icon: GoIcon.Clock },
    { key: "kitchen", label: "Today", Icon: GoIcon.Chef },
  ];

  return (
    <View style={styles.screen} testID={testID}>
      <StatusBar style="dark" />
      <View style={[styles.head, top]}>
        <Text style={styles.h1}>{head.h}</Text>
        {head.meta ? (
          <View style={styles.metaRow}>
            {gate && tab !== "kitchen" && <View style={[styles.dot, gate.open && styles.dotOn]} />}
            <Text style={styles.meta}>{head.meta}</Text>
          </View>
        ) : null}
      </View>
      {/* ponytail: web's "New-order alerts are off on this phone" band and the repeating ring are not wired; they need push and sound, which this app does not have yet. */}
      {tab !== "new" && fresh.length > 0 && (   // a new order shows on every tab; a tap opens New
        <TouchableOpacity style={styles.newbar} onPress={() => setTab("new")} activeOpacity={0.88} accessibilityRole="button">
          <Text style={styles.newbarTitle}>{fresh.length === 1 ? "1 new order" : `${fresh.length} new orders`}</Text>
          <Text style={styles.newbarSee}>Oldest {oldest} min · See</Text>
        </TouchableOpacity>
      )}
      {!(opened && webStatus(opened.status) === "placed") && errorNote}
      {loading && orders.length === 0 && <ActivityIndicator style={styles.loading} color={Palette.primary} />}

      {tab === "new" && (fresh.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.emptyTitle}>No new tickets</Text>
          <Text style={styles.emptyText}>No new orders. Keep this page open.</Text>
          {todayLine}
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scroll}>{fresh.map(row)}</ScrollView>
      ))}

      {tab === "cooking" && (
        <ScrollView contentContainerStyle={styles.scroll}>
          {gone.map(cancelledRow)}
          {cooking.length === 0 && ready.length === 0 && gone.length === 0 && (
            <View style={styles.empty}>
              <Text style={styles.emptyTitle}>Nothing on the stove</Text>
              <Text style={styles.emptyText}>Accepted tickets come here. Start when the pan is on, Ready when it is packed.</Text>
            </View>
          )}
          {cooking.map(row)}
          {ready.length > 0 && (
            <View style={styles.group}>
              <Text style={styles.h2}>Ready · give to the rider</Text>
              {ready.map(row)}
            </View>
          )}
        </ScrollView>
      )}

      {tab === "kitchen" && (
        <ScrollView contentContainerStyle={styles.scroll}>
          {todayLine}
          {gate ? (
            <>
              <View style={styles.rowTall}>
                <View style={styles.grow}>
                  <Text style={styles.rowLabel}>Open for orders</Text>
                  <Text style={styles.rowSub}>
                    {gate.open === null ? "Could not read the kitchen." : !gate.open ? "Closed · customers see it now" : pastClose ? `Past ${gate.closesAt} · "closed" till opening time` : `${gate.closesAt ? `Till ${gate.closesAt} · off` : "Off"} shows "closed" at once`}
                  </Text>
                </View>
                {gate.open === null ? (
                  <TouchableOpacity style={styles.btnSmall} onPress={gate.retry} accessibilityRole="button"><Text style={styles.btnSmallText}>Try again</Text></TouchableOpacity>
                ) : (
                  <TouchableOpacity style={styles.switchHit} onPress={() => void gate.flipOpen()} activeOpacity={0.8} accessibilityRole="switch" accessibilityState={{ checked: gate.open }} accessibilityLabel="Open for orders">
                    <View style={[styles.switchTrack, gate.open && styles.switchTrackOn]}><View style={[styles.switchThumb, gate.open && styles.switchThumbOn]} /></View>
                  </TouchableOpacity>
                )}
              </View>
              <KitchenTools kitchenId={gate.kitchenId} />
              {cash.length > 0 && (
                <View style={styles.group} accessibilityLabel="Cash from riders">
                  <Text style={styles.h2}>Cash from riders</Text>
                  {cash.map((r) => {
                    const none = r.inHand + r.older === 0;
                    return (
                      <View key={r.rider} style={styles.rowTall}>
                        <View style={styles.grow}>
                          <Text style={styles.rowLabel}>{r.name}</Text>
                          <Text style={styles.rowSub}>{money(r.inHand)} in hand{r.handed > 0 ? ` · ${money(r.handed)} handed over` : ""}{r.older > 0 ? ` · older: ${money(r.older)}` : ""}</Text>
                        </View>
                        <TouchableOpacity style={[styles.btnSmall, none && styles.btnOff]} disabled={none} onPress={() => setAsking(r)} accessibilityRole="button" accessibilityLabel={`Confirm hand-over ${r.name}`}>
                          <Text style={styles.btnSmallText}>Confirm hand-over</Text>
                        </TouchableOpacity>
                      </View>
                    );
                  })}
                </View>
              )}
              <View style={styles.group} accessibilityLabel="Account">
                <Text style={styles.h2}>Account</Text>
                <View style={styles.rowTall} testID="signed-in-row">
                  <View style={styles.grow}>
                    <Text style={styles.rowLabel}>Signed in as</Text>
                    <Text style={styles.rowSub}>{gate.email ?? "This Google account"}</Text>
                  </View>
                  <TouchableOpacity style={styles.btnSmall} onPress={gate.signOut} accessibilityRole="button"><Text style={styles.btnSmallText}>Sign out</Text></TouchableOpacity>
                </View>
              </View>
              {/* ponytail: Send feedback opens nothing unless the app passes onFeedback; the kitchen app has no feedback sheet yet. */}
              <TouchableOpacity style={styles.rowTall} onPress={onFeedback} accessibilityRole="button">
                <Text style={[styles.rowLabel, styles.grow]}>Send feedback</Text>
                <Text style={styles.go}>›</Text>
              </TouchableOpacity>
            </>
          ) : <Text style={styles.emptyText}>The open switch and the dishes are on the kitchen app, after a Google sign-in.</Text>}
        </ScrollView>
      )}

      <View style={[styles.tabs, bottom]}>
        {tabs.map(({ key, label, Icon, badge }) => (
          <TouchableOpacity key={key} style={styles.tab} onPress={() => setTab(key)} activeOpacity={0.75} accessibilityRole="tab" accessibilityState={{ selected: tab === key }} accessibilityLabel={label}>
            <View>
              <Icon size={20} color={tab === key ? Palette.primary : Palette.textMuted} />
              {!!badge && <View style={styles.badge}><Text style={styles.badgeText}>{badge}</Text></View>}
            </View>
            <Text style={[styles.tabLabel, tab === key && styles.tabLabelOn]}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <OrderSheet
        order={opened}
        visible={!!opened && webStatus(opened.status) === "placed"}
        busy={busyId === opened?.id}
        error={error}
        onAccept={(o) => void step(o)}
        onDecline={decline}
        onClose={() => setOpenId(null)}
      />

      <Modal visible={!!coding && !!coded} transparent animationType="slide" onRequestClose={closeCoding}>
        <View style={styles.backdrop}>
          <TouchableOpacity style={styles.grow} activeOpacity={1} onPress={closeCoding} accessibilityLabel="Close" />
          {coding && coded && (
            <View style={[styles.codeSheet, bottom]}>
              <PickupCodeSheet short={ticketNo(coded)} ticket={coded.items.map((i) => `${i.quantity} × ${i.name}`).join(", ")}
                kind={coding.kind} line={coding.line} resetKey={coding.reset} onFull={(code) => void checkCode(coded, code)} onClose={closeCoding} />
            </View>
          )}
        </View>
      </Modal>

      <Modal visible={!!asking} transparent animationType="slide" onRequestClose={() => setAsking(null)}>
        <View style={styles.backdrop}>
          <TouchableOpacity style={styles.grow} activeOpacity={1} onPress={() => setAsking(null)} accessibilityLabel="Close" />
          {asking && (
            <View style={[styles.sheet, bottom]}>
              <Text style={styles.h1}>Confirm hand-over?</Text>
              <Text style={styles.sheetLead}>
                {money(asking.inHand + asking.older)}{asking.older > 0 ? ` (${money(asking.older)} from older days)` : ""} handed over by {asking.name}. This cannot be undone.
              </Text>
              <View style={styles.pair}>
                <TouchableOpacity style={[styles.btn, styles.btnGhost, styles.grow]} onPress={() => setAsking(null)} accessibilityRole="button"><Text style={[styles.btnText, styles.btnGhostText]}>Not now</Text></TouchableOpacity>
                <TouchableOpacity style={[styles.btn, styles.grow]} onPress={handover} accessibilityRole="button"><Text style={styles.btnText}>Confirm</Text></TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Palette.cream },
  grow: { flex: 1 },
  head: { paddingHorizontal: Spacing.base, paddingBottom: Spacing.md, borderBottomWidth: 1, borderBottomColor: Palette.hairline, gap: 2 },
  headTicket: { flexDirection: "row", alignItems: "center", gap: Spacing.sm },
  back: { width: 44, height: 44, alignItems: "center", justifyContent: "center", marginLeft: -Spacing.md },
  h1: { fontFamily: FontFamilies.display, fontSize: 22, color: Palette.ink },
  h2: { fontFamily: FontFamilies.display, fontSize: 16, color: Palette.ink },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  meta: { fontFamily: FontFamilies.mono, fontSize: 12, color: Palette.textMuted },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Palette.sage },
  dotOn: { backgroundColor: Palette.veg },
  newbar: { minHeight: 44, flexDirection: "row", justifyContent: "space-between", alignItems: "center", backgroundColor: Palette.primary, paddingHorizontal: Spacing.base },
  newbarTitle: { fontFamily: FontFamilies.display, fontSize: 14, color: Palette.onPrimary },
  newbarSee: { fontFamily: FontFamilies.mono, fontSize: 12, color: Palette.onPrimary },
  errorNote: { fontFamily: FontFamilies.bodyMedium, fontSize: 14, color: Palette.error, paddingHorizontal: Spacing.base, paddingVertical: Spacing.sm },
  loading: { marginTop: Spacing.lg },
  scroll: { padding: Spacing.base, gap: Spacing.md },
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: Spacing.lg, gap: Spacing.sm },
  empty: { alignItems: "center", paddingVertical: Spacing.xxl, gap: Spacing.sm },
  emptyTitle: { fontFamily: FontFamilies.display, fontSize: 20, color: Palette.ink },
  emptyText: { fontFamily: FontFamilies.body, fontSize: 14, lineHeight: 20, color: Palette.textMuted, textAlign: "center", maxWidth: 300 },
  mono: { fontFamily: FontFamilies.mono, fontSize: 13, color: Palette.ink },
  foot: { fontSize: 12, color: Palette.textMuted },
  ticket: { backgroundColor: Palette.paper, borderWidth: 1, borderColor: Palette.outlineVariant, borderRadius: Radius.sm, padding: Spacing.md, gap: Spacing.md },
  ticketCancelled: { borderColor: Palette.error },
  ticketHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: Spacing.sm },
  lines: { gap: Spacing.xs },
  line: { fontFamily: FontFamilies.display, fontSize: 18, color: Palette.ink },
  tag: { paddingHorizontal: Spacing.sm, paddingVertical: 2, borderWidth: 1, borderColor: Palette.outlineVariant, borderRadius: Radius.xs },
  tagCooking: { backgroundColor: Palette.statusCookingBg, borderColor: Palette.statusCooking },
  tagReady: { backgroundColor: Palette.primary, borderColor: Palette.primary },
  tagText: { fontFamily: FontFamilies.display, fontSize: 11, letterSpacing: 0.5, color: Palette.ink, textTransform: "uppercase" },
  tagTextReady: { color: Palette.onPrimary },
  wait: { color: Palette.primary, textAlign: "center", paddingVertical: Spacing.sm },
  cancelLine: { color: Palette.error },
  btn: { minHeight: 48, borderRadius: Radius.sm, borderWidth: 1.5, borderColor: Palette.primary, backgroundColor: Palette.primary, alignItems: "center", justifyContent: "center", paddingHorizontal: Spacing.base },
  btnGhost: { backgroundColor: "transparent" },
  btnOff: { opacity: 0.5 },
  btnText: { fontFamily: FontFamilies.display, fontSize: 16, color: Palette.onPrimary },
  btnGhostText: { color: Palette.primary },
  btnSmall: { minHeight: 44, borderRadius: Radius.sm, borderWidth: 1.5, borderColor: Palette.primary, alignItems: "center", justifyContent: "center", paddingHorizontal: Spacing.md },
  btnSmallText: { fontFamily: FontFamilies.display, fontSize: 13, color: Palette.primary },
  slip: { backgroundColor: Palette.paper, borderWidth: 1, borderColor: Palette.outlineVariant, borderRadius: Radius.sm, padding: Spacing.base, gap: Spacing.md },
  slipStamp: { alignItems: "flex-start" },
  bottom: { paddingHorizontal: Spacing.base, paddingTop: Spacing.md, borderTopWidth: 1, borderTopColor: Palette.hairline, backgroundColor: Palette.cream },
  group: { gap: Spacing.sm, marginTop: Spacing.sm },
  rowTall: { minHeight: 56, flexDirection: "row", alignItems: "center", gap: Spacing.md, backgroundColor: Palette.paper, borderWidth: 1, borderColor: Palette.outlineVariant, borderRadius: Radius.sm, paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm },
  rowLabel: { fontFamily: FontFamilies.display, fontSize: 15, color: Palette.ink },
  rowSub: { fontFamily: FontFamilies.mono, fontSize: 11, color: Palette.textMuted, marginTop: 2 },
  go: { fontFamily: FontFamilies.display, fontSize: 20, color: Palette.textMuted },
  switchHit: { minHeight: 44, justifyContent: "center" },
  switchTrack: { width: 48, height: 28, borderRadius: 14, backgroundColor: Palette.sage, justifyContent: "center", paddingHorizontal: 2 },
  switchTrackOn: { backgroundColor: Palette.primary },
  switchThumb: { width: 24, height: 24, borderRadius: 12, backgroundColor: Palette.paper },
  switchThumbOn: { alignSelf: "flex-end" },
  tabs: { flexDirection: "row", backgroundColor: Palette.cream, borderTopWidth: 1, borderTopColor: Palette.hairline, paddingTop: Spacing.sm },
  tab: { flex: 1, minHeight: 44, alignItems: "center", justifyContent: "center", gap: 2 },
  tabLabel: { fontFamily: FontFamilies.displayMedium, fontSize: 12, color: Palette.textMuted },
  tabLabelOn: { fontFamily: FontFamilies.display, color: Palette.primary },
  badge: { position: "absolute", top: -4, right: -10, minWidth: 16, height: 16, borderRadius: 8, backgroundColor: Palette.error, alignItems: "center", justifyContent: "center", paddingHorizontal: 3 },
  badgeText: { fontFamily: FontFamilies.mono, fontSize: 10, color: Palette.onPrimary },
  backdrop: { flex: 1, backgroundColor: "rgba(38, 53, 40, 0.45)" },
  sheet: { backgroundColor: Palette.paper, borderTopLeftRadius: Radius.md, borderTopRightRadius: Radius.md, padding: Spacing.base, gap: Spacing.md },
  codeSheet: { backgroundColor: Palette.paper, borderTopLeftRadius: Radius.md, borderTopRightRadius: Radius.md },
  sheetLead: { fontFamily: FontFamilies.body, fontSize: 15, lineHeight: 22, color: Palette.ink },
  pair: { flexDirection: "row", gap: Spacing.md },
});
