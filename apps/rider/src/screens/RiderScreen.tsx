// The rider app, section for section from web origin/main:app/src/screens/RiderScreen.tsx (boards R3 to R9):
// one delivery in hand (Delivery), today's cash (Today), and Me.
import React, { useCallback, useEffect, useRef, useState } from "react";
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, ActivityIndicator, Modal, Linking, Image, BackHandler, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import Svg, { Path } from "react-native-svg";
import { Palette, Radius, Spacing, FontFamilies } from "@goserve/design-system";
import { GoIcon } from "@goserve/ui-components";
import { Order, OrderStatus } from "@goserve/domain-models";
import { apiClient, realtimeBus } from "@goserve/api-client";
import { formatRupees, hhmm, KITCHEN_HUB } from "@goserve/shared-utils";
import { RiderGateState } from "./RiderGate";
import MoneyNotCollectedSheet from "./MoneyNotCollectedSheet";
import DoorCodeSheet from "./DoorCodeSheet";

export type RiderTab = "job" | "today" | "me";
export type DoorMethod = "cash" | "upi_door";
export type KitchenCard = { lat?: number | null; lng?: number | null; phone?: string | null; closes?: string | null };

// ---- The pure part, a port of web origin/main:app/src/lib/kitchen.ts, rider.ts and riderMap.ts on the native Order ----

/** The web status a native status stands for; null = not the rider's (web's rider sees Ready, On the way and Delivered only). */
const WEB: Partial<Record<OrderStatus, "ready" | "out_for_delivery" | "delivered" | "cancelled">> = {
  ready_for_pickup: "ready", rider_assigned: "ready",   // a rider is named, the food is still on the counter
  out_for_delivery: "out_for_delivery", arriving: "out_for_delivery",   // native "arriving" = web's order.arriving event on an On the way order
  delivered: "delivered",
  cancelled: "cancelled",
};
export const webStatus = (status: OrderStatus) => WEB[status] ?? null;

export const orderNo = (o: Pick<Order, "id" | "displayId">): string => o.displayId || o.id.slice(0, 8);
export const firstName = (name: string | null | undefined): string => (name ?? "").trim().split(/\s+/)[0] || "customer";
export const addressLine = (o: Pick<Order, "address">): string =>
  [o.address.houseNumber, o.address.streetName, o.address.landmark].filter(Boolean).join(", ");
const money = (r: number) => formatRupees(Math.round(r * 100));   // the native Order holds rupees; formatRupees takes paise
const total = (o: Order) => o.pricing?.grandTotal ?? 0;

const STUCK_MS = 12 * 3600_000;   // an order older than this is stuck: it goes after the fresh ones, so it cannot hide a new job
/** The rider's jobs: Ready and On the way; fresh first, then oldest first (the job in hand is the one waiting longest). */
export const riderJobs = (orders: Order[], now: number = Date.now()): Order[] => {
  const stuck = (o: Order) => now - Date.parse(o.createdAt) > STUCK_MS;
  return orders.filter((o) => webStatus(o.status) === "ready" || webStatus(o.status) === "out_for_delivery")
    .sort((a, b) => Number(stuck(a)) - Number(stuck(b)) || a.createdAt.localeCompare(b.createdAt));
};

export const deliveredAt = (o: Order): string => (o.actualDeliveryTime && !isNaN(Date.parse(o.actualDeliveryTime)) ? o.actualDeliveryTime : o.createdAt);
/** The orders delivered today, by the phone's clock, newest first. */
export const deliveredToday = (orders: Order[], now = new Date()): Order[] =>
  orders.filter((o) => o.status === "delivered" && new Date(deliveredAt(o)).toDateString() === now.toDateString())
    .sort((a, b) => deliveredAt(b).localeCompare(deliveredAt(a)));

export type Paid = Record<string, DoorMethod>;   // order id to how the rider said it was paid at the door
const paidOnline = (o: Order) => o.paymentMethod !== "cod";   // web: payment_method "online" and paid_at
/** The cash the rider holds from today's deliveries, in rupees: pay-at-door orders not marked UPI (web: paid_by unset or "cash"). */
export const cashInHand = (today: Order[], paid: Paid = {}): number =>
  today.filter((o) => !paidOnline(o) && paid[o.id] !== "upi_door").reduce((n, o) => n + total(o), 0);
export const paidLabel = (p: string | null | undefined) => (p === "upi_door" ? "Paid by UPI" : p === "cash" ? "Cash collected" : "Collected");   // never guess cash
export const paidShort = (p: string | null | undefined) => (p === "upi_door" ? "UPI" : p === "cash" ? "Cash" : "Collected");

