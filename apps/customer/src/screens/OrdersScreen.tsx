// "History": port of web origin/main:app/src/screens/OrdersScreen.tsx, parity pass 1 (state orders at 62d2cf4).
// One card per kitchen. A row shows the dishes, the time and the price. No tag; only an exception is a word.
// A tap on the row opens the order. A delivered row has a small outline "Order again" button in place of the chevron.
import React, { useState } from "react";
import { View, Text, ScrollView, Pressable, Platform, type TextStyle, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { InkIcon, InkSmallButton, inkType, offEdge, pageTop, ScrollCue, useInk, type InkTokens } from "@goserve/ui-components";
import { tabsHeight } from "../components/BottomNav";
import type { Order } from "@goserve/domain-models";
import { formatCurrencyINR } from "@goserve/shared-utils";

const SHORT = 3; // a card shows its three newest orders until the customer taps "View all"

// Web lib/clock.ts: every time reads h:mm am/pm, lower case ("8:12 pm").
const clock12 = (d: Date) => `${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, "0")} ${d.getHours() < 12 ? "am" : "pm"}`;

export const when = (iso: string, now = new Date()): string => {
  const d = new Date(iso);
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (d.toDateString() === now.toDateString()) return `today ${clock12(d)}`;
  if (d.toDateString() === yesterday.toDateString()) return `yesterday ${clock12(d)}`;
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
};

export const dishes = (o: Order): string =>
  o.items.map((i) => (i.quantity > 1 ? `${i.quantity} × ${i.name}` : i.name)).join(", ");

const LABELS: Partial<Record<Order["status"], string>> = {
  created: "Placed",
  payment_pending: "Placed",
  payment_failed: "Payment failed",
  confirmed: "Placed",
  kitchen_accepted: "Accepted",
  preparing: "Cooking",
  ready_for_pickup: "Ready",
  rider_assigned: "Ready",
  out_for_delivery: "On the way",
  arriving: "On the way",
};

// A delivered order needs no word; a cancelled one owes nothing, so it shows no price.
export const word = (o: Order): string =>
  o.status === "cancelled" ? "Cancelled" : o.status === "delivered" ? "" : LABELS[o.status] ?? o.status;

export interface OrdersScreenProps {
  orders: Order[];
  loading?: boolean;
  kitchenName: string;
  /** S29d: the kitchen that cooks for the place now (ordersNow); "" in a picture build, whose orders carry no kitchen. */
  kitchenId?: string | null;
  /** S29d: each kitchen's name by id (client kitchenNames); empty until read. */
  kitchenNames?: Record<string, string>;
  onOpen: (o: Order) => void;
  onAgain: (o: Order) => void;
  againOff?: boolean;
  onMenu: () => void;
}

/** Web's History numbers (ui.css 304 to 324 and 701 to 708, .ui-saved-card 736), measured as a phone draws them (state
 *  orders at 62d2cf4): the head 49 high with no Back; the cards 16 under it, 20 at the sides, corners 16, the surface. */
export const ordersLayout = ({ theme, color, size }: InkTokens) =>
  ({
    screen: { flex: 1, backgroundColor: color.mdBackground },
    // the head: 12 at the top (or below the status bar), the title, 12 under, a 1 px line
    head: { paddingHorizontal: size.gutter, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: color.mdOutlineVariant },
    h1: { ...inkType("display", 800, 24, 24), letterSpacing: -0.48, color: color.mdPrimary },
    scroll: { paddingTop: 16, paddingHorizontal: size.gutter, paddingBottom: 16 + 65, gap: 16 },
    center: { flexGrow: 1, justifyContent: "center" },
    // .ui-empty: 48 and 20 inside, 8 between, centred; the title Bricolage 800 24 / 24
    empty: { alignItems: "center", gap: 8, paddingVertical: size.space7, paddingHorizontal: size.gutter },
    h2: { ...inkType("display", 800, 24, 24), letterSpacing: -0.48, color: color.mdOnSurface, textAlign: "center" },
    meta: { ...inkType("body", 400, 14, 20.3), color: color.textMuted, textAlign: "center" },
    card: { borderRadius: 16, backgroundColor: color.mdSurface, overflow: "hidden" },
    // .ui-order-group: 16 16 8; the name Bricolage 800 24 / 26.4 (spacing -0.48), 2, the line DM Mono 12 (spacing 0.48)
    group: { paddingTop: 16, paddingHorizontal: 16, paddingBottom: 8, gap: 2 },
    groupName: { ...inkType("display", 800, 24, 26.4), letterSpacing: -0.48, color: color.mdOnBackground },
    groupLine: { ...inkType("mono", 400, 12, 16), letterSpacing: 0.48, color: color.textMuted },
    // .ui-order-row: 76 high, 16 at the sides, 12 between the open part and the button, a 1 px line under (none on the last)
    row: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 76, paddingHorizontal: 16 },
    rule: { borderBottomWidth: 1, borderBottomColor: color.mdOutlineVariant },
    open: { flex: 1, minWidth: 0, flexDirection: "row", alignItems: "center", gap: 16, minHeight: 44, paddingVertical: 12 },
    main: { flex: 1, minWidth: 0, gap: 2 },
    items: { ...inkType("body", 600, 17, 20.4), color: color.mdOnSurface },
    sub: { ...inkType("body", 400, 14, 20.3), color: color.textMuted },
    word: { color: color.textMuted },
    bad: { ...inkType("body", 700, 14, 20.3), color: color.mdError },
    price: { ...inkType("mono", 400, 14, 20.3), color: color.mdOnBackground },
    // the small outline button: 112 x 44, 8 inside, Anek 600 14
    again: { width: 112, minHeight: 44, paddingHorizontal: 8, borderWidth: 1, borderColor: color.mdPrimary, borderRadius: size.radiusS, alignItems: "center", justifyContent: "center" },
    againText: { ...inkType("body", 600, 14, 20.3), color: color.mdPrimary },
    // the waiting edge (offEdge: web CR-0012, CR-0025); the size does not change
    againOff: { ...offEdge({ theme, color }), backgroundColor: color.disabledBg },
    againOffText: { color: color.disabledText },
    // .ui-view-all: 48 high, 16 in from the sides; the action colour, 16 / 600; the arrow 18
    all: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, minHeight: 48, marginHorizontal: 16 },
    allText: { ...inkType("body", 600, 16, 23.2), color: color.mdPrimary },
  }) as const;

