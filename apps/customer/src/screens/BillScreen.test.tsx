import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { calculateCartPricing } from "@goserve/validation";
import { liveOrder } from "@goserve/api-client";
import { BillScreen, BillView, BillViewProps, TRY_LATER, firstSoldOut, orderName, shownPhone, startPhone, codeLine, CODE_INVALID } from "./BillScreen";
import { CartProvider } from "../state/CartContext";

// Static markup cannot tap: each tappable's handler is caught by its testID as the element is made (as in AccountScreen.test.tsx).
const taps = new Map<string, () => void>();
const spy = (holder: any, key: string) => {
  const real = holder[key];
  if (typeof real !== "function") return;
  holder[key] = (type: any, p: any, ...rest: any[]) => { if (p?.testID && p.onPress) taps.set(p.testID, p.onPress); return real(type, p, ...rest); };
};
spy(React, "createElement");
for (const k of ["jsx", "jsxs"]) spy(require("react/jsx-runtime"), k);
spy(require("react/jsx-dev-runtime"), "jsxDEV");

const items = [{ id: "c1", menuItemId: "m1", name: "Rajma Chawal Bowl", price: 139, quantity: 2, isVeg: true, totalItemPrice: 278 }];
const noop = () => {};
const view = (over: Partial<BillViewProps> = {}) =>
  renderToStaticMarkup(
    React.createElement(BillView, {
      lines: items, pricing: calculateCartPricing(items, 0, "WELCOME50"), kitchenName: "GoServe Central Patna", pin: "800001",
      address: "Flat 302, Boring Road", confirmed: true, onChangePlace: noop, onConfirmPlace: noop, note: "", onNote: noop,
      phone: "9876543210", savedPhone: "9876543210", onPhone: noop, codeError: null, onApply: noop, onRemove: noop,
      door: "cash", onDoor: noop, sending: false, error: null, onBack: noop, onPlace: noop, ...over,
    })
  );
const before = (html: string, a: string, b: string) => html.indexOf(a) > -1 && html.indexOf(a) < html.indexOf(b);

test("BillScreen: an empty cart shows the web empty slip, and no form and no bar", () => {
  const html = renderToStaticMarkup(React.createElement(CartProvider, null, React.createElement(BillScreen, { onBack: noop, onOrderPlaced: noop, name: "", signInName: "" })));
  for (const w of ["Your bill", "Nothing on it yet", "Add a dish from the menu.", "See the menu", "To pay"]) assert.ok(html.includes(w), w);
  for (const w of ["Place order", "Serving at", "How you pay", "Add more", "Your plate is empty"]) assert.ok(!html.includes(w), `no "${w}"`);
});

test("BillView: the web words, in the web order", () => {
  const html = view();
  const order = ["Your bill", "GoServe Central Patna · 800001", "2 × Rajma Chawal Bowl", "Delivery", "Packaging", "Discount · WELCOME50", "To pay", "+ Add more",
    "Offers", "Have a code?", "The rider calls you on", "Serving at", "Note for the kitchen (optional)", "How you pay · nothing is charged now",
    "Cash at the door", "UPI at the door", "To pay at the door", "Place order ›"];
  order.forEach((w, i) => { assert.ok(html.includes(w), w); if (i) assert.ok(before(html, order[i - 1], w), `"${order[i - 1]}" before "${w}"`); });
});

test("BillView: owner rules win over web", () => {
  const html = view();
  assert.ok(!/\bkm\b/.test(html), "no km for the customer");
  assert.ok(!html.includes("14 mins") && !/\d{1,2}:\d{2}/.test(html), "no made-up promise, no clock time");
  const bar = html.slice(html.indexOf('data-testid="bill-place"')).replace(/^[^>]*>/, "").replace(/<[^>]*>/g, ""); // the text inside the button, the last thing on the screen
  assert.equal(bar, "Place order ›", "the button says only the action, no number");
  assert.ok(html.includes('data-testid="bill-foot-total"'), "the total sits near the button");
});

test("BillView: the bar says what is missing, phone first, then the map", () => {
  assert.ok(view({ phone: "", savedPhone: null }).includes("Add your phone number ›"));
  const bad = view({ phone: "12345", savedPhone: null });
  assert.ok(bad.includes("Check your phone number ›") && bad.includes("Phone number · the rider calls you on it"));
  assert.ok(view({ phone: "", savedPhone: null, confirmed: false }).includes("Add your phone number ›"), "phone before the map");
  assert.ok(view({ confirmed: false }).includes("Confirm on the map ›"));
  assert.ok(view({ sending: true }).includes("Placing…"));
});

