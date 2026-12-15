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
