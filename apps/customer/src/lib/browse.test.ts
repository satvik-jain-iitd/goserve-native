// Web's cases (tests/unit/browse.test.ts and the search and filter drawings, b91fcdf) on the 12 sample dishes of the menu drawings.
import { test } from "node:test";
import assert from "node:assert/strict";
import type { MenuItem } from "@goserve/domain-models";
import { liveOrder } from "@goserve/api-client";
import { categoriesOf, categoryKey, filterDishes, filterSectionsOf, menuView, sectionsOf, thalisOf, type Section } from "./browse";

// web tests/e2e/locked/menu12.ts
const NAMES = ["Veg thali", "Rajma chawal", "Chhole chawal", "Kadhi chawal", "Khichdi", "Aloo paratha", "Methi paratha", "Besan cheela", "Uttapam", "Litti chokha", "Poha", "Luchi aloo"];
const MENU12 = NAMES.map((name, i) => ({ id: `d${i}`, name, category: i === 0 ? "Thali" : i < 5 ? "Mains" : i < 9 ? "Breakfast" : "Bihar specials", isVeg: true, stockStatus: "in_stock" } as MenuItem));
const change = (id: string, over: object): MenuItem[] => MENU12.map((d) => (d.id === id ? ({ ...d, ...over } as MenuItem) : d));
const ids = (dishes: MenuItem[]) => dishes.map((d) => d.id);
const list = (rows: Section[]) => rows.map((s) => [s.title, s.dishes.length]);

test("S1 categories are the distinct names in menu order, a dish without one adds none", () => {
  assert.deepEqual(categoriesOf(MENU12), ["Thali", "Mains", "Breakfast", "Bihar specials"]);
  assert.deepEqual(categoriesOf(change("d0", { category: "" })), ["Mains", "Breakfast", "Bihar specials"]);
});

test("S1 a category keeps only its dishes", () => {
  assert.deepEqual(ids(filterDishes(MENU12, { category: "Breakfast" })), ["d5", "d6", "d7", "d8"]);
});

test("S1 veg only hides non-veg; a dish with no veg flag counts as veg", () => {
  const mixed = change("d4", { isVeg: false }).map((d) => (d.id === "d9" ? ({ ...d, isVeg: undefined } as unknown as MenuItem) : d));
  assert.deepEqual(ids(filterDishes(mixed, { vegOnly: true })), ids(MENU12).filter((id) => id !== "d4"));
});

test("S1 search ignores case and spaces at the ends", () => {
  assert.deepEqual(ids(filterDishes(MENU12, { query: "  CHAWAL " })), ["d1", "d2", "d3"]);
});

test("S1 the filters work together; no filter keeps everything", () => {
  assert.deepEqual(ids(filterDishes(MENU12, { category: "Mains", vegOnly: true, query: "kadhi" })), ["d3"]);
  assert.equal(filterDishes(MENU12, {}).length, 12);
});

test("S2 'open till' reads the closing time as 12 hour clock, or says nothing (native has it: liveOrder.openTextOf)", () => {
  const till = (closes_at: string | null | undefined) => liveOrder.openTextOf({ kind: "ok", kitchen: { id: "k1", name: "K", pin_codes: [], lat: null, lng: null, open: true, active: true, closes_at } }, new Date("2026-12-24T06:00:00Z"));
  assert.equal(till("22:00:00"), "Open till 10:00 pm");
  assert.equal(till("00:30:00"), "Open till 12:30 am");
  assert.equal(till(null), "");
  assert.equal(till(undefined), "");
});

test("972 one ticked category shows only its dishes; a case difference in the data does not split it", () => {
  assert.deepEqual(ids(filterDishes(change("d2", { category: "mains" }), { categories: ["mains"] })), ["d1", "d2", "d3", "d4"]);
});

test("972 two ticked categories show both; none ticked is the whole menu", () => {
  assert.deepEqual(ids(filterDishes(MENU12, { categories: ["breakfast", "bihar specials"] })), ["d5", "d6", "d7", "d8", "d9", "d10", "d11"]);
  assert.equal(filterDishes(MENU12, { categories: [] }).length, 12);
});

