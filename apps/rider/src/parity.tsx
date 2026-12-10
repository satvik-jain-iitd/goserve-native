// The rider's states for the Android picture rig and the browser previews (one source for both): web's set-ups at 62d2cf4,
// read from their anchors. Order No. 0f0f0f0f of 2 x Butter Chicken, Rs 640, pay at the door, for Rahul Verma at Flat 4,
// Green Park (no pin, so no Navigate). A parity build (EXPO_PUBLIC_PARITY=1) opens one with
// goserve-rider://parity?screen=<name>; a shipped build never does.
import React from "react";
import type { Order } from "@goserve/domain-models";
import { RiderScreen } from "./screens/RiderScreen";
import { RiderBands } from "./screens/RiderGate";
import { bubbleFeed } from "./lib/bubble";

const today = (hm: string) => { const d = new Date(); d.setHours(Number(hm.slice(0, 2)), Number(hm.slice(3)), 0, 0); return d.toISOString(); };
const gate = (name: string, extra: object = {}) => ({ riderId: "r1", name, phone: "9810011223", online: true, flipOnline: async () => {}, signOut: () => {}, ...extra });
const order = (id: string, status: Order["status"], more: Partial<Order> = {}): Order => ({
  id: `${id}-0000`, displayId: id, status, createdAt: today("08:30"), customerId: "c1", customerName: "Rahul Verma", customerPhone: "+91 98110 12345",
  address: { id: "a1", label: "Home", houseNumber: "Flat 4", streetName: "Green Park", landmark: "", city: "Delhi", state: "Delhi", pincode: "110016", contactName: "Rahul Verma", contactPhone: "+91 98110 12345" },
  items: [{ id: "i1", menuItemId: "m1", name: "Butter Chicken", quantity: 2, price: 320, isVeg: false, totalItemPrice: 640 }],
  pricing: { grandTotal: 640 }, paymentMethod: "cod", ...more,
} as unknown as Order);
const house = (o: Order, n: number) => ({ ...o, address: { ...o.address, houseNumber: `House ${n}`, streetName: "Lajpat Nagar II" } }) as Order;
const kitchen = { lat: 28.55, lng: 77.2, phone: "+911140000000", closes: "23:59" };
const collectSet = { initialOrders: [order("0f0f0f0f", "arriving")], initialTold: { "0f0f0f0f-0000": today("09:00") }, methods: ["cash", "upi_door"] as ("cash" | "upi_door")[], qrUrl: null, kitchen };

/** The rider bubble's pictures (DEC-29, native only): the gate's online, which the bubble needs, without the gate. */
const OnlineBubble: React.FC<{ children: React.ReactElement }> = ({ children }) => {
  React.useEffect(() => { bubbleFeed.set({ online: true }); return () => bubbleFeed.set({ online: false }); }, []);
  return children;
};

/** Web's state name (without "rider-") to what the app draws. */
export const RIDER_PARITY: Record<string, () => React.ReactElement> = {
  empty: () => <RiderScreen gate={gate("Amit Kumar")} initialOrders={[]} initialTab="job" kitchen={kitchen} />,
  "location-off": () => (
    <RiderBands bands={[{ text: "Location band hai. Phone ki settings me is app ko location allow karein, tabhi customer ko aap dikhenge.", role: "summary" }]}>
      <RiderScreen gate={gate("Amit Kumar", { topTaken: true })} initialOrders={[]} initialTab="job" kitchen={kitchen} />
    </RiderBands>
  ),
  "pickup-one": () => <RiderScreen gate={gate("Amit Kumar")} initialOrders={[order("0f0f0f0f", "ready_for_pickup")]} kitchen={kitchen} />,
  "pickup-many": () => (
    <RiderScreen gate={gate("Amit Kumar")} kitchen={kitchen}
      initialOrders={[house(order("0f0f0f0f", "ready_for_pickup", { createdAt: today("08:30") }), 1), house(order("0a0a0a0a", "ready_for_pickup", { createdAt: today("08:31") }), 2), house(order("0b0b0b0b", "ready_for_pickup", { createdAt: today("08:32") }), 3)]} />
  ),
  "on-the-way": () => <RiderScreen gate={gate("Amit Kumar")} initialOrders={[order("0f0f0f0f", "out_for_delivery")]} kitchen={kitchen} />,
  "at-door": () => <RiderScreen gate={gate("Rider")} initialOrders={[order("0f0f0f0f", "out_for_delivery")]} initialTold={{ "0f0f0f0f-0000": today("09:00") }} kitchen={kitchen} />,
  collect: () => <RiderScreen gate={gate("Amit Kumar")} {...collectSet} initialView={{ collectId: "0f0f0f0f-0000" }} />,
  "money-not-collected": () => <RiderScreen gate={gate("Amit Kumar")} {...collectSet} initialView={{ collectId: "0f0f0f0f-0000", moneyOpen: true }} />,
  delivered: () => (
    <RiderScreen gate={gate("Amit Kumar")} kitchen={kitchen} initialOrders={[order("0f0f0f0f", "delivered", { actualDeliveryTime: "2026-12-09T22:48:00+05:30" })]}
      initialView={{ doneId: "0f0f0f0f-0000" }} initialPaid={{ "0f0f0f0f-0000": "cash" }} />
  ),
  today: () => <RiderScreen gate={gate("Amit Kumar")} kitchen={kitchen} initialTab="today" initialOrders={[order("0f0f0f0f", "delivered", { customerName: "", actualDeliveryTime: today("09:00") })]} />,
  me: () => <RiderScreen gate={gate("Amit Kumar")} kitchen={kitchen} initialTab="me" initialOrders={[]} />,
  // the customer's code is on, Took cash opens the code sheet (web's rider-door-code.spec DC1)
  // The rider bubble (DEC-29; no web state): the one ask before the first Go online, and the pick-up over the home screen
  "bubble-ask": () => <RiderScreen gate={gate("Amit Kumar", { online: false })} initialOrders={[]} initialTab="job" kitchen={kitchen} initialView={{ bubbleAsk: true }} />,
  bubble: () => <OnlineBubble><RiderScreen gate={gate("Amit Kumar")} initialOrders={[order("0f0f0f0f", "ready_for_pickup")]} kitchen={{ ...kitchen, name: "Thali Ghar CP" }} /></OnlineBubble>,
  "door-code": () => <RiderScreen gate={gate("Amit Kumar")} {...collectSet} dropCodeOn initialView={{ collectId: "0f0f0f0f-0000", doorOpen: true }} />,
};
