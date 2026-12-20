import "../../../../test-setup";
import test, { mock } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Order, OrderStatus } from "@goserve/domain-models";
// react-native-web draws a Modal in a portal, which a static render cannot see. Show its children in place.
const modalPath = require.resolve("react-native-web/dist/cjs/exports/Modal");
require(modalPath);
require.cache[modalPath]!.exports = { __esModule: true, default: ({ visible, children }: { visible?: boolean; children?: React.ReactNode }) => (visible ? React.createElement(React.Fragment, null, children) : null) };
// A require, not an import: imports run first, before the Modal stub above is in place.
const {
  KitchenScreen, webStatus, nextStep, staffLabel, newTickets, cookingTickets, readyTickets,
  cancelLine, justCancelled, to24h, outsideHours, deliveredToday, cashByRider, ticketTime,
} = require("./KitchenScreen") as typeof import("./KitchenScreen");
import { KitchenGateState } from "./KitchenGate";

// T1: one fixed noon is "now" for the fixtures and for the screen's own clock (it reads new Date() while it draws), so a run
// just after midnight no longer moves orders made "10 minutes ago" into yesterday. Only Date is held; timers run as normal.
const NOON = new Date(2026, 11, 10, 12, 0, 0).getTime();
mock.timers.enable({ apis: ["Date"], now: NOON });
const NOW = new Date();
const ago = (min: number) => new Date(NOW.getTime() - min * 60_000).toISOString();
const order = (id: string, status: OrderStatus, more: Partial<Order> = {}): Order => ({
  id, displayId: `GS-${id}`, customerId: "c", customerName: "Satvik", customerPhone: "+91 98110 12345",
  address: { id: "a", label: "Home", houseNumber: "402", streetName: "Boring Road", landmark: "Near the temple", city: "Patna", state: "Bihar", pincode: "800001", contactName: "Satvik", contactPhone: "+91 98110 12345", location: { latitude: 25.612, longitude: 85.123 } },
  items: [{ id: "l1", menuItemId: "item-1", name: "Ghar Ki Veg Thali", price: 119, quantity: 2, isVeg: true, totalItemPrice: 238 }],
  pricing: { itemTotal: 238, deliveryFee: 0, packagingFee: 0, platformFee: 0, gstAmount: 12, tipAmount: 0, discountAmount: 0, grandTotal: 250 },
  status, paymentMethod: "cod", paymentStatus: "pending", createdAt: ago(10), estimatedDeliveryTime: "14 mins", ...more,
} as Order);

const gate: KitchenGateState = {
  kitchenId: "kit-patna-1", name: "Patna Central Kitchen", open: true, opensAt: "00:00", closesAt: "23:59",
  lat: 25.612, lng: 85.1215, email: "chef@goserve.in", flipOpen: async () => {}, retry: () => {}, signOut: () => {},
};
const all: Order[] = [
  order("N2", "confirmed", { createdAt: ago(3) }),
  order("N1", "confirmed", { createdAt: ago(8) }),
  order("A1", "kitchen_accepted", { kitchenNotes: "Less oil, make spicy" }),
  order("P1", "preparing"),
  order("R1", "ready_for_pickup", { riderId: "r1", riderName: "Rahul" }),
  order("R2", "rider_assigned"),
  order("O1", "out_for_delivery"),
  order("D1", "delivered", { riderId: "r1", riderName: "Rahul", actualDeliveryTime: ago(1) }),
  order("D0", "delivered", { riderId: "r1", riderName: "Rahul", createdAt: ago(60 * 48) }),
  order("X1", "cancelled", { cancellationReason: "We are closing early today." }),
  order("U1", "payment_pending"),
];
const html = (props: Partial<React.ComponentProps<typeof KitchenScreen>> = {}) =>
  renderToStaticMarkup(<KitchenScreen gate={gate} initialOrders={all} {...props} />);

test("status map: each native status stands for one web status", () => {
  assert.equal(webStatus("confirmed"), "placed");
  assert.equal(webStatus("kitchen_accepted"), "accepted");
  assert.equal(webStatus("preparing"), "preparing");
  assert.equal(webStatus("ready_for_pickup"), "ready");
  assert.equal(webStatus("rider_assigned"), "ready");
  assert.equal(webStatus("arriving"), "out_for_delivery");
  assert.equal(webStatus("payment_pending"), null);
});

