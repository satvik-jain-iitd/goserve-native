import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AdminMenu, DishSheet, dishSaveOf, type DishFields, type DishRow } from "./AdminMenu";
import { COST_TEXT_ERROR } from "../brain/dishCostText";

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

// ---- 6-S27: the cost field, frame B (owner, 15 Dec): Price and Cost to make share a row; Category goes full width under it ----
const dal: DishRow = { id: "d-dal", name: "Dal Tadka", price_paise: 22000, category: "Mains", veg: true, available: true };
const sheet = (cost?: { paise: number | null }) => {
  const RN = require("react-native");   // a Modal is a portal, which a static render leaves out: draw it in place (as KitchenLocation.test)
  const real = RN.Modal;
  RN.Modal = ({ children }: { children?: React.ReactNode }) => children;
  try { return renderToStaticMarkup(React.createElement(DishSheet, { dish: dal, onClose: () => {}, ...(cost ? { cost } : {}) })); } finally { RN.Modal = real; }
};
const fields = (o: Partial<DishFields> = {}): DishFields => ({ name: "Dal Tadka", price: "220", category: "Mains", veg: true, inStock: true, cost: "", ...o });

test("6-S27: no cost prop: no cost field, Price and Category share the row as today", () => {
  const h = sheet();
  assert.ok(h.includes("Price (Rs)"), "the sheet is drawn");
  assert.ok(!h.includes("Cost to make"));
  const p = h.indexOf("Price (Rs)"), c = h.indexOf("Category"), v = h.indexOf(">Veg<");
  assert.ok(p > 0 && p < c && c < v, "Price, then Category, then Veg");
  const withCost = sheet({ paise: 14000 });
  const between = (html: string, x: string, y: string) => html.slice(html.indexOf(x), html.indexOf(y));
  assert.equal(between(h, "Price (Rs)", "Category").replace(/value="[^"]*"/g, ""), between(withCost, "Price (Rs)", "Cost to make (Rs)").replace(/value="[^"]*"/g, ""), "Category sits in the Price row's second half, as Cost to make does in frame B");
});

test("6-S27: a cost of 14000 paise shows 140 in Cost to make, next to Price; Category moves under the row", () => {
  const h = sheet({ paise: 14000 });
  const at = h.indexOf("Cost to make (Rs)");
  assert.ok(at > h.indexOf("Price (Rs)") && at < h.indexOf("Category"), "Price, Cost to make, then Category");
  assert.match(h.slice(at), /^[^]*?<input[^>]*value="140"/);
  assert.ok(sheet({ paise: null }).includes("Cost to make (Rs)"), "a dish with no cost yet still gets the field");
});

test("6-S27: only the cost changed: the cost is saved, the dish change is empty", () => {
  assert.deepEqual(dishSaveOf(dal, fields({ cost: "42" }), { paise: 3800 }), { change: {}, costPaise: 4200 });
  assert.deepEqual(dishSaveOf(dal, fields({ cost: "38" }), { paise: 3800 }), { change: {}, costPaise: null }, "unchanged cost: no cost save");
  assert.deepEqual(dishSaveOf(dal, fields({ cost: "42" })), { change: {}, costPaise: null }, "no cost prop: the cost text is never read");
});

test("6-S27: 'abc' or -5 saves nothing and says COST_TEXT_ERROR", () => {
  assert.deepEqual(dishSaveOf(dal, fields({ cost: "abc", price: "250" }), { paise: 3800 }), { error: COST_TEXT_ERROR });
  assert.deepEqual(dishSaveOf(dal, fields({ cost: "-5" }), { paise: 3800 }), { error: COST_TEXT_ERROR });
});

test("N-11 (CR-0024): Add a dish sits in the shared scroll cue", () => {
  const h = renderToStaticMarkup(React.createElement(require("./AdminCity").AdminCity, { view: { kind: "adddish", id: "kitchen-1" } }));
  assert.match(h, /data-testid="add-dish-cue"/);
  assert.doesNotMatch(h, /See below/);
});
