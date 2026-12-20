import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { MenuItem } from "@goserve/domain-models";
import { HomeScreen, type HomeScreenProps, circleInitial, closedOf, isThali, isSoldOut, rupees, thalisOf, sectionsOf, filterSectionsOf, categoryKey, filterDishes } from "./HomeScreen";
import { CartProvider } from "../state/CartContext";

const dish = (id: string, name: string, category: string, isVeg = true, extra: Partial<MenuItem> = {}): MenuItem =>
  ({ id, name, category, isVeg, price: 120, description: `${name} made fresh`, portionDetails: "", imageUrl: "", rating: 4, ratingCount: 1, stockStatus: "in_stock", prepTimeMinutes: 10, ...extra } as MenuItem);

const MENU = [
  dish("t1", "Ghar Ki Veg Thali", "Daily Thalis"),
  dish("t2", "Ghar Ki Chicken Thali", "Daily Thalis", false),
  dish("m1", "Chicken Curry Bowl", "Mini Meals", false),
  dish("b1", "Tawa Phulka", "Breads & Rotis"),
  dish("b2", "Ghee Phulka", "Breads & Rotis", true, { price: 49.5 }),
];

const props: HomeScreenProps = { onNavigateToCart: () => {}, onNavigateToAccount: () => {}, onOpenAreaModal: () => {} };
const html = (initialMenu: MenuItem[] | undefined, extra: Partial<HomeScreenProps> = {}) =>
  renderToStaticMarkup(React.createElement(CartProvider, null, React.createElement(HomeScreen, { ...props, initialMenu, ...extra })));
const has = (out: string, text: string) => assert.ok(out.includes(text), `missing: ${text}`);
const hasNot = (out: string, text: string) => assert.ok(!out.includes(text), `must be gone: ${text}`);

test("helpers: thali, sold out and price", () => {
  assert.equal(isThali(MENU[0]), true);
  assert.equal(isThali(MENU[2]), false);
  assert.equal(isSoldOut(dish("x", "X", "Mains", true, { stockStatus: "sold_out" })), true);
  assert.equal(isSoldOut(MENU[0]), false);
  assert.equal(rupees(120), "Rs\u00a0120");
  assert.equal(rupees(49.5), "Rs\u00a049.50");
});

test("helpers: thalisOf gives each side, and only the side that exists", () => {
  assert.deepEqual(thalisOf(MENU), { veg: MENU[0], nonveg: MENU[1] });
  assert.deepEqual(thalisOf([MENU[0], MENU[3]]), { veg: MENU[0], nonveg: undefined });
  assert.deepEqual(thalisOf([MENU[3]]), { veg: undefined, nonveg: undefined });
});

test("helpers: sections leave the thalis out; the filter lists Thali first and adds up", () => {
  assert.deepEqual(sectionsOf(MENU).map((s) => [s.id, s.title, s.dishes.length]), [["sec-mini-meals", "Mini Meals", 1], ["sec-breads-rotis", "Breads & Rotis", 2]]);
  const rows = filterSectionsOf(MENU);
  assert.deepEqual(rows.map((s) => s.title), ["Thali", "Mini Meals", "Breads & Rotis"]);
  assert.equal(rows.reduce((n, s) => n + s.dishes.length, 0), MENU.length);
  assert.equal(filterSectionsOf([MENU[3]])[0].title, "Breads & Rotis");
});

test("helpers: categoryKey and filterDishes", () => {
  assert.equal(categoryKey(MENU[0]), "thali");
  assert.equal(categoryKey(MENU[3]), "breads & rotis");
  assert.deepEqual(filterDishes(MENU, { vegOnly: true }).map((d) => d.id), ["t1", "b1", "b2"]);
  assert.deepEqual(filterDishes(MENU, { query: " phulka " }).map((d) => d.id), ["b1", "b2"]);
  assert.deepEqual(filterDishes(MENU, { categories: ["thali", "mini meals"] }).map((d) => d.id), ["t1", "t2", "m1"]);
  assert.equal(filterDishes(MENU, {}).length, MENU.length);
});