test("split: New, Cooking and Ready hold the right tickets, oldest first", () => {
  assert.deepEqual(newTickets(all).map((o) => o.id), ["N1", "N2"]);
  assert.deepEqual(cookingTickets(all).map((o) => o.id).sort(), ["A1", "P1"]);
  assert.deepEqual(readyTickets(all).map((o) => o.id).sort(), ["R1", "R2"]);
});

test("words: web's step labels and status words", () => {
  assert.deepEqual(nextStep("confirmed"), { to: "kitchen_accepted", label: "Accept" });
  assert.deepEqual(nextStep("kitchen_accepted"), { to: "preparing", label: "Start" });
  assert.deepEqual(nextStep("preparing"), { to: "ready_for_pickup", label: "Ready" });
  assert.equal(nextStep("ready_for_pickup"), null);
  assert.deepEqual((["confirmed", "kitchen_accepted", "preparing", "ready_for_pickup"] as OrderStatus[]).map(staffLabel), ["New", "Accepted", "Cooking", "Ready"]);
});

test("cancelLine: says who cancelled, once", () => {
  assert.equal(cancelLine({}), "Cancelled by the customer · stop cooking");
  assert.equal(cancelLine({ cancellationReason: "cancelled by customer" }), "Cancelled by the customer · stop cooking");
  assert.equal(cancelLine({ cancellationReason: "refused_at_door" }), "Cancelled · refused at the door · stop cooking");
  assert.equal(cancelLine({ cancellationReason: "Cancelled: out of paneer" }), "Cancelled · out of paneer · stop cooking");
});

test("justCancelled: a ticket the cook had stays one minute, then leaves", () => {
  const t = NOW.getTime();
  assert.deepEqual(justCancelled(all, { X1: t - 30_000 }, t).map((o) => o.id), ["X1"]);
  assert.deepEqual(justCancelled(all, { X1: t - 61_000 }, t), []);
  assert.deepEqual(justCancelled(all, {}, t), [], "a ticket the cook never had is not shown");
});

test("hours: 12-hour and 24-hour times, and a kitchen that closes past midnight", () => {
  assert.equal(to24h("11:00 PM"), "23:00");
  assert.equal(to24h("12:15 AM"), "00:15");
  assert.equal(to24h("12:00 PM"), "12:00");
  assert.equal(to24h("22:00:00"), "22:00");
  assert.equal(to24h(null), null);
  assert.equal(outsideHours("11:00 AM", "11:00 PM", "23:30"), true);
  assert.equal(outsideHours("11:00 AM", "11:00 PM", "12:00"), false);
  assert.equal(outsideHours("18:00", "02:00", "01:00"), false);
  assert.equal(outsideHours("18:00", "02:00", "03:00"), true);
  assert.equal(outsideHours(null, "23:00", "23:30"), false);
});

test("today and cash: only today's delivered orders count; older cash is its own number; a hand-over moves it", () => {
  const done = deliveredToday(all, NOW);
  assert.deepEqual(done.map((o) => o.id), ["D1"]);
  assert.deepEqual(cashByRider(done, all, new Set()), [{ rider: "r1", name: "Rahul", inHand: 250, handed: 0, older: 250 }]);
  assert.deepEqual(cashByRider(done, all, new Set(["D1", "D0"])), [{ rider: "r1", name: "Rahul", inHand: 0, handed: 250, older: 0 }]);
  assert.deepEqual(cashByRider([], [order("D2", "delivered", { riderId: "r2", paymentMethod: "card", actualDeliveryTime: ago(1) })], new Set()), [], "a paid-online order is not cash");
});

test("ticketTime: another day shows the date too", () => {
  const t = Date.parse("2026-12-01T10:00:00");
  assert.match(ticketTime("2026-12-01T09:05:00", t), /^09:05$/);
  assert.match(ticketTime("2026-11-29T19:00:00", t), /^29 Nov 19:00$/);
});

