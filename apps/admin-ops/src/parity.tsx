// The admin's states for the Android picture rig and the browser previews (one source for both): web's set-ups at 62d2cf4,
// read from their anchors. One kitchen, Hauz Khas Kitchen in Delhi (110016), open; one rider online with no name or number;
// one placed order No. 0f0f0f0f at 08:57, no name, Rs 640. A parity build (EXPO_PUBLIC_PARITY=1) opens one with
// goserve-admin://parity?screen=<name>; a shipped build never does. Each state loads its sample city first.
import React from "react";
import { View } from "react-native";
import type { Order } from "@goserve/domain-models";
import { DangerSheet } from "@goserve/ui-components";
import { AdminScreen } from "./screens/AdminScreen";
import { DishSheet } from "./screens/AdminMenu";
import { KitchenPin } from "./screens/KitchenPin";
import { loadCity, readCity } from "./lib/city";
import { resetSettings, saveSettings } from "./lib/settings";

const today = (hm: string) => { const d = new Date(); d.setHours(Number(hm.slice(0, 2)), Number(hm.slice(3)), 0, 0); return d.toISOString(); };
const kitchen = { id: "k1", name: "Hauz Khas Kitchen", city: null, address: null, phone: null, pin_codes: ["110016"], opens_at: "00:00", closes_at: "23:59", open: true, active: true };
export const parityCity = () => loadCity({ kitchens: [kitchen as never], people: [], invites: [], riders: [{ user_id: "r1", name: null, phone: null, online: true }], dishes: {}, off: {} });
const withDish = () => { parityCity(); readCity().dishes.k1 = [{ id: "d1", name: "Butter Chicken", price_paise: 32000, category: null, available: true, image_url: null }]; };
const gate = { name: "Amit Kumar", email: null, signOut: () => {} } as never;
const placed = {
  id: "0f0f0f0f-0000", displayId: "0f0f0f0f", status: "confirmed", createdAt: today("08:57"), customerName: "", customerPhone: "",
  address: { houseNumber: "Flat 4", streetName: "Green Park", landmark: "", pincode: "110016" },
  items: [{ id: "i1", menuItemId: "m1", name: "Butter Chicken", quantity: 2, price: 320, isVeg: false, totalItemPrice: 640 }],
  pricing: { grandTotal: 640, deliveryFee: 20 }, paymentMethod: "cod",
} as unknown as Order;
const simAnswer = { ok: true, enabled: false, kitchens: 10, kitchens_real: 6, kitchens_open: 10, riders: 40, riders_real: 2, riders_online: 29, dishes: 137, knobs: { reject_pct: 5, sold_out_pct: 3, delay_pct: 10, rider_drop_pct: 2, demo: false } };

/** Web's state name (without "admin-") to what the app draws. */
export const ADMIN_PARITY: Record<string, () => React.ReactElement> = {
  home: () => { parityCity(); return <AdminScreen gate={gate} initialTab="orders" initialOrders={[placed]} />; },
  numbers: () => { parityCity(); return <AdminScreen gate={gate} initialTab="numbers" initialOrders={[]} />; },
  settings: () => { parityCity(); resetSettings(); saveSettings({ fee: 20, supportPhone: "9810011223" }, "2026-10-27T09:00:00Z"); return <AdminScreen gate={gate} initialTab="settings" initialOrders={[]} />; },
  city: () => { parityCity(); return <AdminScreen gate={gate} initialTab="city" initialOrders={[]} />; },
  "edit-kitchen": () => { withDish(); return <AdminScreen gate={gate} initialTab="city" initialOrders={[]} initialCity={{ kind: "kitchen", id: "k1" }} cityStart={{ editing: true }} />; },
  "remove-kitchen": () => { withDish(); return <AdminScreen gate={gate} initialTab="city" initialOrders={[]} initialCity={{ kind: "kitchen", id: "k1" }} cityStart={{ removing: true }} />; },
  "add-kitchen": () => { parityCity(); return <AdminScreen gate={gate} initialTab="city" initialOrders={[]} initialCity={{ kind: "add" }} />; },
  "add-kitchen-location": () => {
    parityCity();
    return <AdminScreen gate={gate} initialTab="city" initialOrders={[]} initialCity={{ kind: "add" }}
      cityStart={{ form: { name: "Sampletown chhole bhature", city: "", address: "Sample lane, near bus stand", phone: "9876500011", pins: "900001", opensAt: "11:00 AM", closesAt: "10:00 PM" }, loc: { lat: 28.5377, lng: 77.2532, at: "2026-10-27T10:00:00+05:30" }, locWords: "Sample Garden Colony, Sample Road, Delhi" }} />;
  },
  // the dish sheet opens inside the kitchen page's scrolling list; drawn here at the root, as a phone's Modal leaves the list
  "dish-edit": () => {
    withDish();
    return (
      <View style={{ flex: 1 }}>
        <AdminScreen gate={gate} initialTab="city" initialOrders={[]} initialCity={{ kind: "kitchen", id: "k1" }} />
        <DishSheet dish={readCity().dishes.k1[0]} kitchenName="Hauz Khas Kitchen" onClose={() => {}} />
      </View>
    );
  },
  "add-dish": () => { withDish(); return <AdminScreen gate={gate} initialTab="city" initialOrders={[]} initialCity={{ kind: "adddish", id: "k1" }} />; },
  "rider-rules": () => { parityCity(); return <AdminScreen gate={gate} initialTab="settings" initialOrders={[]} initialSettings="rules" />; },
  simulator: () => { parityCity(); return <AdminScreen gate={gate} initialTab="settings" initialOrders={[]} initialSettings="sim" simProps={{ initial: simAnswer, clearAllowed: true }} />; },
  "clear-everything": () => {
    parityCity();
    return (
      <View style={{ flex: 1 }}>
        <AdminScreen gate={gate} initialTab="settings" initialOrders={[]} initialSettings="sim" simProps={{ initial: simAnswer, clearAllowed: true }} />
        <DangerSheet title="Clear everything?" kicker="Dev only · cannot be undone" sentence="This empties the dev city. Seed the kitchens brings it back."
          facts={[["Goes", "Every kitchen and dish, every rider, orders, order events, ratings, payments, tracking."], ["Stays", "Run log, decision log, and every account."]]}
          word="CLEAR" value="" onValue={() => {}} confirmLabel="Clear" leaveLabel="Keep the city" onConfirm={() => {}} onClose={() => {}} />
      </View>
    );
  },
  // Add a kitchen, name and pin codes typed, the Location row tapped: the shared pin map in kitchen mode, full screen
  "kitchen-pin": () => <KitchenPin start={{ lat: 28.6139, lng: 77.209 }} zoom={12} kicker="Location of Sampletown chhole bhature" pins={["900001"]} onBack={() => {}} onPoint={() => {}} />,
};
