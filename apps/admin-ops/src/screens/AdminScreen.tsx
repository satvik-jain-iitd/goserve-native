import React, { useCallback, useEffect, useState } from "react";
import { View, Text, Pressable, Platform, type TextStyle, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { Order } from "@goserve/domain-models";
import { istDayOf, type DecisionKind, type RiskChose, type StopLine } from "@goserve/brain";
import { apiClient, liveBrain } from "@goserve/api-client";
import { seatSheetPropsOf, type SeatSheetProps } from "../brain/SeatOnOffSheet";
import { kitchenSeats, orderRisk, orderStopLine, saveStopFix } from "../brain/liveReads";
import type { SeatWordsRow } from "../brain/seatWords";
import { InkIcon, InkStatusBar, InkTabs, pageTop, useInk, type InkTab } from "@goserve/ui-components";
import { adminLayout } from "./adminLayout";
import { AdminOrders } from "./AdminOrders";
import { AdminCity, type CityView } from "./AdminCity";
import { readCity, cityCount, loadCityLive } from "../lib/city";
import { AdminNumbers, dayNumbers } from "./AdminNumbers";
import { AdminSim } from "./AdminSim";
import { AdminGateState } from "./AdminGate";
import { AdminSettings, settingsTitle, type SettingsView } from "./AdminSettings";
import { SwapSettings, PaymentSettings, EarlyFriendSettings, RiderAppSettings, PhoneCodeSetting, HandoverCodesSetting, SupportSettings } from "./AdminSettingsBlocks";
import { readSettings, settingsLines } from "../lib/settings";
import { AdminDecisions, type AdminDecisionsProps } from "./AdminDecisions";
import { OpsNoNumbers, OpsScreen } from "./OpsScreen";
import { HealthScreen, LiveHealth } from "./HealthScreen";

export type AdminTab = "orders" | "city" | "numbers" | "settings";

// Sample rows for a build with no server (a picture build); a live build reads the server (H1, LiveHealth).
const SAMPLE_CHECKS = [
  { name: "Supabase", ok: true, ms: 120, note: "Sample (offline)" },
  { name: "Order API", ok: true, ms: 340, note: "Sample (offline)" },
];

/** The inner Settings screen, as web SettingsInner; Ops and Health added here so the native app reaches them. */
/** The kitchen whose seats Decisions reads. A live build has none until the city came from the server. */
export const seatKitchenOf = (live: boolean, cityLoaded: boolean, kitchens: readonly { id: string }[]): string | undefined =>
  live && !cityLoaded ? undefined : kitchens[0]?.id;

export function settingsInner(view: SettingsView, simProps?: React.ComponentProps<typeof AdminSim>, decisions?: AdminDecisionsProps): React.ReactNode {
  switch (view) {
    case "rules": return <AdminDecisions {...decisions} />;
    case "sim": return <AdminSim {...simProps} />;
    // H2: web's Ops numbers (app/src/lib/useOps.ts:24-41) are the n8n decide runs, asked with the order webhook and its token,
    // which the native apps do not carry; a live build says so plainly instead of the sample.
    case "ops": return apiClient.live ? <OpsNoNumbers /> : <OpsScreen orders={[]} decisions={[]} lags={[800]} stats={{ runsToday: 6, lastDecideMs: 310 }} error={null} failed={{}} sample />;
    case "health": return apiClient.live ? <LiveHealth /> : <HealthScreen checks={SAMPLE_CHECKS} />;
    case "pay": return <PaymentSettings />;
    case "offers": return <EarlyFriendSettings />;
    case "fees": return <SwapSettings />;
    case "rider": return <RiderAppSettings />;
    case "login": return <PhoneCodeSetting />;
    case "handover": return <HandoverCodesSetting />;
    case "support": return <SupportSettings />;
    default: return null;
  }
}

export interface AdminScreenProps {
  gate?: AdminGateState | null;
  /** A preview or a test: the tab, the orders, an inner Settings screen or a City page to open on. */
  initialTab?: AdminTab;
  initialOrders?: Order[];
  initialSettings?: SettingsView | null;
  initialCity?: CityView;
  cityStart?: React.ComponentProps<typeof AdminCity>["start"];
  simProps?: React.ComponentProps<typeof AdminSim>;
  testID?: string;
}

/**
 * AdminScreen: 1:1 Canonical Admin Control Tower
 * Source: origin/main:app/src/screens/AdminScreen.tsx (Boards A1 to A8)
 * 4 Tabs:
 * - Orders: Live stream of orders, single ticket docket, cancellation
 * - City: Kitchens, active fleet riders, staff members
 * - Numbers: Daily financials, GMV, cash at door, swap discount setting
 * - Simulator: Synthetic city simulator
 */
const getInitialAdminTab = (): AdminTab => {
  if (Platform.OS === "web" && typeof window !== "undefined" && window.location?.search) {
    const params = new URLSearchParams(window.location.search);
    const t = params.get("tab");
    if (t === "orders" || t === "city" || t === "numbers" || t === "settings") return t;
  }
  return "orders";
};

export const AdminScreen: React.FC<AdminScreenProps> = ({
  gate,
  initialTab,
  initialOrders,
  initialSettings,
  initialCity,
  cityStart,
  simProps,
  testID = "admin-screen",
}) => {
  const insets = useSafeAreaInsets();
  const { tokens } = useInk();
  const a = adminLayout(tokens);
  const [tab, setTab] = useState<AdminTab>(() => initialTab ?? getInitialAdminTab());
  const [openOrder, setOpenOrder] = useState<string | null>(null);
  const [orderCount, setOrderCount] = useState({ live: 0, total: 0 });
  const [setView, setSetView] = useState<SettingsView | null>(initialSettings ?? null);
  const [cityView, setCityView] = useState<CityView>(initialCity ?? { kind: "list" });
  const onCount = useCallback((live: number, total: number) => setOrderCount({ live, total }), []);
  // W13: the open order's shadow risk and stop line, read live; a failed read leaves undefined, so the page is as today.
  const [shown, setShown] = useState<Order | null>(null);
  const [risk, setRisk] = useState<RiskChose | undefined>();
  const [stopLine, setStopLine] = useState<StopLine | undefined>();
  useEffect(() => {
    setRisk(undefined); setStopLine(undefined);
    if (!shown) return;
    let on = true;
    void orderRisk(shown, apiClient.live).then((r) => { if (on) setRisk(r); });
    void orderStopLine(shown, apiClient.live).then((l) => { if (on) setStopLine(l); });
    return () => { on = false; };
  }, [shown]);
  // A live build loads the city from the server once. Until then readCity() is the sample city ("kitchen-1"), which the
  // server refuses as a kitchen id: the seats were read for it and never shown (W17B follow-up). The load also redraws
  // the tabs that read the city (Numbers' Kitchens open), which showed the sample until City was opened.
  const [cityLoaded, setCityLoaded] = useState(false);
  useEffect(() => { if (apiClient.live) void loadCityLive().then((line) => setCityLoaded(line === null)); }, []);
  // W14: the seats of the first kitchen, read live when Decisions opens. ponytail: first kitchen only, as the Orders tab names it; a kitchen pick when there are more.
  const seatKitchen = seatKitchenOf(apiClient.live, cityLoaded, readCity().kitchens);
  const [seats, setSeats] = useState<SeatWordsRow[] | undefined>();
  const [seatTick, setSeatTick] = useState(0);
  useEffect(() => {
    setSeats(undefined);
    if (setView !== "rules") return;
    let on = true;
    void kitchenSeats(seatKitchen, apiClient.live).then((r) => { if (on) setSeats(r); });
    return () => { on = false; };
  }, [setView, seatKitchen, seatTick]);
  // W17B: live only. A tap on a seat row reads its scorecard and gate; no answer opens no sheet. After a save the seats are read again.
  const [seatSheet, setSeatSheet] = useState<SeatSheetProps | undefined>();
  const onSeat = apiClient.live && seatKitchen ? (kind: DecisionKind) => {
    void liveBrain.readSeatGate(seatKitchen, kind, istDayOf(new Date().toISOString())).then((r) => setSeatSheet(seatSheetPropsOf(r,
      async (s) => { const res = await liveBrain.saveSeat(s); setSeatTick((t) => t + 1); return res; },
      () => setSeatSheet(undefined))));
  } : undefined;
  const kitchens = readCity().kitchens;

  const n = cityCount(kitchens);
  const head = tab === "orders" ? { h: "Orders", meta: `Today · ${orderCount.total}` }
    : tab === "city" ? { h: "City", meta: n ? `${n} ${n === 1 ? "city" : "cities"}` : "" }
    : tab === "numbers" ? { h: "Numbers", meta: `Today · ${new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short" })}` }
    : { h: "Settings", meta: "" };
  const top = { paddingTop: pageTop(Platform.OS, insets.top) };

  // A City page (a kitchen, the add forms) sits over the tabs and draws its own head, as on web (A6, A7).
  if (tab === "city" && cityView.kind !== "list") return <View style={a.screen as ViewStyle} testID={testID}><AdminCity view={cityView} onView={setCityView} by={gate?.email ?? null} start={cityStart} /></View>;
  // An inner Settings screen sits over the tabs with a Back button.
  const inner = tab === "settings" && setView
    ? { title: settingsTitle(setView), body: settingsInner(setView, simProps, { seats, seatSheet, onSeat }), back: () => setSetView(null), label: "Back to settings" }
    : null;
  if (inner) {
    return (
      <View style={a.screen as ViewStyle} testID={testID}>
        <InkStatusBar />
        <View style={[a.head as ViewStyle, top]}>
          <Pressable style={a.back as ViewStyle} onPress={inner.back} accessibilityRole="button" accessibilityLabel={inner.label} testID="inner-back">
            <InkIcon name="backRound" size={24} color={tokens.color.mdPrimary} />
          </Pressable>
          <Text style={a.h1 as TextStyle} numberOfLines={1} accessibilityRole="header">{inner.title}</Text>
        </View>
        <View style={a.grow as ViewStyle}>{inner.body}</View>
      </View>
    );
  }

  const ordersView = <AdminOrders openOrderId={openOrder} onOpenOrder={setOpenOrder} onCount={onCount} initialOrders={initialOrders} risk={risk} stopFix={stopLine ? { line: stopLine, onSave: (c) => saveStopFix(stopLine, c).then(() => setStopLine({ ...stopLine, code: c, source: "owner" })) } : undefined} onShow={setShown} kitchenName={kitchens[0]?.name ?? "Kitchen"} />;
  if (tab === "orders" && openOrder) return <View style={a.screen as ViewStyle} testID={testID}><InkStatusBar />{ordersView}</View>;   // A4 sits over the tabs

  const tabs: InkTab<AdminTab>[] = [
    { key: "orders", label: "Orders", icon: "tabOrders", badge: orderCount.live },
    { key: "city", label: "City", icon: "tabCity" },
    { key: "numbers", label: "Numbers", icon: "tabNumbers" },
    { key: "settings", label: "Settings", icon: "tabSettings" },
  ];
  return (
    <View style={a.screen as ViewStyle} testID={testID}>
      <InkStatusBar />
      <View style={[a.head as ViewStyle, top]}>
        <Text style={a.h1 as TextStyle} numberOfLines={1} accessibilityRole="header">{head.h}</Text>
        {head.meta ? <Text style={a.meta as TextStyle}>{head.meta}</Text> : null}
      </View>
      <View style={a.grow as ViewStyle}>
        {tab === "orders" ? ordersView
          : tab === "city" ? <AdminCity view={cityView} onView={setCityView} by={gate?.email ?? null} />
          : tab === "numbers" ? <AdminNumbers live={orderCount.live} kitchens={kitchens.map((k) => ({ open: k.open, active: k.active }))} rows={initialOrders ? dayNumbers(initialOrders, kitchens[0]?.name) : undefined} />
          : <AdminSettings onOpen={setSetView} lines={settingsLines(readSettings())} onSignOut={gate?.signOut} me={gate ? { first: gate.name.split(" ")[0], email: gate.email } : null} />}
      </View>
      <InkTabs current={tab} onPick={setTab} tabs={tabs} />
    </View>
  );
};