test("New tab: web's header, tickets without a button, and the three tabs", () => {
  const out = html();
  assert.match(out, />New</);
  assert.match(out, /Open · 2 new/);
  assert.match(out, /No\. GS-N1 · /);
  assert.match(out, /2 × Ghar Ki Veg Thali/);
  assert.doesNotMatch(out, /Rs\u00a0/, "no price on a ticket");
  assert.doesNotMatch(out, /aria-label="(Accept|Start|Ready) /, "Accept is on the sheet, not on the row");
  assert.doesNotMatch(out, /GS-A1/, "a cooking ticket is not on New");
  for (const word of ["Cooking", "Today"]) assert.match(out, new RegExp(`>${word}<`));
  assert.doesNotMatch(out, /See tickets|Near the temple/);
});

test("New tab, empty: web's words", () => {
  const out = html({ initialOrders: all.filter((o) => o.status !== "confirmed") });
  assert.match(out, /Open · quiet/);
  assert.match(out, /No new tickets/);
  assert.match(out, /No new orders\. Keep this page open\./);
  assert.match(out, /Today · 1 done/);
});

test("Cooking tab: Start and Ready, the ready group, the rider, and the new-order bar", () => {
  const out = html({ initialTab: "cooking" });
  assert.match(out, /Open · 2 on the stove/);
  assert.match(out, /aria-label="Start GS-A1"[^>]*>.*?>Start</);
  assert.match(out, /aria-label="Ready GS-P1"[^>]*>.*?>Ready</);
  assert.match(out, /Less oil, make spicy/);
  assert.match(out, /Ready · give to the rider/);
  assert.match(out, />Rahul</);
  assert.match(out, /Rider on the way/);
  assert.match(out, /2 new orders/);
  assert.match(out, /Oldest 8 min · See/);
  assert.doesNotMatch(out, /Start cooking|Ready \/ Pack|min away|GS-O1|GS-X1/);
});

test("Cooking tab, empty: web's words", () => {
  const out = html({ initialTab: "cooking", initialOrders: [] });
  assert.match(out, /Nothing on the stove/);
  assert.match(out, /Accepted tickets come here\. Start when the pan is on, Ready when it is packed\./);
});

test("Today tab: web's sections and words", () => {
  const out = html({ initialTab: "kitchen" });
  assert.match(out, /Patna Central Kitchen/);
  assert.match(out, /Today · 1 done · Rs\u00a0250 cash today/);
  assert.match(out, /Open for orders/);
  assert.match(out, /Till 23:59 · off shows &quot;closed&quot; at once/);
  assert.match(out, /Cash from riders/);
  assert.match(out, /Rs\u00a0250 in hand · older: Rs\u00a0250/);
  assert.match(out, />Confirm hand-over</);
  assert.match(out, /Signed in as/);
  assert.match(out, /chef@goserve\.in/);
  assert.match(out, />Sign out</);
  assert.match(out, /Send feedback/);
  assert.doesNotMatch(out, /Dishes &amp; Stock|revenue|completed|Rider Rahul/);
});

test("Today tab: the closed, unknown and no-gate states", () => {
  assert.match(html({ initialTab: "kitchen", gate: { ...gate, open: false } }), /Closed · customers see it now/);
  const unknown = html({ initialTab: "kitchen", gate: { ...gate, open: null } });
  assert.match(unknown, /Could not read the kitchen\./);
  assert.match(unknown, />Try again</);
  assert.match(html({ initialTab: "kitchen", gate: null }), /The open switch and the dishes are on the kitchen app, after a Google sign-in\./);
});

test("Today tab: web's numbers (state kitchen-today at 62d2cf4), Day and Night; dishes shown at once; the switch and small ghost buttons", () => {
  const { ink } = require("@goserve/design-system");
  const { kitchenLayout } = require("./KitchenScreen");
  const { toolsLayout } = require("./KitchenTools");
  for (const theme of ["day", "night"]) {
    const t = ink(theme), s = kitchenLayout(t), d = toolsLayout(t);
    // web's rows are content-box: 52 / 64 inside plus the 1 line
    assert.deepEqual([s.row.minHeight, s.rowTall.minHeight, s.row.borderBottomWidth, s.row.gap, s.label.paddingVertical, s.label.gap], [53, 65, 1, 12, 8, 2]);
    assert.deepEqual([s.today.paddingHorizontal, s.today.paddingBottom, s.today.paddingTop], [t.size.gutter, 16, undefined], "no space above the foot line but its own 16");
    assert.deepEqual([s.group.paddingTop, s.h2.fontSize, s.h2.color, s.h2.marginBottom], [16, 12, t.color.textMuted, 8]);
    assert.match(String(s.h2.fontFamily), /Mono/i, "the group heading is mono, as web's h2");
    assert.deepEqual([s.rowLabel.fontSize, s.rowText.fontSize, s.rowSub.fontSize, s.rowSub.color, s.go.fontSize, s.go.color], [16, 16, 12, t.color.textMuted, 20, t.color.mdPrimary]);
    assert.deepEqual([d.group.paddingTop, d.groupHead.fontSize, d.row.minHeight, d.dish.gap, d.name.fontSize, d.soldTag.borderColor], [16, 12, 53, 10, 16, t.color.mdError]);
  }
  const dishes = [
    { id: "d1", name: "Butter Chicken", category: "Dishes", price: 320, stockStatus: "in_stock" },
    { id: "d2", name: "Dal Makhani", category: "Dishes", price: 220, stockStatus: "sold_out", isVeg: true },
  ] as unknown as import("@goserve/domain-models").MenuItem[];
  const out = html({ initialTab: "kitchen", initialDishes: dishes });
  assert.match(out, /aria-label="Open for orders" role="switch"/, "the shared 52 x 32 switch, read as a switch");
  assert.match(out, /aria-label="Mark Butter Chicken sold out"/);
  assert.match(out, /aria-label="Put Dal Makhani back in stock"/);
  assert.match(out, />Back in stock</);
  assert.ok(out.indexOf("Butter Chicken") < out.indexOf("Cash from riders"), "story 1456: the dishes first; cash and account after");
  assert.ok(out.indexOf("Cash from riders") < out.indexOf("Signed in as"));
  const none = html({ initialTab: "kitchen", initialDishes: dishes, initialOrders: [order("Z1", "delivered", { riderId: "r9", riderName: "Amit Kumar", pricing: { grandTotal: 0 } as Order["pricing"] })] });
  assert.match(none, /aria-label="Confirm hand-over Amit Kumar"[^>]*aria-disabled="true"|aria-disabled="true"[^>]*aria-label="Confirm hand-over Amit Kumar"/, "nothing in hand: the button is off");
});

test("Enter code: only while the switch is on, only on a Ready ticket that has a rider", () => {
  const off = html({ initialTab: "cooking" });
  assert.doesNotMatch(off, /Enter code/, "web's switch is off by default");
  assert.match(off, />Rahul</);
  const on = html({ initialTab: "cooking", pickupCodeOn: true });
  assert.match(on, /aria-label="Enter code GS-R1"[^>]*>.*?>Enter code</);
  assert.doesNotMatch(on, /Enter code GS-(R2|A1|P1)/, "no rider yet, or not ready: no code");
  assert.match(on, /Rider on the way/, "a ready ticket with no rider keeps its waiting line");
  assert.doesNotMatch(on, /4 digit code/, "the sheet is closed until the tap");
});

test("Enter code: the sheet opens over Cooking with the ticket's number and dishes", () => {
  const out = html({ initialTab: "cooking", pickupCodeOn: true, initialCodingId: "R1" });
  assert.match(out, />Rider&#x27;s code</);
  assert.match(out, /Ask the rider for the 6 digit code\. Order GS-R1 · 2 × Ghar Ki Veg Thali/);
  assert.match(out, />Close</, "web's Sheet head: Close is a link at the right");
});

test("Confirm hand-over: web's sheet, its words, and Not now then Confirm (the filled one last)", () => {
  const { stage } = require("../../../../tests/stage");
  const st = stage(<KitchenScreen gate={gate} initialOrders={all} initialTab="kitchen" />);
  assert.equal(st.modal()?.visible, false, "shut until a Confirm hand-over is tapped");
  assert.deepEqual(st.order().filter((id: string) => id.startsWith("handover-") && id !== "handover-sheet"), ["handover-not-now", "handover-confirm"]);
});

test("K4: one ticket over the tabs, with web's words and its one button", () => {
  const out = html({ initialTab: "cooking", initialOpenId: "A1" });
  assert.match(out, />Ticket</);
  assert.match(out, />No\. GS-A1</);
  assert.match(out, /aria-label="Back to cooking tickets"/);
  // the order is 10 minutes old by the real clock: just after midnight it was placed yesterday, and the ticket then
  // says the day too (ticketTime), as web. Seen on the rig at 00:03 UTC: "Placed 9 Dec 23:53".
  assert.match(out, /Placed (\d{1,2} [A-Z][a-z]{2} )?\d\d:\d\d/);
  assert.match(out, />Accepted</);
  assert.match(out, /2 × Ghar Ki Veg Thali/);
  assert.match(out, /Less oil, make spicy/);
  assert.match(out, /aria-label="Start GS-A1"/);
  assert.doesNotMatch(out, /role="tab"|GS-P1|Rs\u00a0/, "the tabs and the other tickets are under it; no prices");
  assert.doesNotMatch(html({ initialTab: "cooking", initialOpenId: "R1" }), /aria-label="(Start|Ready|Accept) /, "a ready ticket has no step left");
});

test("a New ticket opens its sheet over the tab, not the K4 view", () => {
  const out = html({ initialOpenId: "N1" });
  assert.match(out, /role="tab"/);
  assert.doesNotMatch(out, />Ticket</);
});

test("kitchen: web's numbers (states kitchen-empty, kitchen-new, kitchen-cooking at 62d2cf4), Day and Night; the alerts band", () => {
  const { ink } = require("@goserve/design-system");
  const { kitchenLayout } = require("./KitchenScreen");
  for (const theme of ["day", "night"]) {
    const t = ink(theme), s = kitchenLayout(t);
    assert.deepEqual([s.h1.fontSize, s.h1.color, s.dot.width, s.dot.marginRight, s.dotOn.backgroundColor], [24, t.color.mdPrimary, 8, 6, t.color.mdPrimary]);
    assert.deepEqual([s.ticket.padding, s.ticket.marginBottom, s.ticket.gap, s.ticket.borderRadius, s.ticket.backgroundColor, s.ticketOpen.gap], [14, 12, 12, 6, t.color.card, 4]);
    assert.deepEqual([s.line.fontSize, s.line.lineHeight, s.tagText.fontSize, s.tagText.lineHeight, s.tag.backgroundColor, s.tagReady.backgroundColor, s.tagOutline.borderWidth], [20, 26, 12, 15.6, t.color.statusCooking, t.color.statusReady, 1.5]);
    assert.deepEqual([s.wait.width, s.stepButton.width, s.kalert.padding, s.kalert.marginVertical, s.kalertText.fontSize, s.foot.fontSize, s.foot.marginTop], [112, 112, 12, 12, 14, 11, 16]);
  }
  const blocked = renderToStaticMarkup(React.createElement(KitchenScreen, { gate, initialOrders: [], alerts: "blocked" }));
  assert.match(blocked, /Alerts are blocked on this phone\. Allow notifications in the phone&#x27;s settings\./);
  assert.doesNotMatch(renderToStaticMarkup(React.createElement(KitchenScreen, { gate, initialOrders: [] })), /Alerts are/, "no state known: no band");
});

test("Today tab: Signed in as shows the full email, masked only in the test-only build (E4)", () => {
  const before = process.env.EXPO_PUBLIC_E2E_SIGNIN;
  const out = () => html({ initialTab: "kitchen", gate: { ...gate, email: "cook.one@example.com" } });
  try {
    delete process.env.EXPO_PUBLIC_E2E_SIGNIN;
    assert.match(out(), /cook\.one@example\.com/);
    process.env.EXPO_PUBLIC_E2E_SIGNIN = "1";
    const masked = out();
    assert.match(masked, /c•••@example\.com/);
    assert.doesNotMatch(masked, /cook\.one/);
  } finally {
    if (before === undefined) delete process.env.EXPO_PUBLIC_E2E_SIGNIN; else process.env.EXPO_PUBLIC_E2E_SIGNIN = before;
  }
});

test("N-09 (CR-0024): New, Cooking, Today and the ticket each sit in the shared scroll cue; nothing shows before it is measured", () => {
  const cue = (h: string, id: string) => assert.match(h, new RegExp(`data-testid="${id}"`), id);
  const n = html({ initialTab: "new" }), c = html({ initialTab: "cooking" }), t = html({ initialTab: "kitchen" }), k = html({ initialOpenId: "P1" });
  cue(n, "new-cue"); cue(c, "cooking-cue"); cue(t, "today-cue"); cue(k, "ticket-cue");
  for (const h of [n, c, t, k]) assert.doesNotMatch(h, /See below/);
});
