import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { Order } from "@goserve/domain-models";
import { PlacedScreen, dueAt, heardFor, nextHeard, rereadArriving, etaView, cancelKind, declinedReason, riderShortName, serverEtaView, webStatus } from "./PlacedScreen";

const T0 = Date.parse("2026-12-01T20:00:00");
const order = (over: Partial<Order> = {}): Order => ({
  id: "ord-1",
  displayId: "GS-4829",
  customerId: "c1",
  customerName: "Satvik",
  customerPhone: "+91 98110 12345",
  address: { id: "a1", label: "Home", houseNumber: "Flat 402", streetName: "Boring Road", pincode: "800001", city: "Patna", state: "Bihar", location: { latitude: 25.61, longitude: 85.12 }, contactName: "Satvik", contactPhone: "+91 98110 12345" },
  items: [{ id: "l1", menuItemId: "m1", name: "Ghar Ki Veg Thali", price: 119, quantity: 2, isVeg: true, totalItemPrice: 238 }],
  pricing: { itemTotal: 238, deliveryFee: 0, packagingFee: 10, platformFee: 0, gstAmount: 0, tipAmount: 0, discountAmount: 20, grandTotal: 228 },
  status: "confirmed",
  paymentMethod: "cod",
  paymentStatus: "pending",
  createdAt: new Date(T0).toISOString(),
  estimatedDeliveryTime: new Date(Date.now() + 14 * 60_000 - 5_000).toISOString(),
  ...over,
});
const html = (over: Partial<Order> = {}, props: Partial<React.ComponentProps<typeof PlacedScreen>> = {}) =>
  renderToStaticMarkup(React.createElement(PlacedScreen, { order: order(over), kitchenName: "GoServe Central Patna", ...props }));
const text = (h: string) => h.replace(/<[^>]+>/g, "|");

test("native status maps to the web status", () => {
  assert.equal(webStatus("confirmed"), "placed");
  assert.equal(webStatus("kitchen_accepted"), "accepted");
  assert.equal(webStatus("rider_assigned"), "ready");
  assert.equal(webStatus("arriving"), "out_for_delivery");
});

test("etaView: counts down, never under 1, never goes up, names the wait when held", () => {
  const due = new Date(T0 + 14 * 60_000).toISOString();
  assert.deepEqual(etaView(due, T0, "placed"), { kind: "time", min: 14, line: "On time" });
  assert.deepEqual(etaView(due, T0 + 20 * 60_000, "preparing"), { kind: "time", min: 1, line: "Waiting on the kitchen" });
  // The server moved the time out: the number the customer saw (9) holds.
  assert.deepEqual(etaView(due, T0, "out_for_delivery", 9), { kind: "time", min: 9, line: "Waiting on the rider" });
  assert.deepEqual(etaView(due, T0, "placed", 20), { kind: "time", min: 14, line: "On time" });
  assert.deepEqual(etaView("14 mins", T0, "placed"), { kind: "working" });
  assert.deepEqual(etaView(undefined, T0, "placed"), { kind: "working" });
});

test("declinedReason: words are the kitchen's, a code is the rider's, none is the customer's", () => {
  assert.equal(declinedReason({ status: "cancelled", cancellationReason: "We ran out of paneer" }), "We ran out of paneer");
  assert.equal(declinedReason({ status: "cancelled", cancellationReason: "refused_at_door" }), null);
  assert.equal(declinedReason({ status: "cancelled" }), null);
  assert.equal(declinedReason({ status: "preparing", cancellationReason: "x y" }), null);
});

test("riderShortName: first name, initials for a long one, a default for none", () => {
  assert.equal(riderShortName("Ramesh Kumar"), "Ramesh");
  assert.equal(riderShortName("Venkatanarasimha Raju"), "V.R.");
  assert.equal(riderShortName(""), "Your rider");
});