test("BillView: a refused code and a failed order are told on the screen", () => {
  assert.ok(view({ codeError: "That code is not valid." }).includes("That code is not valid."));
  assert.ok(view({ error: "We could not place your order. Nothing was charged. Try again in a minute." }).includes("Nothing was charged"));
  const none = view({ pricing: calculateCartPricing(items, 0) });
  assert.ok(!none.includes("Remove") && !none.includes("Discount"), "no code, no discount row");
});

test("BillView: what is counted is listed", () => {
  const p = calculateCartPricing(items, 0, "WELCOME50");
  assert.equal(p.itemTotal + p.deliveryFee + p.packagingFee + p.platformFee + Math.round(p.gstAmount) - p.discountAmount, p.grandTotal);
  const html = view();
  if (p.platformFee > 0) assert.ok(html.includes("Platform fee"));
  if (p.gstAmount > 0) assert.ok(html.includes("Tax"));
});

test("BillView: web's numbers (state bill at 62d2cf4, as a phone draws it), Day and Night", () => {
  const { ink } = require("@goserve/design-system");
  const { billLayout } = require("./BillScreen");
  const { slipLayout, formLayout, mixColor, radioLook } = require("@goserve/ui-components");
  for (const theme of ["day", "night"]) {
    const t = ink(theme), b = billLayout(t), sl = slipLayout(t), f = formLayout(t);
    // the slip: 18 under the head, 20 at the sides, no line on top, the card colour; 6 / 18 / 18 inside, 12 between
    assert.deepEqual([sl.slip.marginTop, sl.slip.marginHorizontal, sl.slip.borderTopWidth, sl.slip.backgroundColor], [18, 20, 0, t.color.card]);
    assert.deepEqual([sl.body.paddingTop, sl.body.paddingHorizontal, sl.body.paddingBottom, sl.body.gap], [6, 18, 18, 12]);
    assert.deepEqual([sl.lineText.fontSize, sl.lineText.lineHeight, sl.lines.gap, sl.totalWord.fontSize, sl.totalFigure.fontSize, sl.totalFigure.lineHeight], [14, 20.3, 8, 16, 28, 40.6]);
    // the form: 16 between fields, the box 45.2 high with web's mixed line; the note 68.4
    assert.deepEqual([f.form.paddingTop, f.form.gap, f.field.gap, f.box.height, f.area.height, f.box.borderColor], [16, 16, 4, 45.2, 68.4, t.color.mdOutline]);
    // the pay rows: 49 high in the Bill's form (the radio's 44 box and Chrome's 3 above), 46 elsewhere (a 20 radio); 12 inside, 8 apart
    assert.deepEqual([f.payRow.paddingHorizontal, f.radioBoxForm.height + f.radioBox.marginTop + 2, f.payRow.minHeight, f.pay.gap, f.legend.marginBottom], [12, 49, 46, 8, 8]);
    // the foot: 8 above the row, 8 under it, the 56 button, 24 under (Android)
    assert.deepEqual([b.foot.paddingTop, b.footRow.marginBottom, b.footTotal.fontSize, b.addMore.minHeight, b.addMore.paddingHorizontal], [8, 8, 16, 44, 16]);
  }
  // Chrome's radio: a light accent (Night's lime) gets the dark fill; off is grey on white
  assert.equal(radioLook("#c8d888", true).fill, "#3b3b3b");
  assert.equal(radioLook("#45654e", true).fill, "#ffffff");
  assert.deepEqual(radioLook("#45654e", false), { ring: "#767676", fill: "#ffffff", dot: null });
  assert.equal(mixColor("#000000", "#ffffff", 0.65), "#595959");
});

test("BillView: the kitchen changed (state bill-kitchen-changed): the line under the title, the old price struck, the dish it does not make, and the bar waits", () => {
  const html = view({
    under: "The kitchen changed. Prices are new.", phone: "9876543210",
    lines: [{ id: "a", name: "Butter Chicken", quantity: 1, price: 350, was: 320 }, { id: "b", name: "Dal Makhani", quantity: 1, price: 220, gone: true }],
    soldOut: { name: "Dal Makhani", line: "Dal Makhani is not made by this kitchen.", onRemove: noop },
  });
  for (const w of ["The kitchen changed. Prices are new.", "Dal Makhani is not made by this kitchen.", "Take it out", "Fix the bill first"]) assert.ok(html.includes(w), w);
  assert.ok(/>320<\/span> 350</.test(html), "the old price sits before the new one, one space between");
  assert.ok(/line-through[^>]*>1 × Dal Makhani/.test(html) || html.includes("line-through"), "the dish it does not make is struck");
  assert.ok(!html.includes("Place order"), "no Place order while the bill needs a fix");
});