export const DOOR_NEAR_M = 150;   // within this many metres of the pin the Arriving button shows
export const DOOR_ASK_M = 300;    // "I am at the door" from farther than this asks first
export function metres(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const r = (d: number) => (d * Math.PI) / 180;
  const a = Math.sin(r(lat2 - lat1) / 2) ** 2 + Math.cos(r(lat1)) * Math.cos(r(lat2)) * Math.sin(r(lng2 - lng1) / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(a));
}
export const distanceText = (m: number): string => (m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1)} km`);

const pinOf = (o: Order) => {
  const p = o.address.location;
  return p && typeof p.latitude === "number" && typeof p.longitude === "number" ? { lat: p.latitude, lng: p.longitude } : null;
};
const mapsTo = (lat: number, lng: number) => `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=two-wheeler`;

// ---- The screen ----

export interface RiderScreenProps {
  gate?: RiderGateState | null;
  /** The orders to show before the first read (tests, a warm start). */
  initialOrders?: Order[];
  initialTab?: RiderTab;
  /** A warm start on the Delivered slip or on Collect payment (tests). */
  initialView?: { doneId?: string; collectId?: string };
  // ponytail: the next six are not read from a server (the mock client has no settings); the app passes them when it has them.
  methods?: DoorMethod[];        // the ways to collect at the door that the admin has on
  qrUrl?: string | null;         // the UPI QR the admin uploaded
  dropCodeOn?: boolean;          // the customer's code switch
  pickupCode?: string | null;    // the hand-over code the rider tells the kitchen (the pick-up code switch)
  kitchen?: KitchenCard | null;
  supportPhone?: string | null;
  onFeedback?: () => void;
  testID?: string;
}

const getInitialRiderTab = (): RiderTab => {
  if (Platform.OS === "web" && typeof window !== "undefined" && window.location?.search) {
    const t = new URLSearchParams(window.location.search).get("tab");
    if (t === "job" || t === "today" || t === "me") return t;
  }
  return "job";
};

const Tick = () => <Svg width={18} height={18} viewBox="0 0 24 24" fill="none"><Path d="M5 12.5l4.5 4.5L19 7.5" stroke={Palette.onPrimary} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" /></Svg>;
const NavArrow = () => <Svg width={22} height={22} viewBox="0 0 24 24" fill="none"><Path d="M3 11 21 3l-8 18-2-8-8-2z" stroke={Palette.onPrimary} strokeWidth={2} strokeLinejoin="round" /></Svg>;

const DEFAULT_METHODS: DoorMethod[] = ["cash"];
const DEFAULT_KITCHEN: KitchenCard = { lat: KITCHEN_HUB.latitude, lng: KITCHEN_HUB.longitude };   // ponytail: the sample kitchen, until the server gives the rider's kitchen (no phone, no hours)

export const RiderScreen: React.FC<RiderScreenProps> = ({
  gate = null, initialOrders, initialTab, initialView, methods = DEFAULT_METHODS, qrUrl = null, dropCodeOn = false, pickupCode = null,
  kitchen = DEFAULT_KITCHEN, supportPhone = null, onFeedback, testID = "rider-screen",
}) => {
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<RiderTab>(() => initialTab ?? getInitialRiderTab());
  const [orders, setOrders] = useState<Order[]>(initialOrders ?? []);
  const [loading, setLoading] = useState(!initialOrders);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [doneId, setDoneId] = useState<string | null>(initialView?.doneId ?? null);   // the slip just delivered stays until "Next delivery"
  const [collectId, setCollectId] = useState<string | null>(initialView?.collectId ?? null);   // "Collect" opens Collect payment first
  const [changeId, setChangeId] = useState<string | null>(null);
  // ponytail: how it was paid at the door lives on this screen only (the native Order has no paid_by); it is lost when the app closes.
  const [paid, setPaid] = useState<Paid>({});
  const [toldAt, setToldAt] = useState<Record<string, string>>({});   // order id to when Arriving was sent
  const [brokenQr, setBrokenQr] = useState<string | null>(null);
  const [moneyOpen, setMoneyOpen] = useState(false);
  const [moneyCode, setMoneyCode] = useState(false);   // the customer's code sheet for Money not collected
  const [door, setDoor] = useState<{ id: string; method: DoorMethod } | null>(null);   // the customer's code sheet
  const [refuse, setRefuse] = useState<Order | null>(null);
  const [ticked, setTicked] = useState<Set<string>>(() => new Set());
  const [tripIds, setTripIds] = useState<string[] | null>(null);
  const [here, setHere] = useState<{ lat: number; lng: number } | "none" | null>(null);   // null: still finding the phone's place
  const [doorTap, setDoorTap] = useState<string | null>(null);
  const [doorAsk, setDoorAsk] = useState<{ id: string; text: string } | null>(null);
  const nearSeen = useRef<string | null>(null);   // once near, Arriving stays for that order

  const load = useCallback(async () => {
    try {
      setOrders([...(await apiClient.getRiderJobs())]);
    } catch {
      setError("Could not read the orders. Try again.");
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void load();
    return realtimeBus.subscribe<Order>("ops:refresh", () => void load());   // the mock says every order change here
  }, [load]);

  const jobs = riderJobs(orders);
  // While a trip's pickups run, the packets still at the kitchen stay on Pick up; never On the way with a packet left.
  const job = (tripIds ? jobs.find((o) => webStatus(o.status) === "ready" && tripIds.includes(o.id)) : undefined) ?? jobs[0] ?? null;
  const done = doneId ? orders.find((o) => o.id === doneId) ?? null : null;
  const today = deliveredToday(orders);
  const cash = cashInHand(today, paid);
  const isReady = (o: Order | null) => !!o && webStatus(o.status) === "ready";
  const arrived = (o: Order) => o.status === "arriving" || !!toldAt[o.id];

  /** One save on the mock client, then a fresh read. True when it worked. */
  const save = async (o: Order, run: () => Promise<void>): Promise<boolean> => {
    setBusyId(o.id);
    setError(null);
    try {
      await run();
      await load();
      return true;
    } catch {
      setError("Could not save. Try again.");
      return false;
    } finally {
      setBusyId(null);
    }
  };
  const pickUp = (o: Order) => save(o, () => apiClient.updateTripStatus(o.id, "out_for_delivery"));
  const sayArriving = async (o: Order) => {
    if (await save(o, () => apiClient.updateTripStatus(o.id, "arriving"))) setToldAt((cur) => ({ ...cur, [o.id]: cur[o.id] ?? new Date().toISOString() }));
  };
  const finish = (o: Order, method?: DoorMethod) => {
    if (method) setPaid((cur) => ({ ...cur, [o.id]: method }));
    setCollectId(null); setMoneyOpen(false); setMoneyCode(false); setDoor(null); setDoneId(o.id);
  };
  const deliver = async (o: Order, method?: DoorMethod) => {
    if (dropCodeOn && method) { setDoor({ id: o.id, method }); return; }   // the customer's code switch is on: the code sheet delivers
    if (await save(o, () => apiClient.updateTripStatus(o.id, "delivered"))) finish(o, method);
  };
  // ponytail: no server code check in native yet; any 4 digits mark Delivered. Swap for the web verify RPC when api-client has it.
  // It ends the flow itself: once the order is Delivered it leaves the jobs, so the sheet is gone before it could call back.
  const verifyAndDeliver = (o: Order, method?: DoorMethod) => async () => {
    if (!(await save(o, () => apiClient.updateTripStatus(o.id, "delivered")))) return { kind: "net" as const };
    finish(o, method);
    return { kind: "ok" as const };
  };
  const pickAll = async (trip: Order[]) => {   // each packet is its own save, in turn; the first one that fails stops the rest
    setTripIds(trip.map((o) => o.id));
    let failed = false;
    for (const o of trip) { if (!(await pickUp(o))) { failed = true; break; } }
    if (!failed) { setTripIds(null); setTicked(new Set()); }
  };
  const toggle = (id: string) => setTicked((cur) => { const next = new Set(cur); if (next.has(id)) next.delete(id); else next.add(id); return next; });

  // The bottom zone holds one button at a time. Far from the pin: the distance and "I am at the door".
  // Near, or no pin, or no place from the phone: Arriving. After Arriving: "Say at the door" and Collect.
  const watchId = job && !isReady(job) && pinOf(job) && !arrived(job) ? job.id : null;
  useEffect(() => {
    if (!watchId) return;
    // ponytail: the phone's place is read only where navigator.geolocation exists (Expo web). The rider app has no expo-location yet,
    // so on a phone it takes web's own "no place" path: straight to Arriving, no distance line.
    const nav: any = (globalThis as any).navigator;
    let watch: number | null = null;
    let gone = false;
    const none = () => { if (!gone) setHere("none"); };   // a rider is never stuck on step 1
    if (!nav?.geolocation || !nav.permissions) { none(); return; }
    void nav.permissions.query({ name: "geolocation" }).then((perm: { state: string }) => {
      if (gone) return;
      if (perm.state !== "granted") { none(); return; }
      watch = nav.geolocation.watchPosition((at: any) => { if (!gone) setHere({ lat: at.coords.latitude, lng: at.coords.longitude }); }, none, { enableHighAccuracy: true, maximumAge: 10_000 });
    }).catch(none);
    return () => { gone = true; if (watch !== null) nav.geolocation.clearWatch(watch); };
  }, [watchId]);
  const doorOf = (o: Order) => {
    const pin = pinOf(o);
    const at = here && here !== "none" ? here : null;
    const away = pin && at ? metres(at.lat, at.lng, pin.lat, pin.lng) : null;
    if (away !== null && away <= DOOR_NEAR_M) nearSeen.current = o.id;
    const step = arrived(o) ? 3 : !pin || here === "none" || doorTap === o.id || nearSeen.current === o.id ? 2 : 1;
    return { step, away, awayText: away === null ? null : distanceText(away) };
  };
  // ponytail: web logs a far "I am at the door" tap on the server (rider_at_door); the mock client has nowhere to keep it.
  const tapDoor = (o: Order, away: number | null, text: string | null) => (away !== null && away > DOOR_ASK_M ? setDoorAsk({ id: o.id, text: text ?? "far" }) : setDoorTap(o.id));

  const changing = changeId && done?.id === changeId ? done : null;   // Change opens the same choices again
  const collecting = changing ?? (collectId ? jobs.find((o) => o.id === collectId) ?? null : null);
  const onPay = !!collecting && (!!changing || !done);
  const payBack = () => (changing ? setChangeId(null) : setCollectId(null));
  useEffect(() => {   // the phone's Back does what the header arrow does
    if (!onPay) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => { payBack(); return true; });
    return () => sub.remove();
  }, [onPay, !!changing]);

  const top = { paddingTop: Math.max(insets.top, Spacing.base) + 6 };
  const bottom = { paddingBottom: Math.max(insets.bottom, Spacing.md) };
  const riderFirst = (gate?.name ?? "").trim().split(/\s+/)[0];
  const todayLine = <Text style={[styles.mono, styles.foot]}>Today · {today.length} delivered</Text>;
  const waiting = (n: number) => (n > 0 ? <Text style={[styles.mono, styles.foot]}>{n} more waiting</Text> : null);
  const rule = <View style={styles.rule} />;
  const totalRow = (label: string, amount: string, id?: string) => (
    <View style={styles.totalRow}><Text style={styles.totalLabel}>{label}</Text><Text style={styles.totalAmount} testID={id}>{amount}</Text></View>
  );
  const btn = (text: string, onPress: () => void, o: { ghost?: boolean; danger?: boolean; off?: boolean; grow?: boolean; label?: string } = {}) => (
    <TouchableOpacity
      style={[styles.btn, o.ghost && styles.btnGhost, o.danger && styles.btnDanger, o.off && styles.btnOff, o.grow && styles.grow]}
      onPress={onPress} disabled={o.off} activeOpacity={0.8} accessibilityRole="button" accessibilityLabel={o.label ?? text}
    >
      <Text style={[styles.btnText, o.ghost && styles.btnGhostText]}>{text}</Text>
    </TouchableOpacity>
  );
  const sheet = (open: boolean, title: string, onClose: () => void, children: React.ReactNode) => (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <TouchableOpacity style={styles.grow} activeOpacity={1} onPress={onClose} accessibilityLabel="Close" />
        <View style={[styles.sheet, bottom]}>
          <View style={styles.sheetHead}>
            <Text style={[styles.h1, styles.grow]}>{title}</Text>
            <TouchableOpacity style={styles.hit} onPress={onClose} accessibilityRole="button"><Text style={styles.link}>Close</Text></TouchableOpacity>
          </View>
          {children}
        </View>
      </View>
    </Modal>
  );
  const tickRow = (o: Order, i: number) => (
    <React.Fragment key={o.id}>
      {i > 0 && rule}
      <TouchableOpacity style={styles.tickRow} onPress={() => toggle(o.id)} activeOpacity={0.8} accessibilityRole="checkbox" accessibilityState={{ checked: ticked.has(o.id) }}>
        <View style={[styles.tick, ticked.has(o.id) && styles.tickOn]}>{ticked.has(o.id) && <Tick />}</View>
        <View style={styles.grow}>
          <View style={styles.tickTop}><Text style={styles.tickNo}>{orderNo(o)}</Text><Text style={styles.mono}>{money(total(o))}</Text></View>
          <Text style={styles.body}>{o.items.map((x) => `${x.quantity} × ${x.name}`).join(", ")}</Text>
          <Text style={styles.muted}>{addressLine(o)}</Text>
        </View>
      </TouchableOpacity>
    </React.Fragment>
  );

  const jobView = () => {
    if (loading && orders.length === 0) return <ActivityIndicator style={styles.loading} color={Palette.primary} />;
    if (collecting && onPay) {   // Collect payment: the rider says how it was paid, and that marks the order delivered
      const amount = money(total(collecting));
      const busy = busyId === collecting.id;
      const pick = (m: DoorMethod) => (changing ? (setPaid((cur) => ({ ...cur, [changing.id]: m })), setChangeId(null)) : void deliver(collecting, m));
      const qrShown = qrUrl && brokenQr !== qrUrl ? qrUrl : null;   // a picture that will not load counts as no QR
      const upiOn = methods.includes("upi_door");
      const upi = upiOn && qrShown !== null;   // no QR to show: no UPI button either
      // ponytail: web's "Checking how this customer can pay…" and "We could not check how to collect. Try again." are not shown; nothing is read from a server here.
      return (
        <>
          <ScrollView contentContainerStyle={styles.scroll}>
            <View style={styles.slip} accessibilityLabel={`Collect payment ${orderNo(collecting)}`}>
              <View style={styles.slipHead}><Text style={styles.mono}>Collect payment</Text><Text style={styles.mono}>{collecting.customerName || "The customer"}</Text></View>
              {totalRow("To collect", amount, "collect-total")}
              {upi && <Image source={{ uri: qrShown! }} style={styles.qr} accessibilityLabel="UPI QR to scan" onError={() => setBrokenQr(qrUrl)} />}
              {upi && <Text style={styles.muted}>Pehle paisa, phir button.</Text>}
              {upiOn && !upi && <Text style={styles.muted}>UPI at the door has no QR yet. Take cash, or ask the admin to upload the QR.</Text>}
              {!changing && (
                <TouchableOpacity style={styles.hit} onPress={() => setMoneyOpen(true)} accessibilityRole="button">
                  <Text style={styles.link}>Money not collected?</Text>
                </TouchableOpacity>
              )}
            </View>
          </ScrollView>
          <View style={[styles.bottom, styles.pair]}>
            {methods.includes("cash") && btn("Took cash", () => pick("cash"), { off: busy, grow: true })}
            {upi && btn("Paid by UPI", () => pick("upi_door"), { off: busy, grow: true })}
          </View>
        </>
      );
    }
    if (done) return (   // the Delivered slip: the customer's name only, Change, the cash he holds, and a true next step
      <>
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={styles.slip} accessibilityLabel={`Order ${orderNo(done)}`}>
            <Text style={styles.mono}>{done.customerName || "Customer"}</Text>
            <View style={styles.stamp}><Text style={styles.stampText}>Delivered</Text></View>
            <Text style={styles.body}>At the door <Text style={styles.bold}>{hhmm(deliveredAt(done))}</Text></Text>
            {rule}
            {totalRow(paidLabel(paid[done.id]), money(total(done)))}
            {/* ponytail: Change is offered until the app closes; web closes it at the night's hand-over, which the mock client does not have. */}
            {paid[done.id] && (
              <TouchableOpacity style={styles.hit} onPress={() => setChangeId(done.id)} accessibilityRole="button"><Text style={styles.link}>Change</Text></TouchableOpacity>
            )}
          </View>
          <Text style={[styles.mono, styles.foot]}>Cash aapke paas {money(cash)}</Text>
        </ScrollView>
        <View style={styles.bottom}>
          {!job && <Text style={styles.next}>Koi order nahin · kitchen par lautein</Text>}
          {btn(job ? "Next delivery" : "Done", () => setDoneId(null))}
        </View>
      </>
    );
    if (job && isReady(job)) {
      // ponytail: the mock has one kitchen, so every Ready packet is one trip; group by kitchen id when there is a second one.
      const trip = jobs.filter(isReady);
      if (trip.length > 1) {   // every ready packet goes in one trip; each is ticked into the bag
        // ponytail: web's code mode for a trip (one hand-over code per packet, no button) is not ported; it needs the pick-up code switch on a server.
        const left = trip.filter((o) => !ticked.has(o.id)).length;
        return (
          <>
            <ScrollView contentContainerStyle={styles.scroll}>
              <View style={styles.slip} accessibilityLabel="Pick up, this trip">
                <Text style={styles.kicker}>This trip · {trip.length} packets</Text>
                {trip.map(tickRow)}
                {rule}
                {totalRow(`To collect, ${trip.length} doors`, money(trip.reduce((n, o) => n + total(o), 0)))}
              </View>
              {waiting(jobs.length - trip.length)}
            </ScrollView>
            <View style={styles.bottom}>
              {left > 0 && <Text style={styles.next}>{left} packet baaki · thaile me rakh kar tick karein</Text>}
              {btn("Picked up all", () => void pickAll(trip), { off: left > 0 || busyId !== null })}
            </View>
          </>
        );
      }
      return (   // one order alone
        <>
          <ScrollView contentContainerStyle={styles.scroll}>
            <View style={styles.slip} accessibilityLabel={`Pick up order ${orderNo(job)}`}>
              <Text style={styles.kicker}>Order number</Text>
              <Text style={styles.pickNo}>{orderNo(job)}</Text>
              {job.items.map((x, n) => <Text key={x.id || n} style={styles.body}>{x.quantity} × {x.name}</Text>)}
              {rule}
              <Text style={styles.kicker}>Deliver to</Text>
              <Text style={styles.body}>{addressLine(job)}</Text>
              {rule}
              {totalRow("To collect at door", money(total(job)))}
            </View>
            {pickupCode && (   // the code for the kitchen under the slip
              <View style={styles.code} testID="pickup-code">
                <Text style={styles.h2}>Code for the kitchen</Text>
                <Text style={styles.codeDigits}>{pickupCode}</Text>
              </View>
            )}
            {waiting(jobs.length - 1)}
          </ScrollView>
          <View style={styles.bottom}>
            {pickupCode
              ? <Text style={styles.next}>Tell this code to the kitchen.{"\n"}The order goes On the way by itself.</Text>
              : btn("Picked up", () => void pickUp(job), { off: busyId === job.id, label: `Pick up ${orderNo(job)}` })}
          </View>
        </>
      );
    }
    if (job) {   // on the way
      const d = doorOf(job);
      const pin = pinOf(job);
      const name = firstName(job.customerName);
      const online = paidOnline(job);
      return (
        <>
          <ScrollView contentContainerStyle={styles.scroll}>
            <View style={styles.slip} accessibilityLabel={`Order ${orderNo(job)}`}>
              <View style={styles.who}>
                <View style={styles.grow}>
                  <Text style={styles.whoName}>{job.customerName || "The customer"}</Text>
                  <Text style={styles.body}>{addressLine(job)}</Text>
                </View>
                {!!job.customerPhone && (
                  <TouchableOpacity style={[styles.round, styles.roundGhost]} onPress={() => void Linking.openURL(`tel:${job.customerPhone.replace(/\s+/g, "")}`)} accessibilityRole="button" accessibilityLabel={`Call ${name}`}>
                    <GoIcon.Phone size={20} color={Palette.primary} />
                  </TouchableOpacity>
                )}
                {pin && (
                  <TouchableOpacity style={styles.round} onPress={() => void Linking.openURL(mapsTo(pin.lat, pin.lng))} accessibilityRole="button" accessibilityLabel="Navigate">
                    <NavArrow />
                  </TouchableOpacity>
                )}
              </View>
              {/* ponytail: nothing in the native app fills deliveryNotes yet (web: orders.instructions), so the note stays hidden until the customer app sends it. */}
              {!!job.deliveryNotes?.trim() && <Text style={styles.body}><Text style={styles.kicker}>Note ·</Text> {job.deliveryNotes.trim()}</Text>}
              {rule}
              {totalRow(online ? "Paid online" : "To collect at door", money(total(job)))}
              <View style={styles.cantRow}>
                <TouchableOpacity style={styles.hit} disabled={busyId === job.id} onPress={() => setRefuse(job)} accessibilityRole="button"><Text style={styles.link}>Could not deliver?</Text></TouchableOpacity>
                {supportPhone && d.step !== 3 && (
                  <TouchableOpacity style={styles.hit} onPress={() => void Linking.openURL(`tel:${supportPhone}`)} accessibilityRole="button"><Text style={styles.link}>Call GoServe</Text></TouchableOpacity>
                )}
              </View>
            </View>
            {d.step === 3 && (
              <View style={styles.say} accessibilityLabel="Say at the door">
                <Text style={styles.kicker}>Say at the door</Text>
                <Text style={styles.body}>Namaste sir, main {riderFirst ? `${riderFirst}, ` : ""}GoServe kitchen team se. Thank you for ordering.</Text>
              </View>
            )}
            {waiting(jobs.length - 1)}
          </ScrollView>
          <View style={styles.bottom}>
            {d.step === 1 && (
              <>
                {d.awayText && <Text style={styles.next}>{d.awayText} to the door</Text>}
                <TouchableOpacity style={[styles.hit, styles.centerSelf]} onPress={() => tapDoor(job, d.away, d.awayText)} accessibilityRole="button"><Text style={styles.link}>I am at the door</Text></TouchableOpacity>
              </>
            )}
            {d.step === 2 && d.awayText && <Text style={styles.next}>{d.awayText} to the door</Text>}
            {d.step === 2 && btn(`Arriving · tell ${name}`, () => void sayArriving(job), { off: busyId === job.id, label: `Arriving ${orderNo(job)}` })}
            {d.step === 3 && toldAt[job.id] && <Text style={styles.next}>{name} was told at {hhmm(toldAt[job.id])}</Text>}
            {d.step === 3 && supportPhone && btn("Call support", () => void Linking.openURL(`tel:${supportPhone}`), { ghost: true })}
            {d.step === 3 && btn(online ? "Delivered" : "Collect", () => (online ? void deliver(job) : setCollectId(job.id)), { off: busyId === job.id })}
          </View>
        </>
      );
    }
    // ponytail: web's "Order cancelled · OK" line for an admin's cancel is not shown; the native Order does not say who cancelled.
    if (gate && !gate.online) return (
      <>
        <View style={styles.center}>
          <Text style={styles.emptyTitle}>You are offline</Text>
          <Text style={styles.emptyText}>While online, this phone shares your location.</Text>
          {todayLine}
        </View>
        <View style={styles.bottom}>{btn("Go online", () => void gate.flipOnline())}</View>
      </>
    );
    return (
      <>
        <View style={styles.center}>
          <Text style={styles.emptyTitle}>Waiting for a delivery</Text>
          <Text style={styles.emptyText}>No deliveries yet. Keep this page open.</Text>
          {todayLine}
        </View>
        {gate && <View style={styles.bottom}>{btn("Go offline", () => void gate.flipOnline(), { ghost: true })}</View>}
      </>
    );
  };

  const head = tab === "job"
    ? (job && !done && isReady(job) ? { h: "Pick up", meta: "Ready" }
      : job || done ? { h: job && !done ? "On the way" : "Delivery", meta: `No. ${orderNo((done ?? job)!)}` }
      : { h: "Deliveries", meta: gate ? (gate.online ? "Online" : "Offline") : "" })
    : tab === "today" ? { h: "Today", meta: `${today.length} delivered` } : { h: "Me", meta: gate?.name ?? "" };
  const tabs: { key: RiderTab; label: string; Icon: typeof GoIcon.Scooter }[] = [
    { key: "job", label: "Delivery", Icon: GoIcon.Scooter },
    { key: "today", label: "Today", Icon: GoIcon.History },
    { key: "me", label: "Me", Icon: GoIcon.User },
  ];
  const row = (label: string, onPress?: () => void) => (
    <TouchableOpacity style={styles.row} onPress={onPress} accessibilityRole="button">
      <Text style={[styles.rowLabel, styles.grow]}>{label}</Text>
      <Text style={styles.go}>›</Text>
    </TouchableOpacity>
  );
  const moneyOrder = moneyOpen || moneyCode ? collecting : null;
  const doorOrder = door ? jobs.find((o) => o.id === door.id) ?? null : null;
  const asked = doorAsk ? jobs.find((o) => o.id === doorAsk.id) ?? null : null;

  return (
    <View style={styles.screen} testID={testID}>
      <StatusBar style="dark" />
      <View style={[styles.head, top]}>
        {tab === "job" && onPay && (
          <TouchableOpacity style={styles.back} onPress={payBack} accessibilityRole="button" accessibilityLabel="Back"><GoIcon.Back size={24} color={Palette.ink} /></TouchableOpacity>
        )}
        <Text style={[styles.h1, styles.grow]}>{head.h}</Text>
        {head.meta ? (
          <View style={styles.metaRow}>
            {tab === "job" && !job && !done && gate && <View style={[styles.dot, gate.online && styles.dotOn]} />}
            <Text style={styles.meta}>{head.meta}</Text>
          </View>
        ) : null}
      </View>
      {error && <Text accessibilityRole="alert" style={styles.errorNote}>{error}</Text>}

      {tab === "job" && jobView()}

      {tab === "today" && (
        <ScrollView contentContainerStyle={styles.scroll}>
          {/* ponytail: web's "Purana cash baaki", "Aaj ka incentive", "Handed over" and "Pichhle din" rows are not shown; the mock client has no hand-over stamp, no incentive rate and no past days (web hides them too when their numbers are 0 or off). */}
          <View style={styles.row} testID="cash">
            <View style={styles.grow}>
              <Text style={styles.rowLabel}>Cash aapke paas</Text>
              <Text style={styles.rowSub}>Aaj raat kitchen me jama karein{kitchen?.closes ? ` · ${kitchen.closes} tak` : ""}</Text>
            </View>
            <Text style={styles.cash}>{money(cash)}</Text>
          </View>
          {today.length === 0 && (
            <View style={styles.empty}>
              <Text style={styles.emptyTitle}>No deliveries yet today</Text>
              <Text style={styles.emptyText}>Each delivery lands here with its cash.</Text>
            </View>
          )}
          {today.map((o) => (   // a row opens its Delivered slip
            <TouchableOpacity key={o.id} style={styles.row} onPress={() => { setChangeId(null); setDoneId(o.id); setTab("job"); }} accessibilityRole="button">
              <View style={styles.grow}>
                <Text style={styles.rowSub}>No. {orderNo(o)} · {hhmm(deliveredAt(o))}</Text>
                <Text style={styles.rowLabel}>{o.customerName || "Customer"} · {addressLine(o)}</Text>
              </View>
              <View style={styles.rowEnd}>
                <Text style={styles.mono}>{money(total(o))}</Text>
                <Text style={styles.rowSub}>{paidShort(paid[o.id])}</Text>
              </View>
              <Text style={styles.go}>›</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      {tab === "me" && (   // rows only; going online or offline lives on the Delivery tab
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={styles.row}><Text style={[styles.rowLabel, styles.grow]}>Phone</Text><Text style={styles.rowSub}>{gate?.phone || "Not saved yet"}</Text></View>
          {typeof kitchen?.lat === "number" && typeof kitchen?.lng === "number" && row("Kitchen ka raasta", () => void Linking.openURL(mapsTo(kitchen.lat!, kitchen.lng!)))}
          {kitchen?.phone && row("Kitchen ko call", () => void Linking.openURL(`tel:${kitchen.phone}`))}
          {/* ponytail: Send feedback opens nothing unless the app passes onFeedback; the rider app has no feedback sheet yet. */}
          {row("Send feedback", onFeedback)}
          {gate && row("Sign out", gate.signOut)}
        </ScrollView>
      )}

      <View style={[styles.tabs, bottom]}>
        {tabs.map(({ key, label, Icon }) => (
          <TouchableOpacity key={key} style={styles.tab} onPress={() => setTab(key)} activeOpacity={0.75} accessibilityRole="tab" accessibilityState={{ selected: tab === key }} accessibilityLabel={label}>
            <Icon size={20} color={tab === key ? Palette.primary : Palette.textMuted} />
            <Text style={[styles.tabLabel, tab === key && styles.tabLabelOn]}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {sheet(!!asked, doorAsk ? `You are ${doorAsk.text} away. Still at the door?` : "", () => setDoorAsk(null), (
        <View style={styles.pair}>
          {btn("Back", () => setDoorAsk(null), { ghost: true, grow: true })}
          {btn("Yes", () => { if (asked) setDoorTap(asked.id); setDoorAsk(null); }, { grow: true })}
        </View>
      ))}
      {sheet(!!refuse, `Mark order ${refuse ? orderNo(refuse) : ""} as not delivered?`, () => setRefuse(null), (
        <>
          <Text style={styles.body}>The customer refused it or was not there.</Text>
          <View style={styles.pair}>
            {btn("Not delivered", () => { const o = refuse!; setRefuse(null); void save(o, () => apiClient.cancelOrder(o.id, "refused_at_door")); }, { danger: true, grow: true })}
            {btn("Go back", () => setRefuse(null), { ghost: true, grow: true })}
          </View>
        </>
      ))}
      {moneyOpen && moneyOrder && (
        <MoneyNotCollectedSheet short={orderNo(moneyOrder)} amount={money(total(moneyOrder))} busy={busyId === moneyOrder.id} error={error} onClose={() => setMoneyOpen(false)}
          // ponytail: the order is saved as Delivered, but the reason and the note are dropped; the native Order has no money-due fields (web: money_due_reason, money_due_note).
          onSubmit={() => { if (dropCodeOn) { setMoneyOpen(false); setMoneyCode(true); } else void deliver(moneyOrder); }} />
      )}
      {moneyCode && moneyOrder && (
        <DoorCodeSheet orderId={moneyOrder.id} short={orderNo(moneyOrder)} supportPhone={supportPhone} onClose={() => setMoneyCode(false)}
          verify={verifyAndDeliver(moneyOrder)} onDelivered={() => {}} />
      )}
      {door && doorOrder && (
        <DoorCodeSheet orderId={doorOrder.id} short={orderNo(doorOrder)} supportPhone={supportPhone} onClose={() => setDoor(null)}
          verify={verifyAndDeliver(doorOrder, door.method)} onDelivered={() => {}} />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Palette.cream },
  grow: { flex: 1 },
  head: { flexDirection: "row", alignItems: "center", gap: Spacing.sm, paddingHorizontal: Spacing.base, paddingBottom: Spacing.md, borderBottomWidth: 1, borderBottomColor: Palette.hairline },
  back: { width: 44, height: 44, alignItems: "center", justifyContent: "center", marginLeft: -Spacing.md },
  h1: { fontFamily: FontFamilies.display, fontSize: 22, color: Palette.ink },
  h2: { fontFamily: FontFamilies.display, fontSize: 16, color: Palette.ink },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  meta: { fontFamily: FontFamilies.mono, fontSize: 12, color: Palette.textMuted },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Palette.sage },
  dotOn: { backgroundColor: Palette.veg },
  errorNote: { fontFamily: FontFamilies.bodyMedium, fontSize: 14, color: Palette.error, paddingHorizontal: Spacing.base, paddingVertical: Spacing.sm },
  loading: { marginTop: Spacing.lg },
  scroll: { padding: Spacing.base, gap: Spacing.md },
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: Spacing.lg, gap: Spacing.sm },
  centerSelf: { alignSelf: "center" },
  empty: { alignItems: "center", paddingVertical: Spacing.xxl, gap: Spacing.sm },
  emptyTitle: { fontFamily: FontFamilies.display, fontSize: 20, color: Palette.ink },
  emptyText: { fontFamily: FontFamilies.body, fontSize: 14, lineHeight: 20, color: Palette.textMuted, textAlign: "center", maxWidth: 300 },
  mono: { fontFamily: FontFamilies.mono, fontSize: 13, color: Palette.ink },
  foot: { fontSize: 12, color: Palette.textMuted, textAlign: "center" },
  kicker: { fontFamily: FontFamilies.mono, fontSize: 11, letterSpacing: 0.5, color: Palette.textMuted, textTransform: "uppercase" },
  body: { fontFamily: FontFamilies.body, fontSize: 15, lineHeight: 22, color: Palette.ink },
  bold: { fontFamily: FontFamilies.bodyBold },
  muted: { fontFamily: FontFamilies.body, fontSize: 14, lineHeight: 20, color: Palette.textMuted },
  link: { fontFamily: FontFamilies.bodyMedium, fontSize: 15, color: Palette.primary, textDecorationLine: "underline" },
  hit: { minHeight: 44, justifyContent: "center", alignSelf: "flex-start" },
  slip: { backgroundColor: Palette.paper, borderWidth: 1, borderColor: Palette.outlineVariant, borderRadius: Radius.sm, padding: Spacing.base, gap: Spacing.sm },
  slipHead: { flexDirection: "row", justifyContent: "space-between", gap: Spacing.md },
  rule: { height: 1, backgroundColor: Palette.hairline, marginVertical: Spacing.xs },
  totalRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: Spacing.md },
  totalLabel: { fontFamily: FontFamilies.display, fontSize: 16, color: Palette.ink, flexShrink: 1 },
  totalAmount: { fontFamily: FontFamilies.mono, fontSize: 18, color: Palette.ink },
  pickNo: { fontFamily: FontFamilies.display, fontSize: 32, lineHeight: 38, color: Palette.ink },
  code: { alignItems: "center", gap: Spacing.sm, backgroundColor: Palette.paper, borderWidth: 1, borderColor: Palette.outlineVariant, borderRadius: Radius.sm, padding: Spacing.base },
  codeDigits: { fontFamily: FontFamilies.mono, fontSize: 32, letterSpacing: 8, color: Palette.ink },
  tickRow: { flexDirection: "row", alignItems: "center", gap: Spacing.md, minHeight: 56 },
  tick: { width: 28, height: 28, borderRadius: Radius.xs, borderWidth: 1.5, borderColor: Palette.primary, alignItems: "center", justifyContent: "center" },
  tickOn: { backgroundColor: Palette.primary },
  tickTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: Spacing.md },
  tickNo: { fontFamily: FontFamilies.display, fontSize: 18, color: Palette.ink },
  who: { flexDirection: "row", alignItems: "center", gap: Spacing.md },
  whoName: { fontFamily: FontFamilies.display, fontSize: 18, color: Palette.ink },
  round: { width: 48, height: 48, borderRadius: 24, borderWidth: 1.5, borderColor: Palette.primary, backgroundColor: Palette.primary, alignItems: "center", justifyContent: "center" },
  roundGhost: { backgroundColor: "transparent" },
  cantRow: { flexDirection: "row", justifyContent: "space-between", gap: Spacing.md },
  say: { backgroundColor: Palette.paper, borderLeftWidth: 3, borderLeftColor: Palette.primary, borderRadius: Radius.sm, padding: Spacing.base, gap: Spacing.xs },
  stamp: { alignSelf: "flex-start", paddingHorizontal: Spacing.sm, paddingVertical: 2, borderWidth: 1.5, borderColor: Palette.primary, borderRadius: Radius.xs },
  stampText: { fontFamily: FontFamilies.display, fontSize: 13, letterSpacing: 0.5, color: Palette.primary, textTransform: "uppercase" },
  qr: { width: 200, height: 200, alignSelf: "center" },
  next: { fontFamily: FontFamilies.mono, fontSize: 13, lineHeight: 18, color: Palette.textMuted, textAlign: "center" },
  // The bottom part is its own piece: one flat line across the full width, the same line as above the tabs.
  bottom: { paddingHorizontal: Spacing.base, paddingVertical: Spacing.md, gap: Spacing.sm, borderTopWidth: 1, borderTopColor: Palette.hairline, backgroundColor: Palette.cream },
  pair: { flexDirection: "row", gap: Spacing.md },
  btn: { minHeight: 48, borderRadius: Radius.sm, borderWidth: 1.5, borderColor: Palette.primary, backgroundColor: Palette.primary, alignItems: "center", justifyContent: "center", paddingHorizontal: Spacing.base },
  btnGhost: { backgroundColor: "transparent" },
  btnDanger: { backgroundColor: Palette.error, borderColor: Palette.error },
  btnOff: { opacity: 0.5 },
  btnText: { fontFamily: FontFamilies.display, fontSize: 16, color: Palette.onPrimary },
  btnGhostText: { color: Palette.primary },
  row: { minHeight: 56, flexDirection: "row", alignItems: "center", gap: Spacing.md, backgroundColor: Palette.paper, borderWidth: 1, borderColor: Palette.outlineVariant, borderRadius: Radius.sm, paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm },
  rowLabel: { fontFamily: FontFamilies.display, fontSize: 15, color: Palette.ink },
  rowSub: { fontFamily: FontFamilies.mono, fontSize: 11, color: Palette.textMuted, marginTop: 2 },
  rowEnd: { alignItems: "flex-end" },
  cash: { fontFamily: FontFamilies.mono, fontSize: 20, color: Palette.ink },
  go: { fontFamily: FontFamilies.display, fontSize: 20, color: Palette.textMuted },
  tabs: { flexDirection: "row", backgroundColor: Palette.cream, borderTopWidth: 1, borderTopColor: Palette.hairline, paddingTop: Spacing.sm },
  tab: { flex: 1, minHeight: 44, alignItems: "center", justifyContent: "center", gap: 2 },
  tabLabel: { fontFamily: FontFamilies.displayMedium, fontSize: 12, color: Palette.textMuted },
  tabLabelOn: { fontFamily: FontFamilies.display, color: Palette.primary },
  backdrop: { flex: 1, backgroundColor: "rgba(38, 53, 40, 0.45)" },
  sheet: { backgroundColor: Palette.paper, borderTopLeftRadius: Radius.md, borderTopRightRadius: Radius.md, padding: Spacing.base, gap: Spacing.md },
  sheetHead: { flexDirection: "row", alignItems: "center", gap: Spacing.md },
});
