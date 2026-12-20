// The rider app, section for section from web origin/main:app/src/screens/RiderScreen.tsx (boards R3 to R9):
// one delivery in hand (Delivery), today's cash (Today), and Me.
import { webStatus as sharedWebStatus } from "@goserve/domain-models";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { View, Text, Pressable, ScrollView, ActivityIndicator, Linking, Image, BackHandler, Platform, AppState, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  InkButton, InkIcon, InkSheet, InkSheetHead, InkSlip, InkSlipRule, InkStatusBar, InkSwitch, InkTabs, ScrollCue, appStore, inkType, pageTop, sheetLayout, slipLayout, useInk,
  type InkTab, type InkTokens,
} from "@goserve/ui-components";
import { Order, OrderStatus } from "@goserve/domain-models";
import { liveCodes, liveOrder, liveStaff, apiClient, realtimeBus } from "@goserve/api-client";
import { formatRupees, hhmmDay as hhmm, KITCHEN_HUB } from "@goserve/shared-utils";
import { RiderGateState } from "./RiderGate";
import MoneyNotCollectedSheet from "./MoneyNotCollectedSheet";
import { PlaceNotice, askPlaceFirst, type PlaceNoticeGate } from "../brain/PlaceNotice";
import { bubbleAllowed, openBubbleSetting, watchBubble, type BubbleAllowed } from "@goserve/native-rider-location";
import { bubbleAsked, bubbleFeed, bubbleSwitch, markBubbleAsked, saveBubbleSwitch, type BubbleJob } from "../lib/bubble";
import DoorCodeSheet from "./DoorCodeSheet";

export type RiderTab = "job" | "today" | "me";
export type DoorMethod = "cash" | "upi_door";
export type KitchenCard = { name?: string | null; lat?: number | null; lng?: number | null; phone?: string | null; closes?: string | null };

// ---- The pure part, a port of web origin/main:app/src/lib/kitchen.ts, rider.ts and riderMap.ts on the native Order ----

/** The web status a native status stands for; null = not the rider's (web's rider sees Ready, On the way and Delivered only). */
export const webStatus = (status: OrderStatus): "ready" | "out_for_delivery" | "delivered" | "cancelled" | null => {
  const w = sharedWebStatus(status);
  return w === "placed" || w === "accepted" || w === "preparing" ? null : w;
};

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

// Story 1442 (boards PD1 to PD3), web lib/pastDays.ts: the rider's past days, from his own delivered orders.
// ponytail: the day is the phone's calendar day (web: the kitchen's day, which ends at its closing time); the native kitchen card has no opening time.
export type PastDay = { key: string; date: Date; orders: Order[]; cash: number; due: number };
/** The last `n` days before today, newest first; only days that had a delivery. Cash and due in rupees. */
export const pastDayList = (orders: Order[], n: number, now = new Date(), paid: Paid = {}): PastDay[] => {
  const todayKey = now.toDateString();
  const first = new Date(now.getFullYear(), now.getMonth(), now.getDate() - n);
  const byDay = new Map<string, Order[]>();
  for (const o of orders) {
    if (o.status !== "delivered") continue;
    const at = new Date(deliveredAt(o));
    const key = at.toDateString();
    if (key === todayKey || new Date(key) < first) continue;
    byDay.set(key, [...(byDay.get(key) ?? []), o]);
  }
  return [...byDay.entries()].map(([key, list]) => ({
    key, date: new Date(key),
    orders: list.sort((a, b) => deliveredAt(b).localeCompare(deliveredAt(a))),
    cash: list.filter((o) => !paidOnline(o)).reduce((t, o) => t + total(o), 0),
    // ponytail: the native Order has no hand-over stamp, so all of an earlier day's cash counts as still due (web: cash_handed_at unset).
    due: cashInHand(list, paid),
  })).sort((a, b) => b.date.getTime() - a.date.getTime());
};
/** Cash of an earlier day not handed over, in rupees, and the first day it is from (web's olderDue). */
export const olderDue = (orders: Order[], now = new Date(), paid: Paid = {}): { rupees: number; from: Date | null } => {
  const todayKey = now.toDateString();
  const held = orders.filter((o) => o.status === "delivered" && !paidOnline(o) && paid[o.id] !== "upi_door" && new Date(deliveredAt(o)).toDateString() !== todayKey);
  const from = held.length ? new Date(Math.min(...held.map((o) => new Date(new Date(deliveredAt(o)).toDateString()).getTime()))) : null;
  return { rupees: held.reduce((t, o) => t + total(o), 0), from };
};
export const dayName = (d: Date): string => d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }).replace(/^(\w+) /, "$1, ");
export const dayShort = (d: Date): string => d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });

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
  initialView?: { doneId?: string; collectId?: string; moneyOpen?: boolean; doorOpen?: boolean; bubbleAsk?: boolean };
  /** How orders were paid at the door, and when Arriving was told (a preview or a test). */
  initialPaid?: Paid;
  initialTold?: Record<string, string>;
  /** The admin's "Past days" number: 0 hides the row; "fail" when the read failed; null while it is on its way.
   *  Live builds read it (web rider_past_days); the stand-in uses the server's own default, 7. */
  pastDays?: number | "fail" | null;
  onRetryPastDays?: () => void;
  /** Open on the past days list, or on one day (a preview or a test). */
  initialPast?: "list" | string | null;
  // Live builds pass these from the server (App.tsx RiderReads); the stand-in keeps the defaults.
  methods?: DoorMethod[];        // the ways to collect at the door that the admin has on
  qrUrl?: string | null;         // the UPI QR the admin uploaded
  dropCodeOn?: boolean;          // the customer's code switch
  pickupCode?: string | null;    // the hand-over code the rider tells the kitchen (the pick-up code switch)
  kitchen?: KitchenCard | null;
  supportPhone?: string | null;
  onFeedback?: () => void;
  /** F6-S15: the place notice before the first Go online. Left out: Go online is as before (nothing reads consent yet). */
  placeNotice?: PlaceNoticeGate;
  testID?: string;
}

const getInitialRiderTab = (): RiderTab => {
  if (Platform.OS === "web" && typeof window !== "undefined" && window.location?.search) {
    const t = new URLSearchParams(window.location.search).get("tab");
    if (t === "job" || t === "today" || t === "me") return t;
  }
  return "job";
};

const DEFAULT_METHODS: DoorMethod[] = ["cash"];
const DEFAULT_KITCHEN: KitchenCard = { lat: KITCHEN_HUB.latitude, lng: KITCHEN_HUB.longitude };   // ponytail: the sample kitchen, until the server gives the rider's kitchen (no phone, no hours)

