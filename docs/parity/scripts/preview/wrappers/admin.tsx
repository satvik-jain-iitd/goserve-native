// Preview wrappers for the admin states (web's set-ups at 62d2cf4, read from their anchors): one kitchen, Hauz Khas Kitchen
// in Delhi (110016), open; one rider online with no name or number; one placed order No. 0f0f0f0f at 08:57, no name, Rs 640.
// Run with TZ=Asia/Kolkata.
import React from "react";
import type { Order } from "@goserve/domain-models";
import { AdminScreen } from "../../../../../apps/admin-ops/src/screens/AdminScreen";
import { loadCity } from "../../../../../apps/admin-ops/src/lib/city";
import { resetSettings, saveSettings } from "../../../../../apps/admin-ops/src/lib/settings";

const today = (hm: string) => { const d = new Date(); d.setHours(Number(hm.slice(0, 2)), Number(hm.slice(3)), 0, 0); return d.toISOString(); };
const kitchen = { id: "k1", name: "Hauz Khas Kitchen", city: null, address: null, phone: null, pin_codes: ["110016"], opens_at: "00:00", closes_at: "23:59", open: true, active: true };
export const city = () => loadCity({ kitchens: [kitchen as never], people: [], invites: [], riders: [{ user_id: "r1", name: null, phone: null, online: true }], dishes: {}, off: {} });
const gate = { name: "Amit Kumar", email: null, signOut: () => {} } as never;
const placed = {
  id: "0f0f0f0f-0000", displayId: "0f0f0f0f", status: "confirmed", createdAt: today("08:57"), customerName: "", customerPhone: "",
  address: { houseNumber: "Flat 4", streetName: "Green Park", landmark: "", pincode: "110016" },
  items: [{ id: "i1", menuItemId: "m1", name: "Butter Chicken", quantity: 2, price: 320, isVeg: false, totalItemPrice: 640 }],
  pricing: { grandTotal: 640, deliveryFee: 20 }, paymentMethod: "cod",
} as unknown as Order;

export const AdminHomePreview: React.FC = () => { city(); return <AdminScreen gate={gate} initialTab="orders" initialOrders={[placed]} />; };
export const AdminNumbersPreview: React.FC = () => { city(); return <AdminScreen gate={gate} initialTab="numbers" initialOrders={[]} />; };
export const AdminSettingsPreview: React.FC = () => { city(); resetSettings(); saveSettings({ fee: 20, supportPhone: "9810011223" }, "2026-10-27T09:00:00Z"); return <AdminScreen gate={gate} initialTab="settings" initialOrders={[]} />; };
export const AdminCityPreview: React.FC = () => { city(); return <AdminScreen gate={gate} initialTab="city" initialOrders={[]} />; };

// The kitchen's page with a sheet over it (a static page cannot show a Modal's portal, so a Modal is drawn in place).
import { View, StyleSheet } from "react-native";
const RN = require("react-native-web");
// fixed, not absolute: a sheet opened inside a scrolling list still covers the whole page, as a Modal does
const InPlace = ({ children, visible }: { children?: React.ReactNode; visible?: boolean }) => (visible === false ? null : <View style={{ position: "fixed" as never, top: 0, left: 0, right: 0, bottom: 0, zIndex: 10 }}>{children}</View>);
const withDish = () => { city(); const c = require("../../../../../apps/admin-ops/src/lib/city"); c.readCity().dishes.k1 = [{ id: "d1", name: "Butter Chicken", price_paise: 32000, category: null, available: true, image_url: null }]; };
export const EditKitchenPreview: React.FC = () => { withDish(); RN.Modal = InPlace; return <AdminScreen gate={gate} initialTab="city" initialOrders={[]} initialCity={{ kind: "kitchen", id: "k1" }} cityStart={{ editing: true }} />; };
export const RemoveKitchenPreview: React.FC = () => { withDish(); RN.Modal = InPlace; return <AdminScreen gate={gate} initialTab="city" initialOrders={[]} initialCity={{ kind: "kitchen", id: "k1" }} cityStart={{ removing: true }} />; };
export const AddKitchenPreview: React.FC = () => { city(); return <AdminScreen gate={gate} initialTab="city" initialOrders={[]} initialCity={{ kind: "add" }} />; };
export const AddKitchenLocationPreview: React.FC = () => {
  city();
  return <AdminScreen gate={gate} initialTab="city" initialOrders={[]} initialCity={{ kind: "add" }}
    cityStart={{ form: { name: "Sampletown chhole bhature", city: "", address: "Sample lane, near bus stand", phone: "9876500011", pins: "900001", opensAt: "11:00 AM", closesAt: "10:00 PM" }, loc: { lat: 28.5377, lng: 77.2532, at: "2026-10-27T10:00:00+05:30" }, locWords: "Sample Garden Colony, Sample Road, Delhi" }} />;
};

// The dish sheet opens inside the kitchen page's scrolling list; a real Modal leaves the list, so here it is drawn at the root.
import { DishSheet } from "../../../../../apps/admin-ops/src/screens/AdminMenu";
export const DishEditPreview: React.FC = () => {
  withDish(); RN.Modal = InPlace;
  const dish = require("../../../../../apps/admin-ops/src/lib/city").readCity().dishes.k1[0];
  return (
    <View style={{ flex: 1 }}>
      <AdminScreen gate={gate} initialTab="city" initialOrders={[]} initialCity={{ kind: "kitchen", id: "k1" }} />
      <DishSheet dish={dish} kitchenName="Hauz Khas Kitchen" onClose={() => {}} />
    </View>
  );
};
export const AddDishPreview: React.FC = () => { withDish(); return <AdminScreen gate={gate} initialTab="city" initialOrders={[]} initialCity={{ kind: "adddish", id: "k1" }} />; };
