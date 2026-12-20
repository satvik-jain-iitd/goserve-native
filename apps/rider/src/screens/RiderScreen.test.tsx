import "../../../../test-setup";
import test, { mock } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Order, OrderStatus } from "@goserve/domain-models";
import {
  RiderScreen, BubbleAskActions, webStatus, riderJobs, deliveredToday, cashInHand, paidLabel, paidShort, firstName, addressLine, orderNo, metres, distanceText,
} from "./RiderScreen";
import { RiderGateState } from "./RiderGate";

// T1: one fixed noon is "now" for the fixtures and for the screen's own clock (it reads new Date() while it draws), so a run
// just after midnight no longer moves orders made "10 minutes ago" into yesterday. Only Date is held; timers run as normal.
const NOON = new Date(2026, 11, 10, 12, 0, 0).getTime();
mock.timers.enable({ apis: ["Date"], now: NOON });
const NOW = new Date();
const ago = (min: number) => new Date(NOW.getTime() - min * 60_000).toISOString();
const order = (id: string, status: OrderStatus, more: Partial<Order> = {}): Order => ({
  id, displayId: `GS-${id}`, customerId: "c", customerName: "Satvik Jain", customerPhone: "+91 98110 12345",
  address: { id: "a", label: "Home", houseNumber: "402", streetName: "Boring Road", landmark: "Near the temple", city: "Patna", state: "Bihar", pincode: "800001", contactName: "Satvik", contactPhone: "+91 98110 12345", location: { latitude: 25.612, longitude: 85.123 } },
  items: [{ id: "l1", menuItemId: "item-1", name: "Ghar Ki Veg Thali", price: 119, quantity: 2, isVeg: true, totalItemPrice: 238 }],
  pricing: { itemTotal: 238, deliveryFee: 0, packagingFee: 0, platformFee: 0, gstAmount: 12, tipAmount: 0, discountAmount: 0, grandTotal: 250 },
  status, paymentMethod: "cod", paymentStatus: "pending", createdAt: ago(10), estimatedDeliveryTime: "14 mins", ...more,
} as Order);

const gate: RiderGateState = { riderId: "rider-1", name: "Raju Kumar", phone: "+91 98110 99887", online: true, flipOnline: async () => {}, signOut: () => {} };
const html = (orders: Order[], props: Partial<React.ComponentProps<typeof RiderScreen>> = {}) =>
  renderToStaticMarkup(<RiderScreen gate={gate} initialOrders={orders} {...props} />);
const has = (page: string, ...words: string[]) => words.forEach((w) => assert.ok(page.includes(w), `must show "${w}"`));
const hasNot = (page: string, ...words: string[]) => words.forEach((w) => assert.ok(!page.includes(w), `must not show "${w}"`));

test("status map: each native status stands for one web status", () => {
  assert.equal(webStatus("ready_for_pickup"), "ready");
  assert.equal(webStatus("rider_assigned"), "ready");
  assert.equal(webStatus("out_for_delivery"), "out_for_delivery");
  assert.equal(webStatus("arriving"), "out_for_delivery");
  assert.equal(webStatus("delivered"), "delivered");
  assert.equal(webStatus("cancelled"), "cancelled");
  assert.equal(webStatus("preparing"), null);
  assert.equal(webStatus("confirmed"), null);
});

test("jobs: Ready and On the way only, oldest first, a stuck order last", () => {
  const all = [order("P", "preparing"), order("B", "out_for_delivery", { createdAt: ago(5) }), order("A", "ready_for_pickup", { createdAt: ago(9) }),
    order("OLD", "ready_for_pickup", { createdAt: ago(60 * 13) }), order("D", "delivered"), order("X", "cancelled")];
  assert.deepEqual(riderJobs(all).map((o) => o.id), ["A", "B", "OLD"]);
});

test("today and cash: only today's deliveries; cash is pay-at-door not marked UPI", () => {
  const d1 = order("D1", "delivered", { actualDeliveryTime: ago(1) });
  const d2 = order("D2", "delivered", { actualDeliveryTime: ago(3) });
  const d3 = order("D3", "delivered", { actualDeliveryTime: ago(2), paymentMethod: "upi_intent" });
  const old = order("D0", "delivered", { createdAt: ago(60 * 48), actualDeliveryTime: "12 mins" });
  const today = deliveredToday([d2, old, d1, d3, order("R", "ready_for_pickup")]);
  assert.deepEqual(today.map((o) => o.id), ["D1", "D3", "D2"], "newest first");
  assert.equal(cashInHand(today), 500);
  assert.equal(cashInHand(today, { D1: "upi_door", D2: "cash" }), 250);
});

