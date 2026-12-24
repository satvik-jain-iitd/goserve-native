// The back chain: web app/src/lib/back.ts at b91fcdf. S1 to S16 are web's cases (tests/e2e/back-button.spec.ts, back-chain.spec.ts).
// A web reload is a new start of the app here.
import test from "node:test";
import assert from "node:assert/strict";
import { back, screenStep, type BackScreen, type BackSheet } from "./back";

/** The trail after the app showed these screens, in this order. */
const walk = (...screens: BackScreen[]): BackScreen[] => screens.reduce<BackScreen[]>(screenStep, []);
const menu = { show: "home", trail: [] };

test("on the menu with nothing open, Back leaves the app", () => {
  assert.equal(back([], walk("home")), "leave");
});

test("S1 S2: Back closes the dish sheet or the filter sheet and keeps the menu", () => {
  assert.deepEqual(back(["dish"], []), { close: "dish" });
  assert.deepEqual(back(["filter"], []), { close: "filter" });
});

test("S3 S4 S6 S7: Back on You, Deliver to, the bill, the tracker or History shows the menu", () => {
  for (const screen of ["account", "deliver", "cart", "tracking", "history"] as const) assert.deepEqual(back([], walk("home", screen)), menu, screen);
});

test("S5: a sheet closed by its own button leaves no step, so one Back from the menu leaves", () => {
  assert.deepEqual(back(["filter"], []), { close: "filter" });
  assert.equal(back([], []), "leave");
});

test("S8: a slip opened from History goes back to History, then the menu", () => {
  assert.deepEqual(back([], walk("history", "tracking")), { show: "history", trail: ["history"] });
  assert.deepEqual(back([], ["history"]), menu);
  // Back lands on the screen right under, not the first one.
  assert.deepEqual(back([], walk("account", "history", "tracking")), { show: "history", trail: ["account", "history"] });
});

test("S9 S12: Back on the pin map closes the map, then Deliver to goes to the menu, then Back leaves", () => {
  const trail = walk("deliver");
  assert.deepEqual(back(["pin-map"], trail), { close: "pin-map" });
  assert.deepEqual(back([], trail), menu);
  assert.equal(back([], []), "leave");
});

test("S10: Back closes the cancel sheet and keeps the order", () => {
  assert.deepEqual(back(["cancel-order"], walk("tracking")), { close: "cancel-order" });
});

test("S11: after Place order, Back on the tracker shows the menu, never the bill", () => {
  assert.deepEqual(walk("cart", "tracking"), ["tracking"]);
  assert.deepEqual(back([], walk("cart", "tracking")), menu);
  // Only the tracker takes the bill's place: Deliver to opened from the bill goes back to the bill.
  assert.deepEqual(back([], walk("cart", "deliver")), { show: "cart", trail: ["cart"] });
});

test("order again from History: the tracker takes the bill's place, History stays under it", () => {
  assert.deepEqual(walk("history", "cart", "tracking"), ["history", "tracking"]);
});

test("S13: location off, View all, Deliver to: Back shows the menu, the next Back leaves", () => {
  assert.deepEqual(back(["location-off"], []), { close: "location-off" });
  assert.deepEqual(back([], walk("deliver")), menu);
  assert.equal(back([], []), "leave");
});

test("S14: the app starts on the bill: one Back shows the menu", () => {
  assert.deepEqual(back([], walk("cart")), menu);
});

test("S15 S16: a new start keeps no old screen and no sheet", () => {
  assert.deepEqual(walk("account", "home", "cart"), ["cart"]);
  assert.equal(back([], walk("home")), "leave");
});

test("every sheet closes on Back", () => {
  const sheets: BackSheet[] = ["pin-map", "map-search", "address-menu", "filter", "dish", "about-food", "location-off", "feedback", "cancel-order", "sign-in", "sign-out", "delete-account"];
  for (const sheet of sheets) assert.deepEqual(back([sheet], []), { close: sheet }, sheet);
});

test("the sheet that opened last closes first, and a sheet closes before its screen", () => {
  assert.deepEqual(back(["pin-map", "map-search"], walk("deliver")), { close: "map-search" });
  assert.deepEqual(back(["map-search", "pin-map"], walk("deliver")), { close: "pin-map" });
  assert.deepEqual(back(["sign-out"], walk("account")), { close: "sign-out" });
});

test("the box Where should we deliver? has no step: it must be answered, Back leaves the app", () => {
  assert.equal(back(["where-to-deliver"], []), "leave");
});

test("a move to the menu drops every step", () => {
  assert.deepEqual(walk("history", "tracking", "home"), []);
});

test("the screen on show, noted again, adds no step", () => {
  assert.deepEqual(walk("cart", "cart"), ["cart"]);
});

test("a screen closed by its own button leaves no old step behind", () => {
  assert.deepEqual(walk("account", "deliver", "account"), ["account"]);
  assert.deepEqual(back([], walk("account", "deliver", "account")), menu);
});