/** Web App.tsx 1297 (d7bd1305, S17e): Order again is off while the kitchen is closed, or while one Order again runs. */
/** S29b, web OrdersScreen.tsx 21-26 (d7bd130): newest first, one group per kitchen (no kitchen is ""). The kitchen that cooks
 *  for the place now comes first; the others follow, the one with the newest order first; orders with no kitchen sit last. */
export function groups<O extends Pick<Order, "createdAt" | "kitchenId">>(orders: O[], now: string | null): [string, O[]][] {
  const by = new Map<string, O[]>();
  for (const o of [...orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt))) by.set(o.kitchenId ?? "", [...(by.get(o.kitchenId ?? "") ?? []), o]);
  const rank = (id: string) => (id === now ? 0 : id === "" ? 2 : 1);
  return [...by.entries()].sort((a, b) => rank(a[0]) - rank(b[0]));   // a stable sort keeps the newest-first order among the others
}
/** S29d, web OrdersScreen.tsx 48-55 (d7bd130): a group's name and its line. */
export function groupHead(id: string, now: string | null, names: Record<string, string>, kitchenName: string): { name: string; line: string | null } {
  if (id === now) return { name: names[id] ?? kitchenName, line: "cooks for you now" };
  return id ? { name: names[id] ?? "Another kitchen", line: "your older orders" } : { name: "Older orders", line: null };
}
/** S29d: live builds group by the place's kitchen; a picture build's orders carry no kitchen, so "" is the kitchen now. */
export const ordersNow = (live: boolean, watched: string | null): string | null => (live ? watched : "");
export const againOffOf = (closed: { main: string; sub: string } | null, busy: boolean): boolean => !!closed || busy;