test("words: web's helpers", () => {
  assert.equal(paidLabel("cash"), "Cash collected");
  assert.equal(paidLabel("upi_door"), "Paid by UPI");
  assert.equal(paidLabel(undefined), "Collected");
  assert.deepEqual([paidShort("cash"), paidShort("upi_door"), paidShort(null)], ["Cash", "UPI", "Collected"]);
  assert.equal(firstName("Satvik Jain"), "Satvik");
  assert.equal(firstName(""), "customer");
  assert.equal(orderNo(order("7", "delivered")), "GS-7");
  assert.equal(addressLine(order("7", "delivered")), "402, Boring Road, Near the temple");
  assert.equal(distanceText(144), "140 m");
  assert.equal(distanceText(1540), "1.5 km");
  assert.ok(Math.abs(metres(25.612, 85.123, 25.612, 85.133) - 1003) < 10);
});

test("tabs: Delivery, Today and Me, with no count in a label", () => {
  const page = html([order("R1", "ready_for_pickup")]);
  has(page, ">Delivery<", ">Today<", ">Me<");
  hasNot(page, "Delivery (");
});

test("Delivery, no job: Waiting for a delivery online, You are offline offline", () => {
  const on = html([]);
  has(on, "Deliveries", "Online", "Waiting for a delivery", "No deliveries yet. Keep this page open.", "Today · 0 delivered", "Go offline");
  const off = renderToStaticMarkup(<RiderScreen gate={{ ...gate, online: false }} initialOrders={[]} />);
  has(off, "Offline", "You are offline", "While online, this phone shares your location.", "Go online");
  hasNot(off, "Go offline");
  hasNot(on, "No deliveries right now", "Duty Status");
});

test("Pick up, one order: the slip, Picked up, and no code to type", () => {
  const page = html([order("R1", "ready_for_pickup"), order("O1", "out_for_delivery", { createdAt: ago(2) })]);
  has(page, "Pick up", "Ready", "Order number", "GS-R1", "2 × Ghar Ki Veg Thali", "Deliver to", "402, Boring Road, Near the temple", "To collect at door", "Rs\u00a0250", "Picked up", "1 more waiting");
  hasNot(page, "Rider&#x27;s code", "Pick up from kitchen", "Code for the kitchen");
});

test("Pick up with the hand-over code on: the code shows, no button", () => {
  const page = html([order("R1", "ready_for_pickup")], { pickupCode: "4821" });
  has(page, "Code for the kitchen", "4821", "Tell this code to the kitchen.", "The order goes On the way by itself.");
  hasNot(page, ">Picked up<");
});

test("Pick up, a trip: every ready packet is ticked, then Picked up all", () => {
  const page = html([order("R1", "ready_for_pickup"), order("R2", "rider_assigned", { createdAt: ago(4) })]);
  has(page, "This trip · 2 packets", "GS-R1", "GS-R2", "To collect, 2 doors", "Rs\u00a0500", "2 packet baaki · thaile me rakh kar tick karein", "Picked up all");
});

test("On the way: who, the total, Could not deliver, then the door steps", () => {
  const way = html([order("O1", "out_for_delivery", { deliveryNotes: "Ring the bell twice" })], { supportPhone: "+911234567890" });
  has(way, "On the way", "No. GS-O1", "Satvik Jain", "402, Boring Road", "Call Satvik", "Navigate", "Note ·", "Ring the bell twice", "To collect at door", "Could not deliver?", "Call GoServe", "I am at the door");
  hasNot(way, "Say at the door", ">Collect<", "km away · on the way");

  const noPin = order("O2", "out_for_delivery");
  (noPin.address as any).location = undefined;
  const near = html([noPin]);
  has(near, "Arriving · tell Satvik");
  hasNot(near, "Navigate", "I am at the door");

  const door = html([order("A1", "arriving")], { supportPhone: "+911234567890" });
  has(door, "Say at the door", "Namaste sir, main Raju, GoServe kitchen team se. Thank you for ordering.", "Call support", ">Collect<");
  hasNot(door, "Call GoServe", "Arriving · tell", "&amp; Complete");

  const online = html([order("A2", "arriving", { paymentMethod: "upi_intent" })]);
  has(online, "Paid online", ">Delivered<");
  hasNot(online, ">Collect<", "To collect at door");
});

