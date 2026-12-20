import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { Order } from "@goserve/domain-models";
import { apiClient } from "@goserve/api-client";
import { AdminNumbers, dayNumbers, sumNumbers } from "./AdminNumbers";

const order = (status: Order["status"], grandTotal: number, paymentMethod: Order["paymentMethod"] = "cod") =>
  ({ id: `${status}-${grandTotal}`, status, paymentMethod, pricing: { grandTotal } } as unknown as Order);

const orders = [order("delivered", 320), order("delivered", 180), order("delivered", 500, "upi_qr"), order("cancelled", 999), order("preparing", 250)];

test("dayNumbers: counts come from the orders; cash is only delivered cash orders", () => {
  const [row] = dayNumbers(orders);
  assert.deepEqual({ orders: row.orders, delivered: row.delivered, cancelled: row.cancelled, cash: row.cash }, { orders: 5, delivered: 3, cancelled: 1, cash: 500 });
  assert.deepEqual(sumNumbers([row, row]), { orders: 10, delivered: 6, cancelled: 2, cash: 1000 });
  assert.deepEqual(dayNumbers([]), [], "web's read gives a row only for a kitchen with orders today");
});

test("AdminNumbers: web tiles and one row per kitchen", () => {
  const html = renderToStaticMarkup(React.createElement(AdminNumbers, { rows: dayNumbers(orders), live: 1, kitchens: [{ open: true, active: true }, { open: false, active: true }] }));
  for (const w of ["Orders", "1 live", "Delivered", "1 cancelled", "Cash today", "Rs\u00a0500", "Kitchens open", "1 of 2", "Per kitchen", "GoServe Central Patna", "5 orders · 3 delivered · 1 cancelled"]) assert.ok(html.includes(w), w);
});

test("AdminNumbers: no made-up numbers or tiles that web does not have", () => {
  const html = renderToStaticMarkup(React.createElement(AdminNumbers, { rows: dayNumbers([]) }));
  for (const gone of ["Avg SLA", "Success Rate", "Total GMV", "9,680", "Sold-out swap"]) assert.ok(!html.includes(gone), gone);
});

test("AdminNumbers: error and loading states", () => {
  assert.ok(renderToStaticMarkup(React.createElement(AdminNumbers, { rows: null, error: true })).includes("Could not load the numbers. Try again."));
  assert.ok(renderToStaticMarkup(React.createElement(AdminNumbers, { rows: null })).includes("Loading the numbers"));
});

test("W15: a live build puts the brief block on top of the Numbers page; a parity build draws no brief", () => {
  const draw = () => renderToStaticMarkup(React.createElement(AdminNumbers, { rows: dayNumbers(orders) }));
  const api = apiClient as { live: boolean };
  const was = api.live;
  try {
    api.live = true;
    const live = draw();
    assert.ok(live.includes('data-testid="brief-page"'), "live has the brief");
    assert.ok(live.indexOf('data-testid="brief-page"') < live.indexOf('data-testid="tile-orders"'), "the brief sits above the tiles");
    api.live = false;
    assert.ok(!draw().includes("brief-page"), "parity has no brief");
  } finally {
    api.live = was;
  }
});

test("W16: a live build puts the roster group after Per kitchen; a parity build draws no roster", () => {
  const draw = () => renderToStaticMarkup(React.createElement(AdminNumbers, { rows: dayNumbers(orders) }));
  const api = apiClient as { live: boolean };
  const was = api.live;
  try {
    api.live = true;
    const live = draw();
    assert.ok(live.includes('data-testid="roster-by-hour"'), "live has the roster");
    assert.ok(live.indexOf('data-testid="roster-by-hour"') > live.indexOf('aria-label="Per kitchen"'), "the roster comes after Per kitchen");
    api.live = false;
    assert.ok(!draw().includes("roster-by-hour"), "parity has no roster");
  } finally {
    api.live = was;
  }
});

// ---- 6-S30: the waste block under Per kitchen ----
const wasteRow = {
  dishId: "d-dal", dishName: "Dal Tadka", carriedIn: 0, cooked: 40, sold: 31, lost: 0, left: 6, went: "thrown", there: 40, countedLeft: 6,
  notExplained: 3, share: 0.15, note: null, check: { state: "ok", words: null }, money: { leftPaise: 22800, lostPaise: 0, totalPaise: 22800, note: null },
};
const wasteDay = { kitchenId: "kitchen-1", day: "2026-12-03", ruleVersion: "waste_ledger@1", rows: [wasteRow], there: 40, countedLeft: 6, share: 0.15,
  goalMet: false, lostPaise: 22800, notCounted: 0, part: false, note: null } as unknown as import("@goserve/brain").WasteDay;
