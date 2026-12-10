// Preview wrappers for the order page states (web's set-ups at 62d2cf4, read from its anchors): Hauz Khas Kitchen ·
// 110016, order No. 0f0f0f0f, 2 x Butter Chicken at 640, delivery free, Flat 4, Green Park, placed 1 Jan 10:00 am (run with TZ=Asia/Kolkata, as web's capture).
import React from "react";
import type { Order } from "@goserve/domain-models";
import { PlacedScreen } from "../../../../../apps/customer/src/screens/PlacedScreen";

const AT = "2025-01-01T10:00:00+05:30";
const order = (status: Order["status"], extra: Partial<Order> = {}): Order => ({
  id: "0f0f0f0f-0000", displayId: "0f0f0f0f", status, createdAt: AT,
  items: [{ id: "i1", menuItemId: "m1", name: "Butter Chicken", quantity: 2, price: 320, isVeg: false, totalItemPrice: 640 }],
  pricing: { itemTotal: 640, deliveryFee: 0, packagingFee: 0, platformFee: 0, gstAmount: 0, tipAmount: 0, discountAmount: 0, grandTotal: 640 },
  address: { houseNumber: "Flat 4", streetName: "Green Park", city: "", pincode: "110016" },
  paymentMethod: "cod", ...extra,
} as unknown as Order);
const soon = (min: number) => ({ createdAt: new Date().toISOString(), estimatedDeliveryTime: `${min} mins` });
const base = { kitchenName: "Hauz Khas Kitchen", onBackToHome: () => {}, onMenu: () => {}, onFeedback: () => {} };

export const EtaWorkingPreview: React.FC = () => <PlacedScreen {...base} order={order("preparing")} />;
export const EtaBigPreview: React.FC = () => <PlacedScreen {...base} order={order("preparing", soon(25))} />;
export const EtaLatePreview: React.FC = () => <PlacedScreen {...base} order={order("out_for_delivery", soon(8))} />;
export const CancelledPreview: React.FC = () => <PlacedScreen {...base} supportPhone="9999999999" times={{ cancelled: "2025-01-01T10:01:00+05:30" }} order={order("cancelled")} />;
export const DeclinedPreview: React.FC = () => (
  <PlacedScreen {...base} backLabel="Back to History" times={{ cancelled: "2025-01-01T10:02:00+05:30" }}
    order={order("cancelled", { cancellationReason: "We are out of butter chicken tonight, so this order cannot be made." })} />
);
export const RiderRowPreview: React.FC = () => (
  <PlacedScreen {...base} order={order("out_for_delivery", { ...soon(8), riderPhone: "9888888888", riderName: "Ravi", riderLocation: { latitude: 28.55, longitude: 77.2 } } as Partial<Order>)} />
);

// cancel-sheet: Cancel order on a placed order (web's cancel-sheet.spec): the sheet over the order page.
import { StyleSheet as RNStyle, View as RNView } from "react-native";
const RNW = require("react-native-web");
const InPlace = ({ children, visible }: { children?: React.ReactNode; visible?: boolean }) => (visible === false ? null : <RNView style={RNStyle.absoluteFill}>{children}</RNView>);
export const CancelSheetPreview: React.FC = () => { RNW.Modal = InPlace; return <PlacedScreen {...base} order={order("placed")} initialAskCancel />; };