test("Collect payment: the amount is on the slip, never in a button", () => {
  const job = order("A1", "arriving");
  const page = html([job], { initialView: { collectId: "A1" } });
  has(page, "Collect payment", "Satvik Jain", "To collect", "Rs\u00a0250", "Money not collected?", ">Took cash<", "Back");
  hasNot(page, "Paid by UPI", "Took cash Rs\u00a0");
  const upi = html([job], { initialView: { collectId: "A1" }, methods: ["cash", "upi_door"], qrUrl: "https://example.com/qr.png" });
  has(upi, "Pehle paisa, phir button.", ">Took cash<", ">Paid by UPI<");
  const noQr = html([job], { initialView: { collectId: "A1" }, methods: ["cash", "upi_door"] });
  has(noQr, "UPI at the door has no QR yet. Take cash, or ask the admin to upload the QR.");
  hasNot(noQr, ">Paid by UPI<");
});

test("Delivered slip: the stamp, the time, the cash he holds and a true next step", () => {
  const d = order("D1", "delivered", { actualDeliveryTime: ago(1) });
  const last = html([d], { initialView: { doneId: "D1" } });
  has(last, "Delivery", "No. GS-D1", "Delivered", "At the door", "Collected", "Rs\u00a0250", "Cash aapke paas Rs\u00a0250", "Koi order nahin · kitchen par lautein", ">Done<");
  const more = html([d, order("R1", "ready_for_pickup")], { initialView: { doneId: "D1" } });
  has(more, ">Next delivery<");
  hasNot(more, "Koi order nahin", "Next delivery ›");
});

test("Today: the cash row, then one row per delivery; empty says so", () => {
  const page = html([order("D1", "delivered", { actualDeliveryTime: ago(1) }), order("R1", "ready_for_pickup")], { initialTab: "today" });
  has(page, "1 delivered", "Cash aapke paas", "Aaj raat kitchen me jama karein", "Rs\u00a0250", "No. GS-D1 · ", "Satvik Jain · 402, Boring Road, Near the temple", "Collected");
  hasNot(page, "Cash in hand", "in hand", "Older due", "No deliveries yet today");
  const closes = html([], { initialTab: "today", kitchen: { closes: "23:00" } });
  has(closes, "Aaj raat kitchen me jama karein · 23:00 tak", "No deliveries yet today", "Each delivery lands here with its cash.");
});

test("Me: rows only, no duty switch", () => {
  const page = html([], { initialTab: "me", kitchen: { lat: 25.612, lng: 85.1215, phone: "+911234567890" } });
  has(page, "Raju Kumar", "Phone", "+91 98110 99887", "Kitchen ka raasta", "Kitchen ko call", "Send feedback", "Sign out");
  hasNot(page, "Duty Status", "ONLINE", "OFFLINE");
  const bare = renderToStaticMarkup(<RiderScreen gate={{ ...gate, phone: null }} initialOrders={[]} initialTab="me" kitchen={null} />);
  has(bare, "Not saved yet");
  hasNot(bare, "Kitchen ka raasta", "Kitchen ko call");
});

test("rider: web's numbers (states rider-* at 62d2cf4, as a phone draws them), Day and Night", () => {
  const { ink } = require("@goserve/design-system");
  const { riderLayout } = require("./RiderScreen");
  const { slipLayout } = require("@goserve/ui-components");
  for (const theme of ["day", "night"]) {
    const t = ink(theme), s = riderLayout(t), sl = slipLayout(t);
    assert.deepEqual([s.head.paddingBottom, s.h1.fontSize, s.back.width, s.back.marginVertical, s.dot.width, s.dotOn.backgroundColor], [12, 24, 44, -10, 8, t.color.mdPrimary], "the tight Back keeps the head 49");
    assert.deepEqual([sl.flat.marginTop, sl.flat.borderTopWidth, sl.flatBody.paddingTop], [8, 1, 13], "the plain slip: an 8 high top with a hairline (story 1163)");
    assert.deepEqual([s.bottom.paddingTop, s.bottom.gap, s.bottom.borderTopWidth, s.pair.gap, s.foot.fontSize, s.foot.marginTop], [12, 8, 1, 8, 11, 16]);
    assert.deepEqual([s.pickNo.fontSize, s.pickNo.lineHeight, s.pickItems.marginTop, s.pickAddr.fontSize, s.kicker.letterSpacing], [44, 46.2, 8, 15, 0.48]);
    assert.deepEqual([s.round.width, s.round.borderRadius, s.roundGhost.borderWidth, s.whoName.fontSize, s.cantRow.marginTop, s.cant.fontSize], [48, 24, 1.5, 17, -12, 14]);
    assert.deepEqual([s.say.borderLeftWidth, s.say.paddingVertical, s.say.paddingHorizontal, s.say.marginTop, s.doorText.fontSize], [4, 12, 14, 12, 13]);
    assert.deepEqual([s.tick.width, s.tick.borderWidth, s.tick.borderRadius, s.tickNo.fontSize, s.tickAddr.fontSize], [28, 2, 6, 26, 14]);
    assert.deepEqual([s.stamp.borderWidth, s.stampText.fontSize, s.clock.lineHeight, s.clockB.fontSize, s.changeHit.marginTop], [3, 34, 20.3, 22, -10]);
    assert.deepEqual([s.row.minHeight, s.rowButton.minHeight, s.rowTall.minHeight, s.cash.fontSize, s.due.color], [53, 52, 65, 22, t.color.mdError], "a div row 53, a button row 52");
  }
});