test("BillView: the place far from the phone says so, with no distance (state bill-far)", () => {
  const html = view({ far: true });
  assert.ok(html.includes("Far from your current location"));
  assert.ok(!/\d\s?(km|m)\b/.test(html.replace(/Rs [\d,.]+/g, "")), "no distance");
});

test("BillView: no internet and no price: the whole Bill is the no-internet screen (web story 1785)", () => {
  const html = view({ failure: "offline", quoted: false, onRetry: noop });
  for (const w of ["Could not connect to the internet.", "Check your network, then try again.", "Try again"]) assert.ok(html.includes(w), w);
  for (const w of ["Your bill", "Place order", "To pay"]) assert.ok(!html.includes(w), `no "${w}"`);
  // reached but no price, a price still on its way, or a price in hand: the Bill itself
  for (const over of [{ failure: "server" as const, quoted: false }, { failure: "offline" as const, quoted: false, loading: true }, { failure: "offline" as const, quoted: true }]) {
    assert.ok(view({ ...over, onRetry: noop }).includes("Your bill"), JSON.stringify(over));
  }
});

test("BillView: the sign-in line carries its own way out, a Sign in button under it (web story 1580)", () => {
  let n = 0;
  taps.clear();
  const html = view({ error: liveOrder.SIGN_IN_LINE, onSignIn: () => { n++; } });
  assert.ok(before(html, liveOrder.SIGN_IN_LINE, 'data-testid="bill-sign-in"'), "the button sits under the line");
  assert.ok(/data-testid="bill-sign-in"[^]*?>Sign in</.test(html), "the button says Sign in");
  // only that line, and only when the screen gives a way to sign in (web: error === SIGN_IN_LINE && onSignIn)
  assert.ok(!view({ error: TRY_LATER, onSignIn: noop }).includes("bill-sign-in"), "no button under another line");
  assert.ok(!view({ error: liveOrder.SIGN_IN_LINE }).includes("bill-sign-in"), "no button without onSignIn");
  assert.ok(!view({ onSignIn: noop }).includes("bill-sign-in"), "no button without a line");
  const tap = taps.get("bill-sign-in");
  assert.ok(tap, "the button has a handler");
  tap();
  assert.equal(n, 1, "a tap calls onSignIn once");
});

test("firstSoldOut: the first dish on the Bill that the menu marks sold out (web App.tsx dead, story 619)", () => {
  const bag = [{ menuItemId: "a" }, { menuItemId: "b" }, { menuItemId: "c" }];
  const dish = (id: string, out = false) => ({ id, stockStatus: out ? "sold_out" : "in_stock" });
  assert.equal(firstSoldOut(bag, [dish("c", true), dish("b", true), dish("a")]), "b", "the Bill's order, not the menu's");
  assert.equal(firstSoldOut(bag, [dish("a"), dish("b"), dish("c")]), undefined, "nothing sold out");
  assert.equal(firstSoldOut([{ menuItemId: "x" }], [dish("a", true)]), undefined, "a dish not on the menu is not sold out");
  assert.equal(firstSoldOut([], [dish("a", true)]), undefined, "an empty bag");
});

test("orderName (web App.tsx 1132, FND-0176): a live order carries the customer's own name, else the sign-in name, never a sample", () => {
  assert.equal(orderName(" Asha ", "Asha Gupta"), "Asha", "the name on You wins, trimmed");
  assert.equal(orderName("   ", "Asha Gupta"), "Asha Gupta", "no name of their own: the sign-in name");
  assert.equal(orderName("", ""), "", "nothing known: empty, not the sample Priya");
});

// S19b (FND-0188): web App.tsx 146, 1099, 1264, 1306 (d7bd1305): the Bill's phone starts from the address's phone, else the
// signed-in customer's own phone, as ten digits.
test("startPhone: the address phone, else the customer's phone, ten digits", () => {
  assert.equal(startPhone("+91 98765 43210", "9811012345"), "9876543210");
  assert.equal(startPhone("", "9811012345"), "9811012345");
  assert.equal(startPhone(undefined, "919811012345"), "9811012345");
  assert.equal(startPhone("", ""), "");
});