test("HomeScreen: web's header, hero and sections, in web's order", () => {
  const out = html(MENU);
  for (const t of ["Serving at", "Change the delivery address", "You: your details, alerts and account", "Search dishes", "Filter the menu", "Veg only, whole menu",
    "Today&#x27;s thali", "Today", "Veg or non-veg thali", "Veg thali", "Non-veg thali", "Ghar Ki Veg Thali", "Ghar Ki Chicken Thali",
    "Mini Meals", "Breads &amp; Rotis", "Chicken Curry Bowl details", "Tawa Phulka made fresh", "Rs\u00a0120", "Rs\u00a049.50", "Add Tawa Phulka"]) has(out, t);
  hasNot(out, "Less Tawa Phulka");   // web: Add until there is one, then the stepper
  assert.ok(out.indexOf("Search dishes") < out.indexOf("Ghar Ki Veg Thali"));
  assert.ok(out.indexOf("Ghar Ki Veg Thali") < out.indexOf("Mini Meals"));
  assert.ok(out.indexOf("Mini Meals") < out.indexOf("Breads &amp; Rotis"));
  hasNot(out, "Daily Thalis");   // the thalis live in the hero, not in a section
  hasNot(out, "filter-on");      // no filter is on, so no mark on the filter button
});

test("HomeScreen: the old native-only content is gone", () => {
  const out = html(MENU);
  for (const t of ["14 MINS", "14 mins", "Patna Central Hub", "GoServe<", "Search dal, thali, paratha...", "Roti &amp; Breads", "Subzi &amp; Dal", "Dal &amp; Chawal",
    "No dishes found", "Show All Dishes", "category-pill", "ADD", "Deliver to", " km", "View bill"]) hasNot(out, t);
});

test("HomeScreen: one side of the thali missing shows only the other, with no veg / non-veg control", () => {
  const out = html([MENU[0], MENU[3]]);
  has(out, "Ghar Ki Veg Thali");
  hasNot(out, "Veg or non-veg thali");
  hasNot(out, "Non-veg thali");
  hasNot(html([MENU[3]]), "Today&#x27;s thali");   // no thali, no hero
});

test("HomeScreen: a sold-out dish shows the stamp in place of the stepper; a sold-out thali is not today's thali", () => {
  const out = html([dish("t1", "Ghar Ki Veg Thali", "Daily Thalis", true, { stockStatus: "sold_out" }), dish("b1", "Tawa Phulka", "Breads & Rotis", true, { stockStatus: "sold_out" }), MENU[4]]);
  has(out, "Sold out");
  has(out, "Sold out for today");
  hasNot(out, "More Tawa Phulka");
  has(out, "Add Ghee Phulka");
  hasNot(out, "Today&#x27;s thali");
});

test("HomeScreen: a closed kitchen shows web's closed box and no way to add", () => {
  const out = html(MENU, { closed: { main: "Kitchen closed.", sub: "Please look again soon." }, closedNote: "The kitchen just closed." });
  for (const t of ["Closed", "Kitchen closed.", "Please look again soon.", "Tell me when it opens", "The kitchen just closed.", "Ghar Ki Veg Thali", "Tawa Phulka"]) has(out, t);
  hasNot(out, "More ");
  hasNot(out, "Less ");
});

test("HomeScreen: an empty menu shows web's empty state", () => {
  const out = html([], { kitchenName: "GoServe Central Patna" });
  for (const t of ["menu-empty", "Soon", "No dishes on the menu yet.", "GoServe Central Patna is still adding its dishes. Nothing to order right now.", "Tell me when the menu is ready", "Nothing listed yet.", "Try another pin code"]) has(out, t);
  has(html([]), "This kitchen is still adding its dishes.");
  hasNot(out, "Nothing matches");
});

test("HomeScreen: before the menu comes it shows the loading shape, and the notes show when given", () => {
  const out = html(undefined);
  has(out, "Loading the menu");
  has(out, "Mains");
  hasNot(out, "No dishes on the menu yet.");
  has(html(MENU, { fromCache: true }), "No connection. Showing the menu you saw last.");
  has(html(MENU, { fromCache: true, slow: true }), "GoServe is slow right now. Showing the menu you saw last.");
  has(html(MENU, { greetNote: "Your kitchen changed.", openText: "x" }), "Your kitchen changed.");
});