test("placed: title, slip, minutes with no clock time, tracker, cancel button", () => {
  const h = html();
  const t = text(h);
  assert.ok(t.includes("|Order placed|"));
  assert.ok(!t.includes("|Live|"), "no Live mark on a placed order");
  assert.ok(t.includes("GoServe Central Patna · 800001"));
  assert.ok(t.includes("No. GS-4829"));
  assert.ok(t.includes("|Placed|"), "the stamp");
  assert.ok(t.includes("|14 min|") && t.includes("|On time|"));
  assert.ok(!/\bBy \d/.test(t) && !/\d:\d\d [ap]m/.test(t), "a promise is minutes, never a clock time");
  assert.ok(!/\bkm\b/.test(t), "no km for the customer");
  assert.ok(t.includes("2 × Ghar Ki Veg Thali") && t.includes("|238|"));
  assert.ok(t.includes("|Delivery|") && t.includes("|Free|"));
  assert.ok(t.includes("|Packaging|") && t.includes("|10|") && t.includes("|Discount|") && t.includes("−20"));
  assert.ok(t.includes("|To pay at door|") && t.includes("|Rs\u00a0228|"));
  assert.ok(h.includes('aria-label="Order progress"'));
  assert.ok(t.includes("|Placed|") && t.includes("|Accepted|") && t.includes("|Cooking|") && t.includes("|Now|"));
  // as web: all six steps are in the list, and a window three rows high (3 x 44 + 1) shows the three round the current one
  assert.ok(t.includes("Ready, rider picks up") && t.includes("|Delivered|"), "the six steps are in the list");
  const { placedLayout } = require("./PlacedScreen");
  const { ink } = require("@goserve/design-system");
  assert.equal(placedLayout(ink("day")).roll.height, 133);
  assert.ok(t.includes("Flat 402, Boring Road, Patna"));
  assert.ok(t.includes("|Cancel order|"));
  assert.ok(!t.includes("Back to menu|") && !t.includes("Ping me"), "no extra button, no second ask for alerts");
});

test("an estimate that is not a time says so; the mock's words count from the order's start", () => {
  assert.ok(text(html({ estimatedDeliveryTime: "soon" })).includes("|Working out the time|"));
  assert.equal(dueAt({ createdAt: new Date(T0).toISOString(), estimatedDeliveryTime: "14 mins" }), new Date(T0 + 14 * 60_000).toISOString());
  assert.ok(text(html({ createdAt: new Date().toISOString(), estimatedDeliveryTime: "14 mins" })).includes("|14 min|"));
});

test("cooking: Your order, Live, no cancel; Call the kitchen only with a number", () => {
  const t = text(html({ status: "preparing" }));
  assert.ok(t.includes("|Your order|") && t.includes("|Live|") && t.includes("|Cooking|"));
  assert.ok(!t.includes("Cancel order") && !t.includes("Call the kitchen"));
  assert.ok(text(html({ status: "preparing" }, { kitchenPhone: "+911234" })).includes("|Call the kitchen|"));
  assert.ok(text(html({ status: "preparing" }, { online: false })).includes("|Offline|"));
  assert.ok(text(html({ status: "preparing" }, { online: false })).includes("No connection. This page shows your last update"));
});

test("ready: the rider line and Call the rider, done steps show their time", () => {
  const t = text(html({ status: "rider_assigned", riderName: "Ramesh Kumar", riderPhone: "+919812345678" }, { kitchenPhone: "+911234", times: { preparing: "2026-12-01T20:05:00" } }));
  assert.ok(t.includes("|Ramesh|") && t.includes("is bringing your order."));
  assert.ok(t.includes("|Ready, rider picks up|") && t.includes("|8:05 pm|"));
  assert.ok(t.includes("|Call the rider|") && !t.includes("Call the kitchen"));
});

test("on the way: map row in place of the rider line, delivery code, at the door", () => {
  const base = { status: "out_for_delivery" as const, riderName: "Ramesh Kumar", riderPhone: "+919812345678" };
  const h = html({ ...base, riderLocation: { latitude: 25.6, longitude: 85.1 } }, { dropCode: "4821" });
  const t = text(h);
  assert.ok(h.includes('aria-label="See the rider on Google Maps"') && t.includes("|See your rider on the map|"));
  assert.ok(!t.includes("is bringing your order."));
  assert.ok(t.includes("|Delivery code|") && t.includes("|4821|") && t.includes("Tell it to the rider when the food is in your hands."));
  assert.ok(!text(html(base, { dropCode: "abc" })).includes("Delivery code"), "only digits are a code");
  assert.ok(!text(html({ status: "preparing" }, { dropCode: "4821" })).includes("Delivery code"), "only on the way");
  const door = text(html({ ...base, status: "arriving" }));
  assert.ok(door.includes("|Rider at your door|") && door.includes("is at your door."));
});