export const RiderScreen: React.FC<RiderScreenProps> = ({
  gate = null, initialOrders, initialTab, initialView, initialPaid, initialTold, pastDays = 7, onRetryPastDays, initialPast = null, methods = DEFAULT_METHODS, qrUrl = null, dropCodeOn = false, pickupCode: givenPick = null,
  kitchen = DEFAULT_KITCHEN, supportPhone = null, onFeedback, placeNotice, testID = "rider-screen",
}) => {
  const insets = useSafeAreaInsets();
  const { tokens, theme } = useInk();
  const [tab, setTab] = useState<RiderTab>(() => initialTab ?? getInitialRiderTab());
  const [orders, setOrders] = useState<Order[]>(initialOrders ?? []);
  const [loading, setLoading] = useState(!initialOrders);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [doneId, setDoneId] = useState<string | null>(initialView?.doneId ?? null);   // the slip just delivered stays until "Next delivery"
  const [collectId, setCollectId] = useState<string | null>(initialView?.collectId ?? null);   // "Collect" opens Collect payment first
  const [changeId, setChangeId] = useState<string | null>(null);
  // ponytail: how it was paid at the door lives on this screen only (the native Order has no paid_by); it is lost when the app closes.
  const [paid, setPaid] = useState<Paid>(initialPaid ?? {});
  const [toldAt, setToldAt] = useState<Record<string, string>>(initialTold ?? {});   // order id to when Arriving was sent
  const [brokenQr, setBrokenQr] = useState<string | null>(null);
  const [moneyOpen, setMoneyOpen] = useState(initialView?.moneyOpen ?? false);
  // Story 1666 (live builds): the pick-up code of the one Ready job, read while the kitchen's switch is on (web usePickupCode).
  const readyJob = orders.find((o) => webStatus(o.status) === "ready")?.id ?? null;
  const [livePick, setLivePick] = useState<string | null>(null);
  useEffect(() => {
    setLivePick(null);
    if (!apiClient.live || !readyJob) return;
    let on = true;
    void liveCodes.pickupCode(readyJob).then((c) => { if (on) setLivePick(c); });
    return () => { on = false; };
  }, [readyJob]);
  const pickupCode = givenPick ?? livePick;
  const [moneyWhy, setMoneyWhy] = useState<{ reason: string; note: string | null } | null>(null);   // story 1319: the reason the code sheet sends with the code
  const [past, setPast] = useState<null | "list" | string>(initialPast);   // board PD2 ("list") or PD3 (a day's key)
  const [moneyCode, setMoneyCode] = useState(false);   // the customer's code sheet for Money not collected
  const [door, setDoor] = useState<{ id: string; method: DoorMethod } | null>(initialView?.doorOpen && initialView.collectId ? { id: initialView.collectId, method: "cash" } : null);   // the customer's code sheet (open at once in the rider-door-code preview)
  const [refuse, setRefuse] = useState<Order | null>(null);
  const [ticked, setTicked] = useState<Set<string>>(() => new Set());
  const [tripIds, setTripIds] = useState<string[] | null>(null);
  const [here, setHere] = useState<{ lat: number; lng: number } | "none" | null>(null);   // null: still finding the phone's place
  const [doorTap, setDoorTap] = useState<string | null>(null);
  const [doorAsk, setDoorAsk] = useState<{ id: string; text: string; away?: number } | null>(null);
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
    if (initialOrders) return;   // a given list (a preview, a test, a parity state) stands as given
    void load();
    return realtimeBus.subscribe<Order>("ops:refresh", () => void load());   // every order change is told here (the stand-in's bus, or the live watch)
  }, [load, initialOrders]);

  const jobs = riderJobs(orders);
  // While a trip's pickups run, the packets still at the kitchen stay on Pick up; never On the way with a packet left.
  const job = (tripIds ? jobs.find((o) => webStatus(o.status) === "ready" && tripIds.includes(o.id)) : undefined) ?? jobs[0] ?? null;
  const done = doneId ? orders.find((o) => o.id === doneId) ?? null : null;
  const today = deliveredToday(orders);
  const cash = cashInHand(today, paid);
  const isReady = (o: Order | null) => !!o && webStatus(o.status) === "ready";
  const arrived = (o: Order) => o.status === "arriving" || !!toldAt[o.id];
  // Live builds: a reload or a second phone opens step 3 from the server's Arriving time (web riderArrivingAt).
  const onWay = orders.filter((o) => webStatus(o.status) === "out_for_delivery").map((o) => o.id).join(",");
  useEffect(() => {
    if (!apiClient.live || !onWay) return;
    let on = true;
    void Promise.all(onWay.split(",").map(async (id) => [id, await liveStaff.riderArrivingAt(id)] as const)).then((got) => {
      if (!on) return;
      setToldAt((cur) => { const next = { ...cur }; for (const [id, at] of got) if (at && !next[id]) next[id] = at; return next; });
    });
    return () => { on = false; };
  }, [onWay]);

  /** One save on the mock client, then a fresh read. True when it worked. */
  const save = async (o: Order, run: () => Promise<void>): Promise<boolean> => {
    setBusyId(o.id);
    setError(null);
    try {
      await run();
      await load();
      return true;
    } catch (e) {
      // FND-0189 (S20b): the server's own line; already done is a tap that went through; an admin cancel gets web's true line.
      const line = apiClient.live ? await liveStaff.riderRefusalLine(o.id, e) : liveOrder.refusalLine(e);
      if (line === null) { await load(); return true; }
      if (line === liveStaff.ADMIN_CANCELLED) await load();   // the cancelled order leaves the jobs
      setError(line);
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
    if (await save(o, () => apiClient.updateTripStatus(o.id, "delivered", method))) finish(o, method);
  };
  // Live builds check the customer's code on the server (web riderDeliver: the right code delivers with the way it was paid);
  // the stand-in takes any code. It ends the flow itself: once Delivered the order leaves the jobs, so the sheet is gone.
  const verifyAndDeliver = (o: Order, method?: DoorMethod) => async (code: string) => {
    if (apiClient.live) { const a = await liveCodes.riderDeliver(o.id, code, method ?? "cash"); if (a.kind === "ok") finish(o, method); return a; }
    if (!(await save(o, () => apiClient.updateTripStatus(o.id, "delivered", method)))) return { kind: "net" as const };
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
  // Web logs a far or placeless "I am at the door" on the server (rider_at_door, live builds); a near one is not logged.
  const tapDoor = (o: Order, away: number | null, text: string | null) => {
    if (away !== null && away > DOOR_ASK_M) { setDoorAsk({ id: o.id, text: text ?? "far", away }); return; }
    if (apiClient.live && away === null) void liveStaff.riderAtDoor(o.id, null);
    setDoorTap(o.id);
  };

  const changing = changeId && done?.id === changeId ? done : null;   // Change opens the same choices again
  const collecting = changing ?? (collectId ? jobs.find((o) => o.id === collectId) ?? null : null);
  const onPay = !!collecting && (!!changing || !done);
  const payBack = () => (changing ? setChangeId(null) : setCollectId(null));
  useEffect(() => {   // story 1442: Back leaves a day for the list, and the list for Today
    if (past === null) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => { setPast(past === "list" ? null : "list"); return true; });
    return () => sub.remove();
  }, [past]);
  const days = typeof pastDays === "number" ? pastDayList(orders, pastDays, new Date(), paid) : [];
  const openDay = past && past !== "list" ? days.find((d) => d.key === past) ?? null : null;
  const older = olderDue(orders, new Date(), paid);   // board PD1: the same rule as the kitchen's, so both screens show one number

  useEffect(() => {   // the phone's Back does what the header arrow does
    if (!onPay) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => { payBack(); return true; });
    return () => sub.remove();
  }, [onPay, !!changing]);

  // ---- The rider bubble (DEC-29, DEC-30): the step in hand, over the rider's map while GoServe is not on the screen ----
  const [front, setFront] = useState(AppState.currentState !== "background");
  const [allow, setAllow] = useState<BubbleAllowed>(() => (Platform.OS === "android" ? bubbleAllowed() : "never"));
  const [bubbleOn, setBubbleOn] = useState(() => bubbleSwitch(appStore()));
  const [bubbleAsk, setBubbleAsk] = useState(initialView?.bubbleAsk ?? false);
  useEffect(() => {   // back from Android's list of apps: the switch row shows what was chosen there
    const sub = AppState.addEventListener("change", (st) => {
      setFront(st === "active");
      if (st === "active" && Platform.OS === "android") setAllow(bubbleAllowed());
    });
    return () => sub.remove();
  }, []);
  const seen = useRef<Set<string>>(new Set());   // the jobs the rider has had on the screen
  const [unseen, setUnseen] = useState<string[]>([]);
  const jobIds = jobs.map((o) => o.id).join(",");
  useEffect(() => {
    const ids = jobIds ? jobIds.split(",") : [];
    if (front) { ids.forEach((id) => seen.current.add(id)); setUnseen([]); return; }
    setUnseen(ids.filter((id) => !seen.current.has(id)));
  }, [front, jobIds]);
  const bubbleJob: BubbleJob | null = job ? (() => {
    const d = isReady(job) ? null : doorOf(job);
    return {
      id: job.id, no: orderNo(job), status: isReady(job) ? "ready" : "out_for_delivery",
      customer: job.customerName || null, address: addressLine(job) || null, phone: job.customerPhone ? job.customerPhone.replace(/\s+/g, "") : null,
      items: job.items.map((x) => `${x.quantity} × ${x.name}`).join(", "), money: money(total(job)), paidOnline: paidOnline(job),
      step: (d?.step ?? 1) as 1 | 2 | 3, awayText: d?.awayText ?? null,
    };
  })() : null;
  const readyTrip = jobs.filter(isReady);
  const bubbleFacts = {
    fresh: !!job && unseen.includes(job.id), count: unseen.length,
    kitchenName: kitchen?.name ?? null, kitchenPhone: kitchen?.phone ?? null, job: bubbleJob,
    packets: job && isReady(job) && readyTrip.length > 1 ? { n: readyTrip.length, nos: readyTrip.map(orderNo), money: money(readyTrip.reduce((n, o) => n + total(o), 0)) } : null,
    pickupCode: job && isReady(job) && readyTrip.length <= 1 ? pickupCode : null, night: theme === "night",
  };
  const bubbleKey = JSON.stringify(bubbleFacts);
  useEffect(() => { bubbleFeed.set(bubbleFacts); }, [bubbleKey]);
  useEffect(() => () => bubbleFeed.set({ job: null, fresh: false, count: 0 }), []);
  useEffect(() => watchBubble({ open: () => { setTab("job"); setPast(null); } }), []);
  const flipBubble = (v: boolean) => { saveBubbleSwitch(appStore(), v); bubbleFeed.switchOn(v); setBubbleOn(v); };
  /** Go online; the first time on an Android phone that can have it, the one ask comes first (board "the one ask"). */
  const [placeAsk, setPlaceAsk] = useState(false);
  const goOnline = () => {
    if (!gate) return;
    if (askPlaceFirst(placeNotice)) { setPlaceAsk(true); return; }   // F6-S15: the notice comes first, once
    onlineNow();
  };
  const onlineNow = () => {
    if (!gate) return;
    if (Platform.OS === "android" && bubbleOn && allow === "no" && !bubbleAsked(appStore())) { setBubbleAsk(true); return; }
    void gate.flipOnline();
  };
  const answerAsk = (open: boolean) => {
    markBubbleAsked(appStore());
    setBubbleAsk(false);
    if (open) openBubbleSetting();
    void gate?.flipOnline();
  };

  const L = riderLayout(tokens);
  const slipL = slipLayout(tokens);
  const footPad = { paddingBottom: Platform.OS === "ios" ? Math.max(24, insets.bottom) : 24 };   // web: max(24, the safe area); the tabs below take Android's bar
  const riderFirst = (gate?.name ?? "").trim().split(/\s+/)[0];
  const foot = (words: string) => <Text style={L.foot}>{words}</Text>;
  const todayLine = foot(`Today · ${today.length} delivered`);
  const waiting = (n: number) => (n > 0 ? foot(`${n} more waiting`) : null);
  const total$ = (label: string, amount: string, id?: string) => (
    <View style={slipL.total as ViewStyle}><Text style={[slipL.totalWord, { flexShrink: 1 }]}>{label}</Text><Text style={slipL.totalFigure} testID={id}>{amount}</Text></View>
  );
  // CR-0024: the scroll cue on every list; nothing under an open sheet. A job list meets its foot (the page colour), Today and Me the tabs.
  const sheetOn = !!doorAsk || bubbleAsk || !!refuse || moneyOpen || moneyCode || !!door || (!!placeNotice && placeAsk);
  const bottom = (children: React.ReactNode) => <View style={[L.bottom, footPad]}>{children}</View>;
  const next = (words: string) => <Text accessibilityRole="summary" style={L.next}>{words}</Text>;
  const linkBtn = (words: string, onPress: () => void, o: { style?: object; text?: object; off?: boolean; testID?: string } = {}) => (
    <Pressable testID={o.testID} onPress={onPress} disabled={o.off} accessibilityRole="button" style={[L.linkHit, o.style]}><Text style={[L.cant, o.text]}>{words}</Text></Pressable>
  );
  const tickRow = (o: Order, i: number) => (
    <React.Fragment key={o.id}>
      {i > 0 && <InkSlipRule />}
      <Pressable style={L.tickRow} onPress={() => toggle(o.id)} accessibilityRole="checkbox" accessibilityState={{ checked: ticked.has(o.id) }} testID={`tick-${orderNo(o)}`}>
        <View style={[L.tick, ticked.has(o.id) && L.tickOn]}>{ticked.has(o.id) && <InkIcon name="tickBold" size={18} color={tokens.color.mdOnPrimary} />}</View>
        <View style={L.tickBody}>
          <View style={L.tickTop}><Text style={L.tickNo}>{orderNo(o)}</Text><Text style={L.tickAmount}>{money(total(o))}</Text></View>
          <Text style={L.body}>{o.items.map((x) => `${x.quantity} × ${x.name}`).join(", ")}</Text>
          <Text style={L.tickAddr}>{addressLine(o)}</Text>
        </View>
      </Pressable>
    </React.Fragment>
  );

  const jobView = () => {
    if (loading && orders.length === 0) return <ActivityIndicator style={L.loading} color={tokens.color.mdPrimary} />;
    if (collecting && onPay) {   // R7 Collect payment: the rider says how it was paid, and that marks the order delivered
      const amount = money(total(collecting));
      const busy = busyId === collecting.id;
      const pick = (m: DoorMethod) => (changing ? (setPaid((cur) => ({ ...cur, [changing.id]: m })), setChangeId(null)) : void deliver(collecting, m));
      const qrShown = qrUrl && brokenQr !== qrUrl ? qrUrl : null;   // a picture that will not load counts as no QR
      const upiOn = methods.includes("upi_door");
      const upi = upiOn && qrShown !== null;   // no QR to show: no UPI button either
      // ponytail: web's "Checking how this customer can pay…" and "We could not check how to collect. Try again." are not shown; nothing is read from a server here.
      return (
        <>
          <ScrollCue testID="job-cue" off={sheetOn}>{(cue) => (
          <ScrollView {...cue} style={L.grow} contentContainerStyle={L.scroll}>
            <InkSlip flat label={`Collect payment ${orderNo(collecting)}`} head="Collect payment" headRight={collecting.customerName || "The customer"}>
              {total$("To collect", amount, "collect-total")}
              {upi && <View style={L.qr}><Image source={{ uri: qrShown! }} style={L.qrImage} accessibilityLabel="UPI QR to scan" onError={() => setBrokenQr(qrUrl)} /></View>}
              {upi && <Text style={L.slipMeta}>Pehle paisa, phir button.</Text>}
              {upiOn && !upi && <Text style={L.slipMeta}>UPI at the door has no QR yet. Take cash, or ask the admin to upload the QR.</Text>}
              {!changing && linkBtn("Money not collected?", () => setMoneyOpen(true), { testID: "money-not-collected" })}
            </InkSlip>
          </ScrollView>
          )}</ScrollCue>
          {bottom(
            <View style={L.pair}>
              {methods.includes("cash") && <InkButton label="Took cash" onPress={() => pick("cash")} disabled={busy} style={L.half} testID="took-cash" />}
              {upi && <InkButton label="Paid by UPI" onPress={() => pick("upi_door")} disabled={busy} style={L.half} testID="paid-upi" />}
            </View>,
          )}
        </>
      );
    }
    if (done) return (   // R7; boards DV1 and DV2: the customer's name only, Change, the cash he holds, and a true next step
      <>
        <ScrollCue testID="job-cue" off={sheetOn}>{(cue) => (
        <ScrollView {...cue} style={L.grow} contentContainerStyle={L.scroll}>
          <InkSlip flat label={`Order ${orderNo(done)}`} head={done.customerName || "Customer"}>
            <View style={L.stampRow}><View style={L.stamp}><Text style={L.stampText}>Delivered</Text></View></View>
            <Text style={L.clock}>At the door <Text style={L.clockB}>{hhmm(deliveredAt(done))}</Text></Text>
            <InkSlipRule />
            {total$(paidLabel(paid[done.id]), money(total(done)))}
            {/* ponytail: Change is offered until the app closes; web closes it at the night's hand-over, which the mock client does not have. */}
            {paid[done.id] && linkBtn("Change", () => setChangeId(done.id), { style: L.changeHit, text: L.change, testID: "change-paid" })}
          </InkSlip>
          {foot(`Cash aapke paas ${money(cash)}`)}
        </ScrollView>
        )}</ScrollCue>
        {bottom(
          <>
            {!job && next("Koi order nahin · kitchen par lautein")}
            <InkButton label={job ? "Next delivery" : "Done"} onPress={() => setDoneId(null)} testID="done-next" />
          </>,
        )}
      </>
    );
    if (job && isReady(job)) {
      // ponytail: the mock has one kitchen, so every Ready packet is one trip; group by kitchen id when there is a second one.
      const trip = jobs.filter(isReady);
      if (trip.length > 1) {   // boards RT1 and RT2: every ready packet goes in one trip; each is ticked into the bag
        // ponytail: web's code mode for a trip (one hand-over code per packet, no button) is not ported; it needs the pick-up code switch on a server.
        const left = trip.filter((o) => !ticked.has(o.id)).length;
        return (
          <>
            <ScrollCue testID="job-cue" off={sheetOn}>{(cue) => (
            <ScrollView {...cue} style={L.grow} contentContainerStyle={L.scroll}>
              <InkSlip flat label="Pick up, this trip">
                <Text style={L.kicker}>This trip · {trip.length} packets</Text>
                {trip.map(tickRow)}
                <InkSlipRule />
                {total$(`To collect, ${trip.length} doors`, money(trip.reduce((n, o) => n + total(o), 0)))}
              </InkSlip>
              {waiting(jobs.length - trip.length)}
            </ScrollView>
            )}</ScrollCue>
            {bottom(
              <>
                {left > 0 && next(`${left} packet baaki · thaile me rakh kar tick karein`)}
                <InkButton label="Picked up all" onPress={() => void pickAll(trip)} disabled={left > 0 || busyId !== null} testID="picked-up-all" />
              </>,
            )}
          </>
        );
      }
      return (   // board RP3: one order alone
        <>
          <ScrollCue testID="job-cue" off={sheetOn}>{(cue) => (
          <ScrollView {...cue} style={L.grow} contentContainerStyle={L.scroll}>
            <InkSlip flat label={`Pick up order ${orderNo(job)}`}>
              <View style={L.pick}>
                <Text style={L.kicker}>Order number</Text>
                <Text style={L.pickNo}>{orderNo(job)}</Text>
                <View style={L.pickItems}>{job.items.map((x, n) => <Text key={x.id || n} style={L.body}>{x.quantity} × {x.name}</Text>)}</View>
              </View>
              <InkSlipRule />
              <View style={L.pick}><Text style={L.kicker}>Deliver to</Text><Text style={L.pickAddr}>{addressLine(job)}</Text></View>
              <InkSlipRule />
              {total$("To collect at door", money(total(job)))}
            </InkSlip>
            {pickupCode && (   // story 1666, board k1rider: the code for the kitchen under the slip; the digits are real text
              <View style={L.dropcode} testID="pickup-code">
                <Text style={L.dropcodeH}>Code for the kitchen</Text>
                <Text style={L.dropcodeDigits}>{pickupCode}</Text>
              </View>
            )}
            {waiting(jobs.length - 1)}
          </ScrollView>
          )}</ScrollCue>
          {bottom(pickupCode
            ? next("Tell this code to the kitchen.\nThe order goes On the way by itself.")
            : <InkButton label="Picked up" accessibilityLabel={`Picked up ${orderNo(job)}`} onPress={() => void pickUp(job)} disabled={busyId === job.id} testID="picked-up" />)}
        </>
      );
    }
    if (job) {   // R6, on the way
      const d = doorOf(job);
      const pin = pinOf(job);
      const name = firstName(job.customerName);
      const online = paidOnline(job);
      return (
        <>
          <ScrollCue testID="job-cue" off={sheetOn}>{(cue) => (
          <ScrollView {...cue} style={L.grow} contentContainerStyle={L.scroll}>
            <InkSlip flat label={`Order ${orderNo(job)}`}>
              <View style={L.who}>
                <View style={L.deliver}>
                  <Text style={L.whoName}>{job.customerName || "The customer"}</Text>
                  <Text style={L.whoAddr}>{addressLine(job)}</Text>
                </View>
                <View style={L.acts}>
                  {!!job.customerPhone && (
                    <Pressable style={[L.round, L.roundGhost]} onPress={() => void Linking.openURL(`tel:${job.customerPhone.replace(/\s+/g, "")}`)} accessibilityRole="button" accessibilityLabel={`Call ${name}`} testID="call-customer">
                      <InkIcon name="call" size={20} color={tokens.color.mdPrimary} />
                    </Pressable>
                  )}
                  {pin && (
                    <Pressable style={L.round} onPress={() => void Linking.openURL(mapsTo(pin.lat, pin.lng))} accessibilityRole="button" accessibilityLabel="Navigate" testID="navigate">
                      <InkIcon name="navigate" size={22} color={tokens.color.mdOnPrimary} />
                    </Pressable>
                  )}
                </View>
              </View>
              {/* ponytail: nothing in the native app fills deliveryNotes yet (web: orders.instructions), so the note stays hidden until the customer app sends it. */}
              {!!job.deliveryNotes?.trim() && <Text style={L.note}><Text style={L.noteK}>Note ·</Text> {job.deliveryNotes.trim()}</Text>}
              <InkSlipRule />
              {total$(online ? "Paid online" : "To collect at door", money(total(job)))}
              <View style={L.cantRow}>
                {linkBtn("Could not deliver?", () => setRefuse(job), { off: busyId === job.id, testID: "could-not-deliver" })}
                {supportPhone && d.step !== 3 && linkBtn("Call GoServe", () => void Linking.openURL(`tel:${supportPhone}`))}
              </View>
            </InkSlip>
            {d.step === 3 && (
              <View style={L.say} accessibilityLabel="Say at the door">
                <Text style={L.sayK}>Say at the door</Text>
                <Text style={L.body}>Namaste sir, main {riderFirst ? `${riderFirst}, ` : ""}GoServe kitchen team se. Thank you for ordering.</Text>
              </View>
            )}
            {waiting(jobs.length - 1)}
          </ScrollView>
          )}</ScrollCue>
          {bottom(
            <>
              {d.step === 1 && (
                <View style={L.door}>
                  {d.awayText && <Text style={L.doorText}>{d.awayText} to the door</Text>}
                  {linkBtn("I am at the door", () => tapDoor(job, d.away, d.awayText), { testID: "at-the-door" })}
                </View>
              )}
              {d.step === 2 && d.awayText && <Text style={[L.door, L.doorText]}>{d.awayText} to the door</Text>}
              {d.step === 2 && <InkButton label={`Arriving · tell ${name}`} accessibilityLabel={`Arriving ${orderNo(job)}`} onPress={() => void sayArriving(job)} disabled={busyId === job.id} testID="arriving" />}
              {d.step === 3 && toldAt[job.id] && <Text style={[L.door, L.doorText]}>{name} was told at {hhmm(toldAt[job.id])}</Text>}
              {d.step === 3 && supportPhone && <InkButton variant="ghost" label="Call support" onPress={() => void Linking.openURL(`tel:${supportPhone}`)} testID="call-support" />}
              {d.step === 3 && <InkButton label={online ? "Delivered" : "Collect"} onPress={() => (online ? void deliver(job) : setCollectId(job.id))} disabled={busyId === job.id} testID="collect" />}
            </>,
          )}
        </>
      );
    }
    // ponytail: web's "Order cancelled · OK" line for an admin's cancel is not shown; the native Order does not say who cancelled.
    if (gate && !gate.online) return (   // R3
      <>
        <View style={L.center}>
          <View style={L.empty}>
            <Text style={L.emptyTitle} accessibilityRole="header">You are offline</Text>
            <Text style={L.meta}>While online, this phone shares your location.</Text>
            {todayLine}
          </View>
        </View>
        {bottom(<InkButton label="Go online" onPress={goOnline} testID="go-online" />)}
      </>
    );
    return (   // R4
      <>
        <View style={L.center}>
          <View style={L.empty}>
            <Text style={L.emptyTitle} accessibilityRole="header">Waiting for a delivery</Text>
            <Text style={L.meta}>No deliveries yet. Keep this page open.</Text>
            {todayLine}
          </View>
        </View>
        {gate && bottom(<InkButton variant="ghost" label="Go offline" onPress={() => void gate.flipOnline()} testID="go-offline" />)}
      </>
    );
  };

  const head = tab === "job"
    ? (job && !done && isReady(job) ? { h: "Pick up", meta: "Ready" }
      : job || done ? { h: job && !done ? "On the way" : "Delivery", meta: `No. ${orderNo((done ?? job)!)}` }
      : { h: "Deliveries", meta: gate ? (gate.online ? "Online" : "Offline") : "" })
    : tab === "today" ? { h: "Today", meta: `${today.length} delivered` } : { h: "Me", meta: gate?.name ?? "" };
  const tabs: InkTab<RiderTab>[] = [
    { key: "job", label: "Delivery", icon: "tabJob" },
    { key: "today", label: "Today", icon: "tabToday" },
    { key: "me", label: "Me", icon: "tabYou" },
  ];
  const row = (label: string, onPress?: () => void, testID?: string) => (   // a button row: 52 high (a button is border-box)
    <Pressable style={[L.row, L.rowButton]} onPress={onPress} accessibilityRole="button" testID={testID}>
      <Text style={L.rowText}>{label}</Text>
      <Text style={L.go} accessibilityElementsHidden importantForAccessibility="no">›</Text>
    </Pressable>
  );
  const moneyOrder = moneyOpen || moneyCode ? collecting : null;
  const doorOrder = door ? jobs.find((o) => o.id === door.id) ?? null : null;
  const asked = doorAsk ? jobs.find((o) => o.id === doorAsk.id) ?? null : null;
  const headTop = gate?.topTaken ? 12 : pageTop(Platform.OS, insets.top);   // the location band above takes the status bar's room

  if (tab === "today" && past) return (   // boards PD2 (the list) and PD3 (one day: the tally only; no name, no address, nothing opens)
    <View style={L.screen} testID={testID}>
      <InkStatusBar />
      <View style={[L.head, { paddingTop: headTop }]}>
        <Pressable style={[L.back, L.backLoose]} onPress={() => setPast(openDay ? "list" : null)} accessibilityRole="button" accessibilityLabel={openDay ? "Back to Pichhle din" : "Back to Today"} testID="past-back">
          <InkIcon name="backRound" size={24} color={tokens.color.mdPrimary} />
        </Pressable>
        <Text style={L.h1} numberOfLines={1} accessibilityRole="header">{openDay ? dayName(openDay.date) : "Pichhle din"}</Text>
        {openDay ? <Text style={L.meta12}>{openDay.orders.length} delivered</Text> : null}
      </View>
      <ScrollCue testID="past-cue" meets={tokens.color.mdSurface} off={sheetOn}>{(cue) => (
      <ScrollView {...cue} style={L.grow} contentContainerStyle={L.today}>
        {!openDay && pastDays === "fail" && (
          <Text accessibilityRole="alert" style={[L.errorNote, L.errorInPage]}>Could not load the past days. <Text style={L.retry} onPress={onRetryPastDays} accessibilityRole="link">Try again</Text></Text>
        )}
        {!openDay && pastDays === null && (
          <View style={L.skel} accessibilityLabel="Loading">{[0, 1, 2].map((i) => <View key={i} style={[L.skelLine, { width: `${100 - i * 15}%` }]} />)}</View>
        )}
        {!openDay && typeof pastDays === "number" && days.length === 0 && <View style={L.empty}><Text style={L.emptyTitle} accessibilityRole="header">No deliveries in these days</Text></View>}
        {!openDay && days.map((d) => (
          <Pressable key={d.key} style={[L.row, L.rowButton]} onPress={() => setPast(d.key)} accessibilityRole="button" testID="past-day">
            <View style={L.label}><Text style={L.rowLabel}>{dayName(d.date)}</Text><Text style={L.rowSub}>{d.orders.length} delivery</Text></View>
            <View style={L.rowEnd}>
              <Text style={L.rowAmount}>Cash {money(d.cash)}</Text>
              <Text style={[L.rowSub, d.due > 0 && L.due]}>{d.due > 0 ? `Baaki ${money(d.due)}` : "Jama ho gaya"}</Text>
            </View>
            <Text style={L.go} accessibilityElementsHidden importantForAccessibility="no">›</Text>
          </Pressable>
        ))}
        {openDay && (
          <>
            <View style={[L.row, L.rowTall]} testID="past-cash">
              <View style={L.label}>
                <Text style={L.rowLabel}>Cash</Text>
                {openDay.due > 0 && <Text style={L.rowSub}>Baaki {money(openDay.due)} · kitchen me jama karein</Text>}
              </View>
              <Text style={L.cash}>{money(openDay.cash)}</Text>
            </View>
            {openDay.orders.map((o) => (
              <View key={o.id} style={L.row} testID="past-order">
                <View style={L.label}><Text style={[L.rowSub, L.rowSubFirst, L.rowNo]}>No. {orderNo(o)}</Text><Text style={L.rowSub}>{hhmm(deliveredAt(o))}</Text></View>
                <View style={L.rowEnd}><Text style={L.rowAmount}>{money(total(o))}</Text><Text style={L.rowSub}>{paidShort(paid[o.id])}</Text></View>
              </View>
            ))}
          </>
        )}
      </ScrollView>
      )}</ScrollCue>
      <InkTabs current={tab} onPick={(t) => { setPast(null); setTab(t); }} tabs={tabs} />
    </View>
  );

  return (
    <View style={L.screen} testID={testID}>
      <InkStatusBar />
      <View style={[L.head, { paddingTop: headTop }]}>
        {tab === "job" && onPay && (
          <Pressable style={L.back} onPress={payBack} accessibilityRole="button" accessibilityLabel="Back" testID="pay-back">
            <InkIcon name="backRound" size={24} color={tokens.color.mdPrimary} />
          </Pressable>
        )}
        <Text style={L.h1} numberOfLines={1} accessibilityRole="header">{head.h}</Text>
        {head.meta ? (
          <View style={L.metaRow}>
            {tab === "job" && !job && !done && gate && <View style={[L.dot, gate.online && L.dotOn]} />}
            <Text style={L.meta12}>{head.meta}</Text>
          </View>
        ) : null}
      </View>
      {error && <Text accessibilityRole="alert" style={L.errorNote}>{error}</Text>}

      {tab === "job" && jobView()}

      {tab === "today" && (
        <ScrollCue testID="today-cue" meets={tokens.color.mdSurface} off={sheetOn}>{(cue) => (
        <ScrollView {...cue} style={L.grow} contentContainerStyle={L.today}>
          {/* ponytail: web's "Purana cash baaki", "Aaj ka incentive", "Handed over" and "Pichhle din" rows are not shown; the mock client has no hand-over stamp, no incentive rate and no past days (web hides them too when their numbers are 0 or off). */}
          {older.rupees > 0 && older.from && (   // board PD1: on top, only while cash is due
            <View style={[L.row, L.rowTall]} testID="older-cash">
              <View style={L.label}>
                <Text style={L.rowLabel}>Purana cash baaki</Text>
                <Text style={L.rowSub}>{dayShort(older.from)} ka · kitchen me jama karein</Text>
              </View>
              <Text style={[L.cash, L.due]}>{money(older.rupees)}</Text>
            </View>
          )}
          <View style={[L.row, L.rowTall]} testID="cash">
            <View style={L.label}>
              <Text style={L.rowLabel}>Cash aapke paas</Text>
              <Text style={L.rowSub}>Aaj raat kitchen me jama karein{kitchen?.closes ? ` · ${kitchen.closes} tak` : ""}</Text>
            </View>
            <Text style={L.cash}>{money(cash)}</Text>
          </View>
          {today.length === 0 && (
            <View style={L.empty}>
              <Text style={L.emptyTitle} accessibilityRole="header">No deliveries yet today</Text>
              <Text style={L.meta}>Each delivery lands here with its cash.</Text>
            </View>
          )}
          {today.map((o) => (   // story 1448, board TC2: a row opens its Delivered slip
            <Pressable key={o.id} style={[L.row, L.rowButton]} onPress={() => { setChangeId(null); setDoneId(o.id); setTab("job"); }} accessibilityRole="button" testID={`today-${orderNo(o)}`}>
              <View style={L.label}>
                <Text style={[L.rowSub, L.rowSubFirst]}>No. {orderNo(o)} · {hhmm(deliveredAt(o))}</Text>
                <Text style={L.rowText}>{o.customerName || "Customer"} · {addressLine(o)}</Text>
              </View>
              <View style={L.rowEnd}>
                <Text style={L.rowAmount}>{money(total(o))}</Text>
                <Text style={L.rowSub}>{paidShort(paid[o.id])}</Text>
              </View>
              <Text style={L.go} accessibilityElementsHidden importantForAccessibility="no">›</Text>
            </Pressable>
          ))}
          {pastDays !== 0 && row("Pichhle din", () => setPast("list"), "past-days")}
        </ScrollView>
        )}</ScrollCue>
      )}

      {tab === "me" && (   // board MC1: rows only; going online or offline lives on the Delivery tab
        <ScrollCue testID="me-cue" meets={tokens.color.mdSurface} off={sheetOn}>{(cue) => (
        <ScrollView {...cue} style={L.grow} contentContainerStyle={L.today}>
          <View style={L.row}><Text style={L.rowText}>Phone</Text><Text style={L.rowSub}>{gate?.phone || "Not saved yet"}</Text></View>
          {Platform.OS === "android" && (   // board "Me, the bubble setting": on, off in Android's list, or a phone that cannot have it
            <View style={L.row} testID="bubble-row">
              <View style={L.rowWords}>
                <Text style={L.rowText}>Bubble over your map</Text>
                <Text style={L.rowSub}>{allow === "yes" ? "While you are online" : allow === "no" ? "Off in Android's settings" : "Not on this phone"}</Text>
              </View>
              {allow === "yes" && <InkSwitch value={bubbleOn} onValueChange={flipBubble} label="Bubble over your map" testID="bubble-switch" />}
              {allow === "no" && linkBtn("Turn on", openBubbleSetting, { testID: "bubble-turn-on" })}
            </View>
          )}
          {typeof kitchen?.lat === "number" && typeof kitchen?.lng === "number" && (
            <Pressable style={L.row} onPress={() => void Linking.openURL(mapsTo(kitchen.lat!, kitchen.lng!))} accessibilityRole="link">
              <Text style={L.rowText}>Kitchen ka raasta</Text><Text style={L.go} accessibilityElementsHidden importantForAccessibility="no">›</Text>
            </Pressable>
          )}
          {kitchen?.phone && (
            <Pressable style={L.row} onPress={() => void Linking.openURL(`tel:${kitchen.phone}`)} accessibilityRole="link">
              <Text style={L.rowText}>Kitchen ko call</Text><Text style={L.go} accessibilityElementsHidden importantForAccessibility="no">›</Text>
            </Pressable>
          )}
          {/* ponytail: Send feedback opens nothing unless the app passes onFeedback; the rider app has no feedback sheet yet. */}
          {row("Send feedback", onFeedback)}
          {gate && row("Sign out", gate.signOut, "sign-out")}
        </ScrollView>
        )}</ScrollCue>
      )}

      <InkTabs current={tab} onPick={setTab} tabs={tabs} />

      {placeNotice && placeAsk && <PlaceNotice items={placeNotice.items} onLater={() => setPlaceAsk(false)} onYes={() => { setPlaceAsk(false); placeNotice.onYes(); onlineNow(); }} />}
      <InkSheet label="Still at the door?" visible={!!asked} onClose={() => setDoorAsk(null)} testID="door-ask">
        <InkSheetHead title={doorAsk ? `You are ${doorAsk.text} away. Still at the door?` : ""} onClose={() => setDoorAsk(null)} />
        <View style={L.pair}>   {/* rule 29: two opposite answers, half the width each, forward (Yes) on the right */}
          <InkButton variant="ghost" label="Back" onPress={() => setDoorAsk(null)} style={L.half} />
          <InkButton label="Yes" onPress={() => { if (asked) { setDoorTap(asked.id); if (apiClient.live) void liveStaff.riderAtDoor(asked.id, doorAsk?.away ?? null); } setDoorAsk(null); }} style={L.half} />
        </View>
      </InkSheet>
      <InkSheet label="Keep GoServe on top of your map" visible={bubbleAsk} onClose={() => answerAsk(false)} testID="bubble-ask">
        <InkSheetHead title="Keep GoServe on top of your map" onClose={() => answerAsk(false)} />
        <Text style={sheetLayout(tokens).lead}>While you are online, a small GoServe button stays over your map. Tap it to see the trip or to come back here.</Text>
        <Text style={L.askNote}>Android opens a list of apps. Find GoServe there, turn it on, then come back.</Text>
        <BubbleAskActions onAnswer={answerAsk} />
      </InkSheet>
      <InkSheet label="Not delivered?" visible={!!refuse} onClose={() => setRefuse(null)} testID="refuse-sheet">
        <InkSheetHead title={`Mark order ${refuse ? orderNo(refuse) : ""} as not delivered?`} onClose={() => setRefuse(null)} />
        <Text style={sheetLayout(tokens).lead}>The customer refused it or was not there.</Text>
        <View style={L.pair}>
          <InkButton variant="danger" label="Not delivered" onPress={() => { const o = refuse!; setRefuse(null); void save(o, () => apiClient.cancelOrder(o.id, "refused_at_door")); }} style={L.half} />
          <InkButton variant="ghost" label="Go back" onPress={() => setRefuse(null)} style={L.half} />
        </View>
      </InkSheet>
      {moneyOpen && moneyOrder && (
        <MoneyNotCollectedSheet short={orderNo(moneyOrder)} amount={money(total(moneyOrder))} busy={busyId === moneyOrder.id} error={error} onClose={() => setMoneyOpen(false)}
          // Story 1319: live builds save the reason and the note with the order (web riderMoneyNotCollected); with the customer's code on, the code sheet sends them.
          onSubmit={(reason, note) => { setMoneyWhy({ reason, note }); if (dropCodeOn) { setMoneyOpen(false); setMoneyCode(true); } else void (async () => { if (await save(moneyOrder, () => apiClient.moneyNotCollected(moneyOrder.id, reason, note))) finish(moneyOrder); })(); }} />
      )}
      {moneyCode && moneyOrder && (
        <DoorCodeSheet orderId={moneyOrder.id} short={orderNo(moneyOrder)} supportPhone={supportPhone} onClose={() => setMoneyCode(false)}
          verify={apiClient.live && moneyWhy ? async (code) => { const a = await liveCodes.riderMoneyDue(moneyOrder.id, code, moneyWhy.reason, moneyWhy.note); if (a.kind === "ok") finish(moneyOrder); return a; } : verifyAndDeliver(moneyOrder)} onDelivered={() => {}} />
      )}
      {door && doorOrder && (
        <DoorCodeSheet orderId={doorOrder.id} short={orderNo(doorOrder)} supportPhone={supportPhone} onClose={() => setDoor(null)}
          verify={verifyAndDeliver(doorOrder, door.method)} onDelivered={() => {}} />
      )}
    </View>
  );
};

