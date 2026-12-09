// Preview wrappers for the kitchen states (web's set-ups at 62d2cf4, read from their anchors): Hauz Khas Kitchen, open;
// alerts blocked (web's capture browser blocks them); one order No. 0f0f0f0f of 2 x Butter Chicken placed at 08:58 (new) or accepted at 08:54 (cooking). Run with TZ=Asia/Kolkata.
import React from "react";
import type { Order } from "@goserve/domain-models";
import { KitchenScreen } from "../../../../../apps/kitchen/src/screens/KitchenScreen";

// web's clock is frozen on the day of its orders, so the ticket shows the time only: the preview puts the orders on today
const today = (hm: string) => { const d = new Date(); d.setHours(Number(hm.slice(0, 2)), Number(hm.slice(3)), 0, 0); return d.toISOString(); };
const gate = { kitchenId: "k1", name: "Hauz Khas Kitchen", open: true, opensAt: null, closesAt: null, lat: 28.55, lng: 77.2, email: null, flipOpen: async () => {}, retry: () => {}, signOut: () => {} };
const order = (status: Order["status"], at: string): Order => ({
  id: "0f0f0f0f-0000", displayId: "0f0f0f0f", status, createdAt: at,
  items: [{ id: "i1", menuItemId: "m1", name: "Butter Chicken", quantity: 2, price: 320, isVeg: false, totalItemPrice: 640 }],
  pricing: { grandTotal: 640 }, paymentMethod: "cod",
} as unknown as Order);

export const KitchenEmptyPreview: React.FC = () => <KitchenScreen gate={gate} alerts="blocked" initialOrders={[]} initialTab="new" />;
export const KitchenNewPreview: React.FC = () => <KitchenScreen gate={gate} alerts="blocked" initialOrders={[order("confirmed", today("08:58"))]} initialTab="new" />;
export const KitchenCookingPreview: React.FC = () => <KitchenScreen gate={gate} alerts="blocked" initialOrders={[order("kitchen_accepted", today("08:54"))]} initialTab="cooking" />;

// order-sheet and order-decline: the New tab with the sheet over it (a static page cannot show a Modal's portal, so here
// a Modal is drawn in place, over the whole page). Placed 1 Jan 10:00 (another day, so the date shows, as on web).
import { View, StyleSheet } from "react-native";
import { OrderSheet } from "../../../../../apps/kitchen/src/screens/OrderSheet";
const RN = require("react-native-web");
const InPlace = ({ children, visible }: { children?: React.ReactNode; visible?: boolean }) => (visible === false ? null : <View style={StyleSheet.absoluteFill}>{children}</View>);
const sheetOrder = order("confirmed", "2025-01-01T10:00:00+05:30");
const Over: React.FC<{ deciding?: boolean }> = ({ deciding = false }) => {
  RN.Modal = InPlace;
  return (
    <View style={{ flex: 1 }}>
      <KitchenScreen gate={gate} alerts="blocked" initialOrders={[sheetOrder]} initialTab="new" />
      <OrderSheet order={sheetOrder} visible onAccept={() => {}} onDecline={async () => null} onClose={() => {}}
        start={deciding ? { deciding: true, reason: "We are out of butter chicken tonight, so this order cannot be made." } : undefined} />
    </View>
  );
};
export const OrderSheetPreview: React.FC = () => <Over />;
export const OrderDeclinePreview: React.FC = () => <Over deciding />;

// kitchen-today: open till 23:59; one order delivered today, cash Rs 640, by rider Amit Kumar; one dish, Butter Chicken (web's mock has no veg flag, so the mark is veg).
const todayGate = { ...gate, opensAt: "00:00", closesAt: "23:59" };
const delivered = { ...order("delivered", today("08:40")), riderId: "r1", riderName: "Amit Kumar" } as Order;
const dishes = [{ id: "d1", name: "Butter Chicken", category: "Dishes", price: 320, stockStatus: "in_stock" }] as unknown as import("@goserve/domain-models").MenuItem[];
export const KitchenTodayPreview: React.FC = () => <KitchenScreen gate={todayGate} alerts="blocked" initialOrders={[delivered]} initialDishes={dishes} initialTab="kitchen" />;

// kitchen-enter-code: Cooking with one Ready order that has a rider, the code switch on, and the Rider's code sheet open.
const readyOrder = { ...order("ready_for_pickup", today("08:50")), riderId: "r1", riderName: "Amit Kumar" } as Order;
export const KitchenEnterCodePreview: React.FC = () => {
  RN.Modal = InPlace;
  return <KitchenScreen gate={gate} alerts="blocked" initialOrders={[readyOrder]} initialTab="cooking" pickupCodeOn initialCodingId={readyOrder.id} />;
};