test("delivered: no minutes, no tracker, the door time, feedback last", () => {
  const h = html({ status: "delivered", actualDeliveryTime: "2026-12-01T20:31:00" }, { supportPhone: "+911800" });
  const t = text(h);
  assert.ok(h.includes('aria-label="Order, delivered"') && t.includes("|Delivered|"));
  assert.ok(t.includes("At your door ") && t.includes("|8:31 pm|"));
  assert.ok(t.includes("1 Dec 8:00 pm · "), "a finished slip says when it was ordered");
  assert.ok(!t.includes(" min|") && !h.includes("Order progress") && !t.includes("|Live|") && !t.includes("Flat 402"));
  assert.ok(t.includes("|Cash paid|") && t.includes("|Rs\u00a0228|"));
  assert.ok(text(html({ status: "delivered", paymentMethod: "upi_intent" })).includes("|Paid by UPI at the door|"));
  assert.ok(t.includes("|Help|") && t.indexOf("|Call support|") < t.indexOf("|Share feedback|"));
  assert.ok(!t.includes("Cancel order"));
});

test("cancelled by the customer: stamp, nothing to pay, no tracker, no cancel button", () => {
  const h = html({ status: "cancelled" }, { times: { cancelled: "2026-12-01T20:03:00" } });
  const t = text(h);
  assert.ok(t.includes("|Your order|") && t.includes("|Cancelled|"));
  assert.ok(t.includes("Cancelled at ") && t.includes("|8:03 pm|"));
  assert.ok(t.includes("|Nothing to pay|") && t.includes("|Rs\u00a00|"));
  assert.ok(!t.includes(" min|") && !h.includes("Order progress") && !t.includes("Cancel order") && !t.includes("could not take"));
  assert.ok(t.includes("|Share feedback|"));
});

test("declined by the kitchen: its words, nothing charged, Order something else last", () => {
  const t = text(html({ status: "cancelled", cancellationReason: "We ran out of paneer" }, { kitchenPhone: "+911234", times: { cancelled: "2026-12-01T20:04:00" } }));
  assert.ok(t.includes("|Declined|"));
  assert.ok(t.includes("GoServe Central Patna could not take this order.") && t.includes("“We ran out of paneer”"));
  assert.ok(t.includes("Declined 8:04 pm · 4 min after you ordered"));
  assert.ok(t.includes("|Nothing was charged.|") && t.includes("|Nothing to pay|"));
  assert.ok(t.indexOf("|Call the kitchen|") < t.indexOf("|Order something else|"));
  assert.ok(!t.includes("Share feedback") && !t.includes("Cancelled at"));
});

test("no order: only the header", () => {
  const t = text(renderToStaticMarkup(React.createElement(PlacedScreen, {})));
  assert.ok(t.includes("|Your order|") && !t.includes("No."));
});

test("placed: web's numbers (states eta-working and tracker-rider-row at 62d2cf4), Day and Night", () => {
  const { placedLayout, stampLook } = require("./PlacedScreen");
  const { ink } = require("@goserve/design-system");
  for (const theme of ["day", "night"]) {
    const t = ink(theme), s = placedLayout(t);
    assert.deepEqual([s.stampRow.paddingTop, s.stampRow.paddingBottom, s.stamp.paddingVertical, s.stamp.paddingHorizontal, s.stamp.borderWidth, s.stampText.fontSize, s.stampText.lineHeight], [10, 4, 8, 16, 3, 34, 34]);
    assert.deepEqual([s.etaBig.fontSize, s.etaBig.marginTop, s.etaBig.color, s.clock.fontSize, s.by.marginTop], [48, 10, t.color.mdPrimary, 14, 4]);
    assert.deepEqual([s.after.paddingTop, s.after.paddingHorizontal, s.after.gap, s.step.height, s.step.paddingHorizontal, s.box.width, s.box.borderRadius], [16, 20, 8, 44, 14, 18, 3]);
    assert.deepEqual([s.riderRow.minHeight, s.riderRow.paddingHorizontal, s.riderIcon.width, s.riderTitle.fontSize, s.riderSub.fontSize], [64, 14, 40, 16, 12]);
    assert.deepEqual([s.bottom.paddingTop, s.bottom.gap, s.notice.padding, s.declined.borderLeftWidth], [12, 8, 12, 4]);
    // the cooking stamp: dark ink on the cooking yellow; a placed one in the placed grey, no fill
    assert.deepEqual(stampLook(t.color, "cooking"), { ink: t.color.mdOnTertiary, fill: t.color.statusCooking });
    assert.deepEqual(stampLook(t.color, "placed"), { ink: t.color.statusPlaced, fill: "transparent" });
  }
});