test("past days (story 1442): the last n days with a delivery, newest first; the older cash still due; the Pichhle din row", () => {
  const { pastDayList, olderDue, dayName, dayShort } = require("./RiderScreen");
  const day = (n: number, h = 13) => { const d = new Date(NOW); d.setDate(d.getDate() - n); d.setHours(h, 0, 0, 0); return d.toISOString(); };
  const all = [
    order("T", "delivered", { actualDeliveryTime: day(0) }),
    order("Y1", "delivered", { actualDeliveryTime: day(1) }),
    order("Y2", "delivered", { actualDeliveryTime: day(1, 15), paymentMethod: "upi" as Order["paymentMethod"] }),
    order("D3", "delivered", { actualDeliveryTime: day(3) }),
    order("OLD", "delivered", { actualDeliveryTime: day(9) }),
  ];
  const days = pastDayList(all, 7, NOW);
  assert.deepEqual(days.map((d: any) => d.orders.length), [2, 1], "today and days past the number are left out");
  assert.deepEqual([days[0].cash, days[0].due], [250, 250], "cash of pay-at-door orders only");
  const older = olderDue(all, NOW);
  assert.equal(older.rupees, 750);
  assert.equal(dayShort(older.from), dayShort(new Date(day(9))));
  assert.match(dayName(new Date(2026, 11, 9)), /^Wed, 9 Dec$/);
  const page = html(all, { initialTab: "today" });
  has(page, "Purana cash baaki", "Pichhle din");
  hasNot(html(all, { initialTab: "today", pastDays: 0 }), "Pichhle din");
  const list = html(all, { initialTab: "today", initialPast: "list" });
  has(list, "Pichhle din", "Back to Today", "1 delivery", "Baaki");
  has(html(all, { initialTab: "today", initialPast: "list", pastDays: "fail" }), "Could not load the past days.", "Try again");
  const one = html(all, { initialTab: "today", initialPast: new Date(day(1)).toDateString() });
  has(one, "Back to Pichhle din", "2 delivered", "No. GS-Y1", "kitchen me jama karein");
  hasNot(one, "Satvik Jain", "Boring Road");
});

// FND-0169 (S9): the bubble ask (board 07 Ask) stacks its two buttons full width, "Not now" (outline) above "Open the setting"
// (filled, last). The owner's rule: an ask the business wants answered yes stacks its buttons so one is the clear choice.
test("bubble ask: the two buttons stack full width, Not now above Open the setting", () => {
  const out = renderToStaticMarkup(<BubbleAskActions onAnswer={() => {}} />);
  const no = out.indexOf('data-testid="bubble-not-now"'), yes = out.indexOf('data-testid="bubble-open-setting"');
  assert.ok(no >= 0 && yes > no, "Not now first, Open the setting last");
  const wrap = out.slice(0, out.indexOf(">") + 1);
  assert.ok(!wrap.includes("flex-direction:row"), "the two are not side by side");
  const buttons = out.match(/<button[^>]*>/g) ?? [];
  assert.equal(buttons.length, 2);
  buttons.forEach((b) => assert.ok(!/flex:1|min-width:0/.test(b), "each button fills the width, not a half"));
});

test("N-10 (CR-0024): every rider list sits in the shared scroll cue; nothing shows before it is measured", () => {
  const job = order("A1", "out_for_delivery");
  const pages = {
    "job-cue": [html([order("R1", "ready_for_pickup")]), html([job]), html([job], { initialView: { collectId: "A1" } }), html([order("D1", "delivered", { actualDeliveryTime: ago(1) })], { initialView: { doneId: "D1" } })],
    "today-cue": [html([], { initialTab: "today" })],
    "me-cue": [html([], { initialTab: "me" })],
  };
  for (const [id, hs] of Object.entries(pages)) for (const h of hs) { assert.match(h, new RegExp(`data-testid="${id}"`), id); assert.doesNotMatch(h, /See below/); }
  const src = require("fs").readFileSync(require.resolve("./RiderScreen"), "utf8") as string;
  assert.match(src, /testID="past-cue"/, "Pichhle din too");
});
