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

// The Settings inner screens: Rider rules; the Simulator with web's dev counts and Clear everything shown.
const simAnswer = { ok: true, enabled: false, kitchens: 10, kitchens_real: 6, kitchens_open: 10, riders: 40, riders_real: 2, riders_online: 29, dishes: 137, knobs: { reject_pct: 5, sold_out_pct: 3, delay_pct: 10, rider_drop_pct: 2, demo: false } };
export const AdminRiderRulesPreview: React.FC = () => { city(); return <AdminScreen gate={gate} initialTab="settings" initialOrders={[]} initialSettings="rules" />; };
export const AdminSimulatorPreview: React.FC = () => { city(); return <AdminScreen gate={gate} initialTab="settings" initialOrders={[]} initialSettings="sim" simProps={{ initial: simAnswer, clearAllowed: true }} />; };
// The sheet opens inside the simulator's scrolling page; a real Modal leaves it, so here the same sheet is drawn at the root.
import { DangerSheet } from "@goserve/ui-components";
export const ClearEverythingPreview: React.FC = () => {
  city(); RN.Modal = InPlace;
  return (
    <View style={{ flex: 1 }}>
      <AdminScreen gate={gate} initialTab="settings" initialOrders={[]} initialSettings="sim" simProps={{ initial: simAnswer, clearAllowed: true }} />
      <DangerSheet title="Clear everything?" kicker="Dev only · cannot be undone" sentence="This empties the dev city. Seed the kitchens brings it back."
        facts={[["Goes", "Every kitchen and dish, every rider, orders, order events, ratings, payments, tracking."], ["Stays", "Run log, decision log, and every account."]]}
        word="CLEAR" value="" onValue={() => {}} confirmLabel="Clear" leaveLabel="Keep the city" onConfirm={() => {}} onClose={() => {}} />
    </View>
  );
};

// kitchen-pin: Add a kitchen, name and pin codes typed, the Location row tapped: the shared pin map in kitchen mode, which
// the phone shows full screen (a Modal). Drawn at the root, as a sheet nested in a scroll view must be in the preview.
// The map box is in the rig's plain tile colour (the map itself is the phone's own, DEC-06).
import { KitchenPin } from "../../../../../apps/admin-ops/src/screens/KitchenPin";
const PlainMap: React.FC = () => <View style={{ flex: 1, backgroundColor: "rgb(229, 227, 223)" }} />;
export const KitchenPinPreview: React.FC = () => (
  <KitchenPin start={{ lat: 28.6139, lng: 77.209 }} zoom={12} kicker="Location of Sampletown chhole bhature" pins={["900001"]} map={PlainMap} onBack={() => {}} onPoint={() => {}} />
);