// FND-0178 (S16a-2): the server's minutes, web lib/eta.ts etaView then holdView at d7bd1305. Port of web tests/unit/eta.test.ts
// (web leaves out the status in S1 and S2; "placed" is the same here: the order waits on the kitchen).
const AT = "2026-11-08T14:00:00Z";
const at = (min: number) => Date.parse(AT) + min * 60_000;
const e = (lo: number | null, late = false, floor?: number | null) => ({ lo, late, at: AT, ...(floor === undefined ? {} : { floor }) });

test("serverEtaView S1: no answer yet, or no number from the server: working it out, never a fixed 20", () => {
  assert.deepEqual(serverEtaView(null, at(0), "placed"), { kind: "working" });
  assert.deepEqual(serverEtaView(e(null), at(0), "placed"), { kind: "working" });
});

test("serverEtaView S2: the server's lo minutes count down between answers, part of a minute rounds up, and stop at 1", () => {
  assert.deepEqual(serverEtaView(e(25), at(0), "placed"), { kind: "time", min: 25, line: "On time" });
  assert.deepEqual(serverEtaView(e(25), at(10), "placed"), { kind: "time", min: 15, line: "On time" });
  assert.deepEqual(serverEtaView(e(25), at(10.5), "placed"), { kind: "time", min: 15, line: "On time" });
  assert.deepEqual(serverEtaView(e(25), at(40), "placed"), { kind: "time", min: 1, line: "On time" });
});

test("serverEtaView S3: late keeps the number and the countdown; the line says who it waits on, never a sorry", () => {
  assert.deepEqual(serverEtaView(e(25, true), at(10), "preparing"), { kind: "time", min: 15, line: "Waiting on the kitchen" });
  assert.deepEqual(serverEtaView(e(25, true), at(0), "placed"), { kind: "time", min: 25, line: "Waiting on the kitchen" });
  assert.deepEqual(serverEtaView(e(25, true), at(0), "ready"), { kind: "time", min: 25, line: "Waiting on the rider" });
  assert.deepEqual(serverEtaView(e(25, true), at(40), "out_for_delivery"), { kind: "time", min: 1, line: "Waiting on the rider" });
});

test("serverEtaView S4: on time has the one line On time", () => {
  assert.deepEqual(serverEtaView(e(25), at(0), "preparing"), { kind: "time", min: 25, line: "On time" });
});

test("serverEtaView item 33: never below the floor, never above the last answer; the waiting line only while the floor holds", () => {
  assert.deepEqual(serverEtaView(e(25, false, 9), at(0), "ready"), { kind: "time", min: 25, line: "On time" });
  assert.deepEqual(serverEtaView(e(25, false, 9), at(20), "ready"), { kind: "time", min: 9, line: "Waiting on the rider" });   // the countdown said 5; the floor holds 9
  assert.deepEqual(serverEtaView(e(25, false, 9), at(20), "preparing"), { kind: "time", min: 9, line: "Waiting on the kitchen" });
  assert.deepEqual(serverEtaView(e(8, false, 12), at(0), "ready"), { kind: "time", min: 8, line: "Waiting on the rider" });   // never more than the last answer
  assert.deepEqual(serverEtaView(e(25, false, 1), at(40), "out_for_delivery"), { kind: "time", min: 1, line: "Waiting on the rider" });
});

test("serverEtaView item 33b: the number the customer saw never goes up; while the true time is above it the line says who the order waits on", () => {
  // Ready: ride 9 + rider 4 gives 13; the screen showed 9
  assert.deepEqual(serverEtaView(e(13), at(0), "ready", 9), { kind: "time", min: 9, line: "Waiting on the rider" });
  assert.deepEqual(serverEtaView(e(13), at(0), "preparing", 9), { kind: "time", min: 9, line: "Waiting on the kitchen" });
  assert.deepEqual(serverEtaView(e(8), at(0), "ready", 9), { kind: "time", min: 8, line: "On time" });   // it fell: show it
  assert.deepEqual(serverEtaView(e(13), at(0), "ready"), { kind: "time", min: 13, line: "On time" });   // nothing shown yet
  assert.deepEqual(serverEtaView(null, at(0), "ready", 9), { kind: "working" });
});

