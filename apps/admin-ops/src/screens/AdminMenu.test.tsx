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
  assert.ok(html.includes("Rs\u00a0120"));
  assert.ok(html.includes("Rs\u00a099.50"));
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

test("dishProblem: web's limits and words", async () => {
  const { dishProblem } = await import("./AdminMenu");
  const ok = { name: "Dal Tadka", price: "90", category: "Mains" };
  assert.equal(dishProblem(ok), null);
  assert.equal(dishProblem({ ...ok, name: "D" }), "The dish name must be 2 to 60 characters.");
  assert.equal(dishProblem({ ...ok, price: "0" }), "Type the price in rupees, for example 220 or 220.50. It must be more than zero.");
  assert.equal(dishProblem({ ...ok, price: "5000.01" }), "The price can be Rs\u00a05,000 at most.");
  assert.equal(dishProblem({ ...ok, category: "x".repeat(31) }), "The category can be 30 characters at most.");
});