export const OrdersScreen: React.FC<OrdersScreenProps> = ({ orders, loading = false, kitchenName, kitchenId = "", kitchenNames = {}, onOpen, onAgain, againOff = false, onMenu }) => {
  const insets = useSafeAreaInsets();
  const { tokens } = useInk();
  const s = ordersLayout(tokens);
  const [open, setOpen] = useState<string[]>([]); // the kitchens opened on this visit only; not saved anywhere
  const empty = !loading && orders.length === 0;
  return (
    <View style={s.screen as ViewStyle} testID="orders-screen">
      <View style={[s.head as ViewStyle, { paddingTop: pageTop(Platform.OS, insets.top) }]}>
        <Text style={s.h1 as TextStyle} accessibilityRole="header">History</Text>
      </View>
      {/* CR-0024: the list's end lies under the tab bar; the cue sits on it, in its colour */}
      <ScrollCue testID="orders-cue" lift={tabsHeight(insets.bottom)} meets={tokens.color.mdSurface}>{(cue) => (
      <ScrollView {...cue} contentContainerStyle={empty ? [s.scroll as ViewStyle, s.center as ViewStyle] : (s.scroll as ViewStyle)} showsVerticalScrollIndicator={false}>
        {loading && orders.length === 0 && <Text style={s.meta as TextStyle}>Loading your orders</Text>}
        {empty && (
          <View style={s.empty as ViewStyle}>
            <Text style={s.h2 as TextStyle} accessibilityRole="header">No orders yet</Text>
            <Text style={s.meta as TextStyle}>Your orders will show here.</Text>
            <InkSmallButton label="See the menu" onPress={onMenu} testID="orders-see-menu" />
          </View>
        )}
        {groups(orders, kitchenId).map(([id, list]) => {
          const { name, line } = groupHead(id, kitchenId, kitchenNames, kitchenName);
          const more = !open.includes(id) && list.length > SHORT;
          const shown = more ? list.slice(0, SHORT) : list;
          return (
          <View key={id} style={s.card as ViewStyle} accessibilityLabel={name}>
            <View style={s.group as ViewStyle} accessibilityRole="header">
              <Text style={s.groupName as TextStyle}>{name}</Text>
              {line && <Text style={s.groupLine}>{line}</Text>}
            </View>
            {shown.map((o, i) => {
              const bad = o.status === "cancelled";
              const w = word(o);
              const last = i === shown.length - 1 && !more;
              return (
                <View key={o.id} style={[s.row as ViewStyle, !last && s.rule]}>
                  <Pressable style={s.open as ViewStyle} onPress={() => onOpen(o)} accessibilityRole="button" testID={`order-open-${o.id}`}>
                    <View style={s.main as ViewStyle}>
                      <Text style={s.items} numberOfLines={1}>{dishes(o)}</Text>
                      <Text style={s.sub} numberOfLines={1}>
                        {when(o.createdAt)}
                        {w ? " · " : ""}
                        {w ? <Text style={bad ? s.bad : s.word}>{w}</Text> : null}
                        {!bad ? " · " : ""}
                        {!bad ? <Text style={s.price}>{formatCurrencyINR(o.pricing.grandTotal)}</Text> : null}
                      </Text>
                    </View>
                    {o.status !== "delivered" && <InkIcon name="chevronNext" size={20} color={tokens.color.textMuted} />}
                  </Pressable>
                  {o.status === "delivered" && (
                    <Pressable style={[s.again as ViewStyle, againOff && s.againOff]} disabled={againOff} onPress={() => onAgain(o)} accessibilityRole="button" testID={`order-again-${o.id}`}>
                      <Text style={[s.againText, againOff && s.againOffText]}>Order again</Text>
                    </Pressable>
                  )}
                </View>
              );
            })}
            {more && (
              <Pressable style={s.all as ViewStyle} onPress={() => setOpen([...open, id])} accessibilityRole="button" accessibilityLabel={`View all orders of ${name}`} testID={`orders-view-all${id ? `-${id}` : ""}`}>
                <Text style={s.allText}>View all</Text>
                <InkIcon name="down" size={18} color={tokens.color.mdPrimary} />
              </Pressable>
            )}
          </View>
          );
        })}
      </ScrollView>
      )}</ScrollCue>
    </View>
  );
};