const TILE_WORDS = ["Orders", "1 live", "Delivered", "1 cancelled", "Cash today", "Rs 500", "Kitchens open", "1 of 2", "Per kitchen", "GoServe Central Patna", "5 orders · 3 delivered · 1 cancelled"];
const numbers = (waste?: import("@goserve/brain").WasteDay | null) => renderToStaticMarkup(React.createElement(AdminNumbers,
  { rows: dayNumbers(orders), live: 1, kitchens: [{ open: true, active: true }, { open: false, active: true }], ...(waste !== undefined ? { waste } : {}) }));

test("6-S30: the waste block sits under Per kitchen", () => {
  const h = numbers(wasteDay);
  assert.ok(h.indexOf("Per kitchen") > 0 && h.indexOf("Per kitchen") < h.indexOf("Waste today"));
  assert.ok(h.includes("Dal Tadka"));
});

test("6-S30: no counts yet changes nothing else", () => {
  const h = numbers(null);
  assert.ok(h.includes("No counts yet"));
  for (const w of TILE_WORDS) assert.ok(h.includes(w), w);
});

test("6-S30: the sample build asks nothing and shows no block", () => {
  const api = apiClient as { live: boolean };
  const was = api.live;
  try {
    api.live = false;
    const h = numbers();
    assert.ok(!h.includes("Waste today") && !h.includes("No counts yet"));
  } finally {
    api.live = was;
  }
});

// ---- A3-S16: Pins that look wrong, after Waste today and before the roster ----
const { doorRowsFrom } = require("./AdminNumbers") as typeof import("./AdminNumbers");
/** pin (25.617, 85.117); the rider's last fixes about 80 m north of it (as WrongPins.test). */
const doorRow = (i: number): import("@goserve/brain").DoorRow => {
  const at = (hms: string) => `2026-12-0${i}T${hms}+05:30`;
  return { orderId: `c1-o${i}`, customerKey: "c1", pin: { lat: 25.617, lng: 85.117 }, deliveredAt: at("13:05:00"), arrivingAt: null,
    fixes: ["13:04:40", "13:04:50", "13:05:00"].map((hms) => ({ at: at(hms), lat: 25.61772, lng: 85.117 })) };
};
const withDoor = (doorRows?: import("@goserve/brain").DoorRow[] | null) => renderToStaticMarkup(React.createElement(AdminNumbers,
  { rows: dayNumbers(orders), ...(doorRows !== undefined ? { doorRows } : {}) }));

test("A3-S16: no door rows leaves the screen as it was", () => {
  assert.equal(withDoor(null), withDoor());
});

test("A3-S16: door rows show the group after Per kitchen", () => {
  const h = withDoor([1, 2, 3].map(doorRow));
  assert.ok(h.indexOf("Pins that look wrong") > h.indexOf("Per kitchen") && h.indexOf("Per kitchen") > 0);
});

test("A3-S16: the read starts 30 days back", () => {
  assert.equal(doorRowsFrom(new Date("2026-12-11T00:00:00.000Z")), "2026-11-11T00:00:00.000Z");
});

test("A3-S16: in a live build the order is Per kitchen, Waste today, Pins that look wrong, then the roster", () => {
  const api = apiClient as { live: boolean };
  const was = api.live;
  try {
    api.live = true;
    const h = renderToStaticMarkup(React.createElement(AdminNumbers, { rows: dayNumbers(orders), waste: null, doorRows: [1, 2, 3].map(doorRow) }));
    const at = ["Per kitchen", "Waste today", "Pins that look wrong", 'data-testid="roster-by-hour"'].map((w) => h.indexOf(w));
    assert.ok(at.every((x, i) => x > 0 && (i === 0 || x > at[i - 1])), at.join(","));
    assert.match(h, /\d+ m from the pin · 3 orders/);
  } finally {
    api.live = was;
  }
});

test("N-11 (CR-0024): Numbers sits in the shared scroll cue", () => {
  const h = renderToStaticMarkup(React.createElement(AdminNumbers, { rows: dayNumbers([]) }));
  assert.match(h, /data-testid="numbers-cue"/);
  assert.doesNotMatch(h, /See below/);
});
