import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { Order } from "@goserve/domain-models";
import { OrdersScreen, ordersLayout, againOffOf, groups, groupHead, ordersNow, when, dishes, word } from "./OrdersScreen";

const order = (id: string, status: Order["status"], createdAt: string, grandTotal = 320): Order =>
  ({ id, displayId: `GS-${id}`, status, createdAt, items: [{ id: "i1", menuItemId: "m1", name: "Thali", quantity: 2, price: 100, isVeg: true, totalItemPrice: 200 }, { id: "i2", menuItemId: "m2", name: "Roti", quantity: 1, price: 20, isVeg: true, totalItemPrice: 20 }], pricing: { grandTotal } } as unknown as Order);

const props = { kitchenName: "GoServe Central Patna", onOpen: () => {}, onAgain: () => {}, onMenu: () => {} };
const html = (orders: Order[], extra = {}) => renderToStaticMarkup(React.createElement(OrdersScreen, { ...props, orders, ...extra }));

test("OrdersScreen: no orders shows the empty state and the menu button", () => {
  const out = html([]);
  assert.ok(out.includes("History"));
  assert.ok(out.includes("No orders yet"));
  assert.ok(out.includes("See the menu"));
});

test("OrdersScreen: loading shows no empty state", () => {
  assert.ok(!html([], { loading: true }).includes("No orders yet"));
});

test("OrdersScreen: a row shows dishes, time and price under the kitchen name", () => {
  const out = html([order("1", "preparing", new Date().toISOString())]);
  assert.ok(out.includes("GoServe Central Patna"));
  assert.ok(out.includes("2 × Thali, Roti"));
  assert.ok(out.includes("today "));
  assert.ok(out.includes("Cooking"));
  assert.ok(out.includes("Rs\u00a0320"));
});

test("OrdersScreen: only a delivered row has Order again; it has no status word", () => {
  const delivered = html([order("1", "delivered", "2026-11-01T10:00:00Z")]);
  assert.ok(delivered.includes("Order again"));
  assert.ok(!delivered.includes("Delivered"));
  assert.ok(!html([order("2", "preparing", "2026-11-01T10:00:00Z")]).includes("Order again"));
});

test("OrdersScreen: a cancelled order says Cancelled and shows no price", () => {
  const out = html([order("1", "cancelled", "2026-11-01T10:00:00Z", 999)]);
  assert.ok(out.includes("Cancelled"));
  assert.ok(!out.includes("Rs\u00a0999"));
});

test("OrdersScreen: more than three orders shows the newest three and View all", () => {
  const four = [1, 2, 3, 4].map((n) => order(String(n), "delivered", `2026-11-0${n}T10:00:00Z`, 100 + n));
  const out = html(four);
  assert.ok(out.includes("View all"));
  assert.ok(!out.includes("Rs\u00a0101"), "the oldest order is hidden");
  assert.ok(out.includes("Rs\u00a0104"));
  assert.ok(!html(four.slice(0, 3)).includes("View all"));
});

test("OrdersScreen helpers: when, dishes, word", () => {
  const now = new Date(2026, 10, 20, 12, 0);
  assert.equal(when(new Date(2026, 10, 20, 20, 5).toISOString(), now), "today 8:05 pm");
  assert.equal(when(new Date(2026, 10, 19, 9, 30).toISOString(), now), "yesterday 9:30 am");
  assert.equal(dishes(order("1", "delivered", "")), "2 × Thali, Roti");
  assert.equal(word(order("1", "delivered", "")), "");
  assert.equal(word(order("1", "out_for_delivery", "")), "On the way");
});

test("OrdersScreen: web's numbers (state orders at 62d2cf4, as a phone draws it), Day and Night", () => {
  const { ink } = require("@goserve/design-system");
  const { ordersLayout } = require("./OrdersScreen");
  for (const theme of ["day", "night"]) {
    const t = ink(theme), s = ordersLayout(t);
    assert.deepEqual([s.scroll.paddingTop, s.scroll.paddingHorizontal, s.scroll.gap, s.card.borderRadius, s.card.backgroundColor], [16, 20, 16, 16, t.color.mdSurface]);
    assert.deepEqual([s.group.paddingTop, s.group.paddingBottom, s.groupName.fontSize, s.groupName.lineHeight, s.groupLine.fontSize], [16, 8, 24, 26.4, 12]);
    assert.deepEqual([s.row.minHeight, s.row.paddingHorizontal, s.row.gap, s.open.paddingVertical, s.items.fontSize, s.items.lineHeight, s.sub.fontSize], [76, 16, 12, 12, 17, 20.4, 14]);
    assert.deepEqual([s.again.width, s.again.minHeight, s.again.paddingHorizontal, s.againText.fontSize], [112, 44, 8, 14]);
    assert.equal(s.bad.color, t.color.mdError);
  }
});