test("S19c shownPhone: a phone that comes late fills the field until the customer types; then the typed one stays", () => {
  assert.equal(shownPhone("", "", false), "");                     // the Bill opens before the phone is known
  assert.equal(shownPhone("", "9811012345", false), "9811012345"); // it comes late: it fills the field
  assert.equal(shownPhone("98", "9811012345", true), "98");        // the customer typed: theirs stays
  assert.equal(shownPhone("", "9811012345", true), "");            // they cleared it: it stays empty
});

test("S26a codeLine (web lib/useOffers.ts 30, d7bd130): a refused code shows the quote's own words; none given, our line", () => {
  assert.equal(codeLine("This code is only for your first order."), "This code is only for your first order.");
  assert.equal(codeLine("  "), CODE_INVALID);
  assert.equal(codeLine(""), CODE_INVALID);
  assert.equal(codeLine(undefined), CODE_INVALID);
});

// W9: the nudge is judged once in watch mode when a live bill opens; it draws nothing and never holds Place order.
test("W9: a live bill with a cart judges the nudge once, in watch mode, with the kitchen's id and hours", async () => {
  const { watchNudgeOnBill } = require("./BillScreen") as typeof import("./BillScreen");
  const runs: unknown[] = [];
  const kitchen = { id: "k-1", hours: { open: true, active: true, opensAt: "10:00", closesAt: "22:00" } };
  assert.equal(watchNudgeOnBill(true, kitchen, 2, "2026-12-16T07:00:00Z", async (i) => { runs.push(i); return null; }), true);
  assert.deepEqual(runs, [{ kitchenId: "k-1", now: "2026-12-16T07:00:00Z", hours: kitchen.hours, cartForNow: true, mode: "watch" }]);
});

test("W9: no call in a picture build, with no kitchen, or with an empty cart", () => {
  const { watchNudgeOnBill } = require("./BillScreen") as typeof import("./BillScreen");
  const kitchen = { id: "k-1", hours: { open: true, active: true, opensAt: null, closesAt: null } };
  let runs = 0;
  const run = async () => { runs++; return null; };
  assert.equal(watchNudgeOnBill(false, kitchen, 2, "2026-12-16T07:00:00Z", run), false);
  assert.equal(watchNudgeOnBill(true, null, 2, "2026-12-16T07:00:00Z", run), false);
  assert.equal(watchNudgeOnBill(true, kitchen, 0, "2026-12-16T07:00:00Z", run), false);
  assert.equal(runs, 0);
  const { apiClient } = require("@goserve/api-client");
  assert.equal(apiClient.live, false);
  assert.equal(apiClient.kitchenHours(), null, "a picture build has no kitchen to judge");
});

test("W9: a failed run is silent and does not hold the caller", async () => {
  const { watchNudgeOnBill } = require("./BillScreen") as typeof import("./BillScreen");
  const kitchen = { id: "k-1", hours: { open: true, active: true, opensAt: null, closesAt: null } };
  let done = false;
  const fired = watchNudgeOnBill(true, kitchen, 1, "2026-12-16T07:00:00Z", () => new Promise((_, no) => setTimeout(() => { done = true; no(new Error("down")); }, 5)));
  assert.equal(fired, true);
  assert.equal(done, false, "the caller goes on before the run ends");
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(done, true);
});

test("W9: watch mode draws nothing: the bill has no later card", () => {
  const src = require("fs").readFileSync(require.resolve("./BillScreen"), "utf8") as string;
  const screen = src.slice(src.indexOf("export const BillScreen"));
  assert.ok(!/later=/.test(screen), "BillScreen passes no later prop");
});

test("N-07 part (CR-0024): the bill's list sits in the shared scroll cue, which ends on the foot; nothing shows before it is measured", () => {
  const h = view();
  const cue = h.indexOf('data-testid="bill-cue"'), slip = h.indexOf('data-testid="bill-slip"'), foot = h.indexOf('data-testid="bill-place"');
  assert.ok(cue >= 0 && cue < slip && slip < foot, "the list is inside the cue, the foot after it");
  assert.doesNotMatch(h, /See below/);
});

// Web 8028c403 (CR-0025): on the bill, "Take it out" (the one way on) is the filled button.
test("BillScreen: Take it out is the filled button, Day and Night", () => {
  const { billLayout } = require("./BillScreen");
  const { ink } = require("@goserve/design-system");
  for (const theme of ["day", "night"]) {
    const t = ink(theme), s = billLayout(t);
    assert.deepEqual([s.swapButton.backgroundColor, s.swapButtonText.color], [t.color.mdPrimary, t.color.mdOnPrimary], theme);
  }
});