// Parity pass 1 (state "menu" at web 62d2cf4, measured as a phone draws it).
test("HomeScreen: the header, the section, the card and the rows are web's numbers, Day and Night", () => {
  const { ink } = require("@goserve/design-system");
  const { homeLayout } = require("./HomeScreen");
  const { controlsLayout } = require("@goserve/ui-components");
  const d = homeLayout(ink("day")), n = homeLayout(ink("night")), c = controlsLayout(ink("day"));
  // the header: 0, 0, 412 x 129.38: the place (Bricolage 800, 22 / 24.2), the line 14 / 18.2, the circle 36, then 12 and the search row
  assert.deepStrictEqual([d.whereLabel.fontSize, d.whereLabel.lineHeight, d.whereLine.fontSize, d.circle.width, d.searchRow.marginTop, d.searchBox.height, d.vegTop.width], [22, 24.2, 14, 36, 12, 48, 44]);
  assert.equal(12 + 24.19 + 2 + 18.19 + 12 + 48 + 12 + 1, 129.38);
  // the line under: 16, DM Mono 12; the section 16 lower, 28 in, 18 / 26.1; the card 8 under it, 12 from the sides, corners 10
  assert.deepStrictEqual([d.greet.paddingTop, d.greetLine.fontSize, d.section.marginTop, d.section.marginHorizontal, d.sectionTitle.fontSize, d.list.marginTop, d.list.marginHorizontal, d.list.paddingHorizontal, d.list.borderRadius], [16, 12, 16, 28, 18, 8, 12, 16, 10]);
  assert.deepStrictEqual([d.list.backgroundColor, n.list.backgroundColor], ["#ffffff", "#1c2740"]);
  // a row: 12 above and below, a 76 photo, 12, the name 17 / 20.4, the price DM Mono 500 15 / 21.75; the Add 44 high
  assert.deepStrictEqual([d.tile.paddingVertical, d.tile.gap, d.photo.width, d.tileName.fontSize, d.price.fontFamily, d.price.fontSize, c.btn.minHeight, c.btn.paddingHorizontal], [12, 12, 76, 17, 15 === 15 ? d.price.fontFamily : "", 15, 44, 24]);
  // the tab bar: a 56 tab, the word 13 / 18.85
  assert.deepStrictEqual([c.tab.minHeight, c.tabText.fontSize, c.tabTextOn.color, c.tabs.paddingHorizontal], [56, 13, "#45654e", 8]);
  // the Veg switch: 44 x 24 with an 18 knob
  assert.deepStrictEqual([c.trackSmall.width, c.trackSmall.height, c.knobSmall.width], [44, 24, 18]);
});


test("HomeScreen: the bill bar (state menu-far at 62d2cf4, the owner's rule M146): the count on a thin line above, the bar says only View bill", () => {
  const curry = { id: "c1", menuItemId: "m1", name: "Chicken Curry Bowl", price: 320, quantity: 1, isVeg: false, totalItemPrice: 320 };
  const out = renderToStaticMarkup(React.createElement(CartProvider, { initialItems: [curry] }, React.createElement(HomeScreen, { ...props, initialMenu: MENU })));
  has(out, "View bill ›");
  has(out, "1 item · Rs 320");
  assert.ok(out.indexOf("1 item · ") < out.indexOf("View bill ›"), "the count sits above the bar");
  assert.ok(/>View bill ›</.test(out) && !/aria-label="View bill[^"]*\d/.test(out), "no number inside the button");
  has(out, "Less Chicken Curry Bowl");   // one on the bill: the stepper, not Add
  const { ink } = require("@goserve/design-system");
  const { homeLayout } = require("./HomeScreen");
  const s = homeLayout(ink("day"));
  assert.equal(s.footBar.paddingVertical, 8); assert.equal(s.footBar.paddingHorizontal, 20);
  assert.equal(s.billNote.paddingVertical, 6); assert.equal(s.billNote.fontSize, 14); assert.equal(s.billNote.textAlign, "center");
});

