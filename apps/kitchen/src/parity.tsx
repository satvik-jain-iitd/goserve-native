// The kitchen's states for the Android picture rig and the browser previews (one source for both): web's set-ups at
// 62d2cf4, read from their anchors. Hauz Khas Kitchen, open; alerts blocked (web's capture browser blocks them); one order
// No. 0f0f0f0f of 2 x Butter Chicken placed at 08:58 (new) or accepted at 08:54 (cooking).
// A parity build (EXPO_PUBLIC_PARITY=1) opens one with goserve-kitchen://parity?screen=<name>; a shipped build never does.
import React from "react";
import { View } from "react-native";
import type { MenuItem, Order } from "@goserve/domain-models";
import { KitchenScreen } from "./screens/KitchenScreen";
import { OrderSheet } from "./screens/OrderSheet";

// web's clock is frozen on the day of its orders, so the ticket shows the time only: the sample puts the orders on today
const today = (hm: string) => { const d = new Date(); d.setHours(Number(hm.slice(0, 2)), Number(hm.slice(3)), 0, 0); return d.toISOString(); };
export const parityGate = { kitchenId: "k1", name: "Hauz Khas Kitchen", open: true, opensAt: null, closesAt: null, lat: 28.55, lng: 77.2, email: null, flipOpen: async () => {}, retry: () => {}, signOut: () => {} };
const order = (status: Order["status"], at: string): Order => ({
  id: "0f0f0f0f-0000", displayId: "0f0f0f0f", status, createdAt: at,
  items: [{ id: "i1", menuItemId: "m1", name: "Butter Chicken", quantity: 2, price: 320, isVeg: false, totalItemPrice: 640 }],
  pricing: { grandTotal: 640 }, paymentMethod: "cod",
} as unknown as Order);

const sheetOrder = order("confirmed", "2025-01-01T10:00:00+05:30");   // placed on another day, so the date shows, as on web
/** The New tab with the order sheet over it; `deciding`: the decline step with web's reason typed. */
export const OrderSheetOver: React.FC<{ deciding?: boolean }> = ({ deciding = false }) => (
  <View style={{ flex: 1 }}>
    <KitchenScreen gate={parityGate} alerts="blocked" initialOrders={[sheetOrder]} initialTab="new" />
    <OrderSheet order={sheetOrder} visible onAccept={() => {}} onDecline={async () => null} onClose={() => {}}
      start={deciding ? { deciding: true, reason: "We are out of butter chicken tonight, so this order cannot be made." } : undefined} />
  </View>
);

// kitchen-today: open till 23:59; one order delivered today, cash Rs 640, by rider Amit Kumar; one dish, Butter Chicken.
const todayGate = { ...parityGate, opensAt: "00:00", closesAt: "23:59" };
const delivered = { ...order("delivered", today("08:40")), riderId: "r1", riderName: "Amit Kumar" } as Order;
const dishes = [{ id: "d1", name: "Butter Chicken", category: "Dishes", price: 320, stockStatus: "in_stock" }] as unknown as MenuItem[];
// kitchen-enter-code: Cooking with one Ready order that has a rider, the code switch on, and the Rider's code sheet open.
const readyOrder = { ...order("ready_for_pickup", today("08:50")), riderId: "r1", riderName: "Amit Kumar" } as Order;

/** Web's state name (without "kitchen-") to what the app draws. */
export const KITCHEN_PARITY: Record<string, () => React.ReactElement> = {
  empty: () => <KitchenScreen gate={parityGate} alerts="blocked" initialOrders={[]} initialTab="new" />,
  new: () => <KitchenScreen gate={parityGate} alerts="blocked" initialOrders={[order("confirmed", today("08:58"))]} initialTab="new" />,
  cooking: () => <KitchenScreen gate={parityGate} alerts="blocked" initialOrders={[order("kitchen_accepted", today("08:54"))]} initialTab="cooking" />,
  "order-sheet": () => <OrderSheetOver />,
  "order-decline": () => <OrderSheetOver deciding />,
  today: () => <KitchenScreen gate={todayGate} alerts="blocked" initialOrders={[delivered]} initialDishes={dishes} initialTab="kitchen" />,
  "enter-code": () => <KitchenScreen gate={parityGate} alerts="blocked" initialOrders={[readyOrder]} initialTab="cooking" pickupCodeOn initialCodingId={readyOrder.id} />,
};