/** Web's rider numbers (ui.css 56 to 80, 98 to 99, 163, 299, 348 to 410, 1102 to 1105, 1137 to 1141), measured as a phone draws them (states rider-* at 62d2cf4). */
/** FND-0169 (S9, board 07 Ask): the bubble ask's two buttons stack full width, "Not now" (outline) above "Open the setting"
 *  (filled, last). The owner's rule: an ask the business wants answered yes stacks its buttons, so one is the clear choice. */
export const BubbleAskActions: React.FC<{ onAnswer: (yes: boolean) => void }> = ({ onAnswer }) => (
  <View style={{ gap: 8 }}>
    <InkButton variant="ghost" label="Not now" onPress={() => onAnswer(false)} testID="bubble-not-now" />
    <InkButton label="Open the setting" onPress={() => onAnswer(true)} testID="bubble-open-setting" />
  </View>
);

export const riderLayout = ({ color, size, shadow }: InkTokens) =>
  ({
    screen: { flex: 1, backgroundColor: color.mdBackground },
    grow: { flex: 1 },
    loading: { marginTop: 24 },
    // .ui-head: 12 below the status bar, the 24 title, 12 under, a 1 px line; the meta at the right. The tight Back (44) sits in the 24 line.
    head: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: size.gutter, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: color.mdOutlineVariant },
    // .ui-back-tight (story 1747): the 44 arrow sits in the 24 title line, so the head keeps its 49
    back: { width: 44, height: 44, marginVertical: -10, alignItems: "center", justifyContent: "center", borderRadius: 22 },
    h1: { flex: 1, ...inkType("display", 800, 24, 24), letterSpacing: -0.48, color: color.mdPrimary },
    metaRow: { flexDirection: "row", alignItems: "center" },
    meta12: { ...inkType("mono", 400, 12, 17.4), color: color.textMuted },
    dot: { width: 8, height: 8, borderRadius: 4, marginRight: 6, backgroundColor: color.textMuted },
    dotOn: { backgroundColor: color.mdPrimary },
    // .ui-note.error: 8 and the gutter inside, 14 / 600 in the error colour
    errorNote: { paddingVertical: 8, paddingHorizontal: size.gutter, ...inkType("body", 600, 14, 20.3), color: color.mdError },
    // .ui-rx-scroll: 12 under the last part
    scroll: { paddingBottom: 12 },
    // .ui-mono.ui-foot: 16 above, centred, DM Mono 11, muted
    foot: { marginTop: 16, ...inkType("mono", 400, 11, 15.95), color: color.textMuted, textAlign: "center" },
    // .ui-bottom: 12 at the top, 8 between, the gutter at the sides, 24 under; a 1 px line on top, the page colour, the shadow upward
    bottom: { gap: 8, paddingTop: 12, paddingHorizontal: size.gutter, borderTopWidth: 1, borderTopColor: color.mdOutlineVariant, backgroundColor: color.mdBackground, boxShadow: [...shadow.elevUp] },
    pair: { flexDirection: "row", gap: 8 },   // .ui-door-pay: equal halves 8 apart
    half: { flex: 1, minWidth: 0, paddingHorizontal: 12 },
    next: { ...inkType("body", 400, 14, 20.3), color: color.mdOnBackground, textAlign: "center" },   // .ui-rx-next
    // .ui-center > .ui-empty: in the middle; 8 between; 48 above and below, the gutter at the sides
    center: { flex: 1, justifyContent: "center" },
    empty: { alignItems: "center", gap: 8, paddingVertical: 48, paddingHorizontal: size.gutter },
    emptyTitle: { ...inkType("display", 800, 24, 24), letterSpacing: -0.48, color: color.mdOnSurface, textAlign: "center" },
    meta: { ...inkType("body", 400, 14, 20.3), color: color.textMuted, textAlign: "center" },
    slipMeta: { ...inkType("body", 400, 14, 20.3), color: color.textMuted },
    body: { ...inkType("body", 400, 16, 23.2), color: color.mdOnSurface },
    // .ui-kicker: DM Mono 12, spacing 0.48, muted
    kicker: { ...inkType("mono", 400, 12, 17.4), letterSpacing: 0.48, color: color.textMuted },
    // .ui-pick (board RP3): 2 between; the number Bricolage 800 44 / 46.2; the dishes 8 under it, 4 apart; the address 15
    pick: { gap: 2 },
    pickNo: { ...inkType("display", 800, 44, 46.2), letterSpacing: -0.88, color: color.mdOnBackground },
    pickItems: { gap: 4, marginTop: 8 },
    pickAddr: { ...inkType("body", 400, 15, 21.75), color: color.mdOnSurface },
    // .ui-rx-who: the name and the address (17), and the round buttons 8 apart, 12 from the words
    who: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 12 },
    deliver: { flex: 1, minWidth: 0, gap: 2 },
    whoName: { ...inkType("body", 700, 17, 24.65), color: color.mdOnSurface },
    whoAddr: { ...inkType("body", 400, 17, 24.65), color: color.mdOnSurface },
    acts: { flexDirection: "row", gap: 8 },
    round: { width: 48, height: 48, borderRadius: 24, backgroundColor: color.mdPrimary, alignItems: "center", justifyContent: "center" },
    roundGhost: { backgroundColor: "transparent", borderWidth: 1.5, borderColor: color.mdOutline },
    // .ui-rx-note: the lime box, 8 and 12 inside, 14
    note: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: size.radiusS, backgroundColor: color.limeSoft, ...inkType("body", 400, 14, 20.3), color: color.mdOnTertiary },
    noteK: { ...inkType("mono", 400, 12, 17.4), color: color.textMuted },
    // .ui-rx-cant: a 44 tap, 14 muted, underlined; its row comes up 12 (it shares the slip's gap)
    cantRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: -12 },
    linkHit: { minHeight: 44, justifyContent: "center", alignSelf: "flex-start" },
    cant: { ...inkType("body", 400, 14, 20.3), color: color.textMuted, textDecorationLine: "underline" },
    // .ui-rx-say: 12 under the slip, in the gutter; 12 and 14 inside; the field paper, a 1 px line and a 4 px brand line at the left
    say: { marginTop: 12, marginHorizontal: size.gutter, paddingVertical: 12, paddingHorizontal: 14, backgroundColor: color.mdSurface, borderWidth: 1, borderLeftWidth: 4, borderColor: color.mdOutlineVariant, borderLeftColor: color.mdPrimary },
    sayK: { ...inkType("mono", 400, 12, 17.4), color: color.textMuted, marginBottom: 4 },
    // .ui-rx-door: centred, 4 between; DM Mono 13 muted
    door: { alignItems: "center", gap: 4 },
    doorText: { ...inkType("mono", 400, 13, 18.85), color: color.textMuted, textAlign: "center" },
    // .ui-tick-row (boards RT1, RT2): the 28 box (2 px brand line, 6 corners), 12 to the words; the number Bricolage 800 26
    tickRow: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 44 },
    tick: { width: 28, height: 28, borderRadius: 6, borderWidth: 2, borderColor: color.mdPrimary, backgroundColor: color.mdSurface, alignItems: "center", justifyContent: "center" },
    tickOn: { backgroundColor: color.mdPrimary },
    tickBody: { flex: 1, minWidth: 0, gap: 2 },
    tickTop: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: 8 },
    tickNo: { ...inkType("display", 800, 26, 28.6), letterSpacing: -0.52, color: color.mdOnSurface },
    tickAmount: { ...inkType("mono", 400, 16, 23.2), color: color.mdOnSurface },
    tickAddr: { ...inkType("body", 400, 14, 20.3), color: color.textMuted },
    // .ui-slip-stamp and .ui-stamp.delivered: 10 above, 4 under, centred; 8 and 16 inside, a 3 px line, Bricolage 800 34, turned -6 degrees
    stampRow: { alignItems: "center", paddingTop: 10, paddingBottom: 4 },
    stamp: { paddingVertical: 8, paddingHorizontal: 16, borderWidth: 3, borderColor: color.statusDelivered, transform: [{ rotate: "-6deg" }] },
    stampText: { ...inkType("display", 800, 34, 34), letterSpacing: 2.04, color: color.statusDelivered },
    // .ui-clock: DM Mono 14 centred; the time 22 / 500
    // (the line keeps 20.3, as web's p; the bigger time sets the line's 31.9)
    clock: { ...inkType("mono", 400, 14, 20.3), color: color.mdOnSurface, textAlign: "center" },
    clockB: { ...inkType("mono", 500, 22, 31.9) },
    // .ui-rx-change: at the right, 10 up into the gap, a 44 tap, 15 / 600 in the brand colour
    changeHit: { alignSelf: "flex-end", marginTop: -10 },
    change: { ...inkType("body", 600, 15, 21.75), color: color.mdPrimary, textDecorationLine: "none" },
    qr: { alignItems: "center", gap: 8, paddingVertical: 16 },
    qrImage: { width: 200, height: 200 },
    // .ui-dropcode.ui-dropcode-flow: 12 under the slip in the gutter; 12 and 16 inside; the card, a 1 px line, 6 corners
    dropcode: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, marginTop: 12, marginHorizontal: size.gutter, paddingVertical: 12, paddingHorizontal: 16, backgroundColor: color.card, borderWidth: 1, borderColor: color.mdOutlineVariant, borderRadius: size.radiusS, boxShadow: [...shadow.elev1] },
    dropcodeH: { ...inkType("body", 600, 18, 26.1), color: color.mdOnSurface },
    dropcodeDigits: { ...inkType("body", 600, 18, 26.1), letterSpacing: 3.6, color: color.mdOnSurface },
    // Today and Me (.ui-today, .ui-row): rows in the gutter with a line under; a div row is 53 (content-box), a button row 52
    today: { paddingHorizontal: size.gutter, paddingBottom: 16 },
    row: { minHeight: 53, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, borderBottomWidth: 1, borderBottomColor: color.mdOutlineVariant },
    rowButton: { minHeight: 52 },
    rowTall: { minHeight: 65 },
    label: { flex: 1, minWidth: 0, paddingVertical: 8, gap: 2 },
    rowLabel: { ...inkType("body", 600, 16, 23.2), color: color.mdOnSurface },
    rowText: { flexShrink: 1, ...inkType("body", 400, 16, 23.2), color: color.mdOnSurface },
    rowSub: { ...inkType("mono", 400, 12, 17.4), color: color.textMuted },
    rowWords: { flexShrink: 1, gap: 2, paddingVertical: 8 },
    askNote: { ...inkType("body", 400, 14, 20.3), color: color.textMuted, marginBottom: 16 },
    rowSubFirst: { fontFamily: inkType("mono", 600, 12, 17.4).fontFamily, fontWeight: inkType("mono", 600, 12, 17.4).fontWeight },
    rowEnd: { marginLeft: "auto", alignItems: "flex-end", gap: 2 },
    rowAmount: { ...inkType("mono", 400, 16, 23.2), color: color.mdOnSurface },
    cash: { ...inkType("mono", 500, 22, 31.9), color: color.mdOnSurface },
    go: { ...inkType("body", 400, 20, 20), color: color.mdPrimary },
    due: { color: color.mdError },   // .ui-due: cash still due
    // the past day's order number: web's span.mono inside .ui-row-label > span:first-child, so DM Mono 600 at the body's 16
    rowNo: { fontSize: 16, lineHeight: 23.2, color: color.mdOnSurface },
    backLoose: { marginVertical: 0 },   // a plain .ui-back in the head (not the tight one): the head grows to 69
    errorInPage: { paddingHorizontal: 0 },
    retry: { color: color.mdPrimary, textDecorationLine: "underline" },
    // .ui-skel: three bars 16 high, 12 apart, 3 corners, the surface-variant colour
    skel: { gap: 12, paddingTop: 16 },
    skelLine: { height: 16, borderRadius: 3, backgroundColor: color.mdSurfaceVariant },
  }) as const;