test("the eta prop: given, even as null, the server's minutes show; left out, the order's own estimate stays", () => {
  // the order's own estimate says 14 min (order() above); the server says 25
  const t1 = text(html({}, { eta: { lo: 25, late: false, at: new Date().toISOString(), floor: null } }));
  assert.ok(t1.includes("|25 min|") && t1.includes("|On time|") && !t1.includes("|14 min|"));
  const t2 = text(html({}, { eta: null }));
  assert.ok(t2.includes("|Working out the time|") && !t2.includes(" min|"));
  assert.ok(text(html()).includes("|14 min|"));
});

test("S23a heardFor (web App.tsx 926-935, 1319, d7bd130): the step times and Arriving belong to one order; another order starts from none", () => {
  const a = { placed: "2026-12-11T10:00:00Z" };
  const heardA = nextHeard(null, "A", a, true);
  assert.deepEqual(heardFor(heardA, "A"), { times: a, arriving: true });
  assert.deepEqual(heardFor(heardA, "B"), { times: null, arriving: false });     // order B opens: none of A's shows
  assert.deepEqual(heardFor(nextHeard(heardA, "A", null, true), "A"), { times: a, arriving: true });   // a failed read keeps A's times
  assert.deepEqual(heardFor(nextHeard(heardA, "B", null, false), "B"), { times: null, arriving: false });   // B's read failed: A's never move to B
  assert.deepEqual(heardFor(null, "A"), { times: null, arriving: false });
});

test("S23b (web App.tsx 902, 937-945, d7bd130): Arriving is read again every 30 s only while on the way; once heard it stays, a failed read never takes it back", () => {
  assert.equal(rereadArriving("out_for_delivery"), true);
  for (const s of ["placed", "accepted", "preparing", "ready", "arriving", "delivered", "cancelled"]) assert.equal(rereadArriving(s), false, s);
  const heard = nextHeard(null, "A", null, true);
  assert.equal(heardFor(nextHeard(heard, "A", null, false), "A").arriving, true);   // a failed or late read keeps what is shown
  assert.equal(heardFor(nextHeard(heard, "B", null, false), "B").arriving, false);  // another order starts from none
});

test("S24b cancelKind (web lib/kitchen.ts 29-36, d7bd130): who cancelled, from cancelled_by; an old row from its words", () => {
  const c = (cancelledBy?: string, cancellationReason?: string, status = "cancelled") => ({ status, cancelledBy, cancellationReason }) as never;
  assert.equal(cancelKind(c("customer", "We ran out of gas", "preparing")), null);   // not cancelled
  assert.equal(cancelKind(c("customer", "anything")), "customer");
  assert.equal(cancelKind(c("kitchen")), "declined");
  assert.equal(cancelKind(c("admin")), "declined");
  assert.equal(cancelKind(c("rider", "We ran out of gas")), "rider");
  assert.equal(cancelKind(c(undefined, undefined)), "customer");                     // old rows: no words
  assert.equal(cancelKind(c(undefined, "  cancelled by customer ")), "customer");     // the old customer text
  assert.equal(cancelKind(c(undefined, "refused_at_door")), "rider");
  assert.equal(cancelKind(c(undefined, "We ran out of paneer")), "declined");
  assert.equal(declinedReason(c("admin")), "");                                     // GoServe's cancel with no words is still declined
  assert.equal(declinedReason(c(undefined, "cancelled by customer")), null);
  // the page: GoServe's own cancel says Cancelled, and with no words shows no empty quotes (web PlacedScreen.tsx 110, 151, 181-184)
  const t = text(html({ status: "cancelled", cancelledBy: "admin" }, { times: { cancelled: "2026-12-01T20:04:00" } }));
  assert.ok(t.includes("|Cancelled|") && t.includes("GoServe cancelled this order.") && t.includes("Cancelled 8:04 pm · 4 min after you ordered"));
  assert.ok(!t.includes("Declined") && !t.includes("could not take") && !t.includes("“"));
  const k = text(html({ status: "cancelled", cancelledBy: "kitchen", cancellationReason: "We ran out of paneer" }, {}));
  assert.ok(k.includes("|Declined|") && k.includes("could not take this order.") && k.includes("“We ran out of paneer”"));
});

test("N-07 (CR-0024): Your order's list sits in the shared scroll cue, the foot after it; nothing shows before it is measured", () => {
  const h = html({ status: "out_for_delivery" }, { dropCode: "4821" });
  const cue = h.indexOf('data-testid="placed-cue"'), code = h.indexOf('data-testid="delivery-code"');
  assert.ok(cue >= 0 && cue < code, "the delivery code is inside the cue");
  assert.doesNotMatch(h, /See below/);
});