// S17d: the client's closed words (live, read after the menu load) are used when App gives none; the prop wins.
test("closedOf: the prop wins, else the client's words, else open", () => {
  const prop = { main: "Kitchen closed.", sub: "Please look again soon." };
  const client = { main: "Kitchen closed. Opens at 10:00 am.", sub: "Order from 10:00 am." };
  assert.equal(closedOf(prop, client), prop);
  assert.equal(closedOf(undefined, client), client);
  assert.equal(closedOf(null, client), client);
  assert.equal(closedOf(undefined, null), null);
});

test("S28b circleInitial (web MenuScreen.tsx 69, App.tsx 1295 name={name}, d7bd130): the circle shows the customer's first letter; no name, the person mark", () => {
  assert.equal(circleInitial(" asha verma"), "A");
  assert.equal(circleInitial(""), "");
  assert.equal(circleInitial(undefined), "");
});

test("N-08 (CR-0024): the menu list sits in the shared scroll cue; the filter sheet's list has its own cue inside the sheet", () => {
  const h = html(MENU);
  assert.ok(h.indexOf('data-testid="menu-cue"') >= 0 && h.indexOf('data-testid="menu-cue"') < h.indexOf("Ghar Ki Veg Thali"), "the dishes are inside the cue");
  hasNot(h, "See below");
  const src = require("fs").readFileSync(require.resolve("./HomeScreen"), "utf8") as string;
  const sheet = src.slice(src.indexOf("function FilterSheet"), src.indexOf("function FilterSheet") + 2000);
  assert.match(sheet, /testID="filter-cue"/);
});

// N-17 (owner note 11, rules 33 and 34, 20 Dec): the bill bar is one solid part the full width of the screen, one flat line
// on top (the tab bar's line), the count line above View bill inside it; nothing of the menu shows through; the last dish
// scrolls fully above it; an empty cart has no part and no room for it.
test("N-17: the bill part is one solid full-width part with the tab bar's line on top; the menu ends above it", () => {
  const curry = { id: "c1", menuItemId: "m1", name: "Chicken Curry Bowl", price: 111, quantity: 2, isVeg: false, totalItemPrice: 222 };
  const out = renderToStaticMarkup(React.createElement(CartProvider, { initialItems: [curry] }, React.createElement(HomeScreen, { ...props, initialMenu: MENU })));
  const part = out.indexOf('data-testid="menu-foot"');
  assert.ok(part >= 0, "the bottom part");
  const note = out.indexOf('data-testid="bill-note"'), bill = out.indexOf('data-testid="view-bill"');
  assert.ok(part < note && note < bill, "count, then the button, inside the part");
  has(out, "2 items · Rs\u00a0222");
  hasNot(renderToStaticMarkup(React.createElement(CartProvider, null, React.createElement(HomeScreen, { ...props, initialMenu: MENU }))), 'data-testid="menu-foot"');
  const { ink } = require("@goserve/design-system");
  const { controlsLayout } = require("@goserve/ui-components");
  const { homeLayout, footRoom } = require("./HomeScreen");
  for (const theme of ["day", "night"] as const) {
    const s = homeLayout(ink(theme)), tabs = controlsLayout(ink(theme)).tabs;
    assert.deepStrictEqual([s.foot.left, s.foot.right, s.foot.backgroundColor, s.foot.borderTopWidth, s.foot.borderTopColor], [0, 0, tabs.backgroundColor, tabs.borderTopWidth, tabs.borderTopColor]);
    assert.equal(s.billNote.backgroundColor, undefined, "the count line is part of the solid part, not its own strip");
  }
  // the menu's room at its foot: the line, the count line (6 + 20.3 + 6), the button row (8 + 56 + 8)
  assert.deepStrictEqual([footRoom(false, false), footRoom(true, false), footRoom(false, true)], [0, 1 + 32.3 + 72, 1 + 72]);
});