test("972 a dish with no category is in the Menu group", () => {
  const none = change("d4", { category: undefined });
  assert.deepEqual(ids(filterDishes(none, { categories: ["menu"] })), ["d4"]);
  assert.equal(categoryKey(none[4]), "menu");
  assert.deepEqual(list(sectionsOf(none))[1], ["Menu", 1]);
});

test("972 veg only, a category and the search word narrow together", () => {
  assert.deepEqual(ids(filterDishes(change("d7", { isVeg: false }), { categories: ["breakfast"], vegOnly: true })), ["d5", "d6", "d8"]);
  assert.deepEqual(ids(filterDishes(MENU12, { categories: ["breakfast", "mains"], query: "paratha" })), ["d5", "d6"]);
});

test("every category with 'thali' in it is one group; thalisOf gives each side that exists", () => {
  assert.equal(categoryKey(change("d0", { category: "Daily Thalis" })[0]), "thali");
  assert.deepEqual(thalisOf(MENU12), { veg: MENU12[0], nonveg: undefined });
  assert.equal(thalisOf(change("d1", { category: "Thali", isVeg: false })).nonveg?.id, "d1");
});

test("sections leave the thali out; a lower case category gets a capital", () => {
  assert.deepEqual(sectionsOf(change("d9", { category: "bihar specials" })).map((s) => [s.id, s.title, s.dishes.length]), [["sec-mains", "Mains", 4], ["sec-breakfast", "Breakfast", 4], ["sec-bihar-specials", "Bihar specials", 3]]);
});

test("zp-014: the filter lists Thali first and the counts add up to 12; Mains ticked is 4 of 12", () => {
  const rows = filterSectionsOf(MENU12);
  assert.deepEqual(list(rows), [["Thali", 1], ["Mains", 4], ["Breakfast", 4], ["Bihar specials", 3]]);
  assert.deepEqual(rows.map((s) => categoryKey(s.dishes[0])), ["thali", "mains", "breakfast", "bihar specials"]);
  assert.equal(filterDishes(MENU12, { categories: ["mains"] }).length, 4);
  assert.deepEqual(list(filterSectionsOf(MENU12.slice(1, 5))), [["Mains", 4]]);   // no thali, no row
});

test("the whole menu: today's thali on top, the other sections as rows, also with veg only", () => {
  for (const vegOnly of [false, true]) {
    const v = menuView(MENU12, { vegOnly }, false);
    assert.equal(v.plain, true);
    assert.equal(v.thali.veg?.id, "d0");
    assert.deepEqual(list(v.rows), [["Mains", 4], ["Breakfast", 4], ["Bihar specials", 3]]);
  }
  assert.equal(menuView(change("d0", { stockStatus: "sold_out" }), {}, false).thali.veg, undefined);   // a sold-out thali is not today's thali
});

test("zp-013d and zp-013e: a search shows every match as a row; no match shows nothing", () => {
  const found = menuView(MENU12, { query: "chawal" }, false);
  assert.deepEqual(list(found.rows), [["Mains", 3]]);
  assert.deepEqual([found.plain, found.thali], [false, {}]);
  assert.deepEqual(list(menuView(MENU12, { query: "thali" }, false).rows), [["Thali", 1]]);
  const none = menuView(MENU12, { query: "pizza" }, false);
  assert.deepEqual([none.shown, none.rows], [[], []]);
});

test("a ticked category is a row too; a closed kitchen puts its thali after the other rows", () => {
  assert.deepEqual(list(menuView(MENU12, { categories: ["thali", "mains"] }, false).rows), [["Thali", 1], ["Mains", 4]]);
  const closed = menuView(MENU12, {}, true);
  assert.deepEqual(closed.thali, {});
  assert.deepEqual(list(closed.rows), [["Mains", 4], ["Breakfast", 4], ["Bihar specials", 3], ["Thali", 1]]);
});
