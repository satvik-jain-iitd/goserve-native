// Preview wrapper for state "orders" (web's set-up at 62d2cf4, read from its anchors): Hauz Khas Kitchen, two orders of
// 2 x Butter Chicken on 1 Jan, one delivered (Rs 640) and one cancelled; the tab bar with History on.
import React from "react";
import { View } from "react-native";
import type { Order } from "@goserve/domain-models";
import { OrdersScreen } from "../../../../../apps/customer/src/screens/OrdersScreen";
import { BottomNav } from "../../../../../apps/customer/src/components/BottomNav";

const order = (id: string, status: Order["status"], at: string): Order =>
  ({ id, displayId: id, status, createdAt: at, items: [{ id: "i1", menuItemId: "m1", name: "Butter Chicken", quantity: 2, price: 320, isVeg: false, totalItemPrice: 640 }], pricing: { grandTotal: 640 } } as unknown as Order);
const noop = () => {};

export const OrdersPreview: React.FC = () => (
  <View style={{ flex: 1 }}>
    <OrdersScreen orders={[order("o1", "delivered", "2025-01-01T12:00:00+05:30"), order("o2", "cancelled", "2025-01-01T10:00:00+05:30")]} kitchenName="Hauz Khas Kitchen" onOpen={noop} onAgain={noop} onMenu={noop} />
    <BottomNav currentScreen="history" onNavigate={noop} />
  </View>
);
