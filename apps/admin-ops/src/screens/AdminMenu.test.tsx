import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AdminMenu, type DishRow } from "./AdminMenu";

const dishes: DishRow[] = [
  { id: "d1", name: "Veg Thali", price_paise: 12000, available: true },
  { id: "d2", name: "Paneer Roll", price_paise: 9950, available: false },
];

test("AdminMenu: counts dishes and prints prices in rupees", () => {
  const html = renderToStaticMarkup(React.createElement(AdminMenu, { dishes }));
  assert.ok(html.includes("2 dishes"));
  assert.ok(html.includes("₹120"));
  assert.ok(html.includes("₹99.50"));
});

test("AdminMenu: a dish out of stock says Sold out; one dish is singular", () => {
  const html = renderToStaticMarkup(React.createElement(AdminMenu, { dishes }));
  assert.ok(html.includes("Sold out"));
  const one = renderToStaticMarkup(React.createElement(AdminMenu, { dishes: [dishes[0]] }));
  assert.ok(one.includes("1 dish"));
  assert.ok(!one.includes("Sold out"));
});

test("AdminMenu: shows the Add a dish button", () => {
  const html = renderToStaticMarkup(React.createElement(AdminMenu, { dishes: [] }));
  assert.ok(html.includes("+ Add a dish"));
  assert.ok(html.includes("0 dishes"));
});