// S17e: web App.tsx 1297 (d7bd1305): Order again is off while the place's kitchen is closed, or while one Order again runs.
test("againOffOf: off when the kitchen is closed or an Order again is running; on otherwise", () => {
  const words = { main: "Kitchen closed.", sub: "Please look again soon." };
  assert.equal(againOffOf(words, false), true);
  assert.equal(againOffOf(null, true), true);
  assert.equal(againOffOf(null, false), false);
});

test("S29b groups (web OrdersScreen.tsx 21-26, d7bd130): newest first, one group per kitchen; the kitchen cooking now first, the others by their newest order, no kitchen last", () => {
  const o = (id: string, at: string, kitchenId?: string) => ({ id, createdAt: at, kitchenId }) as never;
  const list = [
    o("a1", "2026-12-01T10:00:00Z", "kA"),
    o("n1", "2026-12-09T10:00:00Z"),            // an old row with no kitchen
    o("b1", "2026-12-05T10:00:00Z", "kB"),
    o("c1", "2026-12-07T10:00:00Z", "kC"),
    o("b2", "2026-12-08T10:00:00Z", "kB"),
    o("a2", "2026-12-03T10:00:00Z", "kA"),
  ];
  const ids = (g: [string, { id: string }[]][]) => g.map(([k, os]) => [k, os.map((x) => x.id)]);
  assert.deepEqual(ids(groups(list, "kA")), [["kA", ["a2", "a1"]], ["kB", ["b2", "b1"]], ["kC", ["c1"]], ["", ["n1"]]]);
  assert.deepEqual(ids(groups(list, null)), [["kB", ["b2", "b1"]], ["kC", ["c1"]], ["kA", ["a2", "a1"]], ["", ["n1"]]]);
  assert.deepEqual(ids(groups([], "kA")), []);
});

test("S29d groupHead (web OrdersScreen.tsx 48-55): a known name wins; the kitchen now cooks for you; another; older orders", () => {
  const names = { kA: "HSR Sector 7 Test Kitchen" };
  assert.deepEqual(groupHead("kA", "kA", names, "Here"), { name: "HSR Sector 7 Test Kitchen", line: "cooks for you now" });
  assert.deepEqual(groupHead("kB", "kA", names, "Here"), { name: "Another kitchen", line: "your older orders" });
  assert.deepEqual(groupHead("kB", "kB", {}, "Here"), { name: "Here", line: "cooks for you now" });
  assert.deepEqual(groupHead("", "kA", names, "Here"), { name: "Older orders", line: null });
  assert.deepEqual(groupHead("", "", {}, "Here"), { name: "Here", line: "cooks for you now" }, "a picture build: its orders have no kitchen and are the kitchen now");
});

test("S29d ordersNow: live takes the place's kitchen; a picture build counts its no-kitchen orders as now", () => {
  assert.equal(ordersNow(true, "kA"), "kA");
  assert.equal(ordersNow(true, null), null);
  assert.equal(ordersNow(false, null), "");
});

test("S29d OrdersScreen: one card per kitchen, each with its own View all", () => {
  const o = (id: string, k: string, day: number) => ({ ...order(id, "delivered", `2026-11-0${day}T10:00:00Z`, 100 + day), kitchenId: k }) as Order;
  const list = [o("a1", "kA", 1), o("a2", "kA", 2), o("a3", "kA", 3), o("a4", "kA", 4), o("b1", "kB", 5)];
  const out = html(list, { kitchenId: "kA", kitchenNames: { kA: "HSR Sector 7 Test Kitchen" } });
  assert.ok(out.includes("HSR Sector 7 Test Kitchen"));
  assert.ok(out.includes("Another kitchen"));
  assert.ok(out.includes("your older orders"));
  assert.equal(out.split("View all orders of").length - 1, 1, "only the kitchen with four orders has View all");
  assert.ok(out.includes("View all orders of HSR Sector 7 Test Kitchen"));
});

// N-04 (web CR-0012, CR-0025): Order again, while off, has the shared waiting edge in Day and at Night.
test("ordersLayout: Order again off has the waiting button's inner edge, Day and Night", () => {
  const { ink } = require("@goserve/design-system");
  for (const t of [ink("day"), ink("night")]) {
    const a = ordersLayout(t).againOff;
    assert.deepEqual([a.borderWidth, a.borderColor], [1, t.theme === "night" ? t.color.gray : `${t.color.disabledText}8c`], t.theme);
  }
});

test("N-08 (CR-0024): History's list sits in the shared scroll cue; nothing shows before it is measured", () => {
  const h = html([order("o1", "delivered", "2026-12-01T20:00:00Z")]);
  assert.match(h, /data-testid="orders-cue"/);
  assert.doesNotMatch(h, /See below/);
});
