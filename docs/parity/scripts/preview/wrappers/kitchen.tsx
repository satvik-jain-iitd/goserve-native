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
