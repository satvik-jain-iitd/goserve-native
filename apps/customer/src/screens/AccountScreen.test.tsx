import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AccountScreen, buildLabel, type AccountScreenProps } from "./AccountScreen";

// Static markup cannot tap. Every tappable has a testID, so we catch its handler as the element is made.
const taps = new Map<string, (...a: any[]) => any>();
const spy = (holder: any, key: string) => {
  const real = holder[key];
  if (typeof real !== "function") return;
  holder[key] = (type: any, p: any, ...rest: any[]) => {
    const h = p?.onPress ?? p?.onValueChange;
    if (p?.testID && h) taps.set(p.testID, h);
    return real(type, p, ...rest);
  };
};
spy(React, "createElement");
for (const k of ["jsx", "jsxs"]) spy(require("react/jsx-runtime"), k);
spy(require("react/jsx-dev-runtime"), "jsxDEV");

const calls: string[] = [];
const say = (w: string) => () => { calls.push(w); };
const props: AccountScreenProps = {
  name: "Priya", phone: "9876543210", address: "12, Boring Road, Patna", photo: null, email: "priya@example.com",
  onName: (v) => { calls.push(`name:${v}`); }, onPhone: (v) => { calls.push(`phone:${v}`); },
  alerts: "on", onAlerts: say("alerts"), live: null,
  onForget: say("forget"), onDeleteAccount: async () => { calls.push("delete"); return null; },
  onMenu: say("menu"), onAddresses: say("addresses"), onOrders: say("orders"),
  onContinueWithGoogle: say("google"), onSignOut: say("signout"), onFeedback: say("feedback"), onPrivacy: say("privacy"), onTerms: say("terms"),
};
const html = (extra: Partial<AccountScreenProps> = {}) => { taps.clear(); return renderToStaticMarkup(React.createElement(AccountScreen, { ...props, ...extra })); };
const tap = (id: string, ...a: any[]) => { const h = taps.get(id); assert.ok(h, `no handler for ${id}`); calls.length = 0; return h(...a); };

test("AccountScreen: every web section and string, in web's order", () => {
  const out = html();
  const inOrder = ["You", "Priya", "9876543210 · priya@example.com", "Edit", "Serving at", "12, Boring Road, Patna", "Change", "Continue with Google",
    "Saved addresses", "Your orders", "Order alerts", "On for this phone", "Look", "Day", "Night",
    "Help us improve", "Tell us what to fix or add. We read every note.", "Sign out of this phone", "Delete my account", "Privacy", "Terms", "Build dev"];
  let at = -1;
  for (const s of inOrder) { const i = out.indexOf(s, at + 1); assert.ok(i > at, `"${s}" is missing or out of order`); at = i; }
});

test("AccountScreen: the native-only content is gone", () => {
  const out = html();
  for (const s of ["Strict Pure Veg Mode", "FSSAI", "Pure Desi Ghee", "Freshly Ground Spices", "100% PURE VEGETARIAN", "Why GoServe Delivers in 14 Mins", "Theme: System",
    "+91 98765 43210", "Satvik Jain", "satvik@goserve.in", "Laxmi Nagar", "Account &amp; Profile", "DELIVERY ADDRESS", "QUICK ACTIONS", "PREFERENCES", "Past Orders",
    "Live Order Tracking Alerts", "GoServe Mobile v1.0.0", "Ghar jaisa swad", "DEFAULT", "Pincode", " km"]) assert.ok(!out.includes(s), `"${s}" must not be there`);
});

test("AccountScreen: empty details use web's fallback words", () => {
  const out = html({ name: " ", phone: "", email: null, address: "" });
  assert.ok(out.includes("No details saved yet"));
  assert.ok(out.includes("Not set yet"));
  assert.ok(out.includes("·"), "the photo circle shows a dot when there is no name");
});

test("AccountScreen: the alerts line follows the state", () => {
  assert.ok(html({ alerts: "off" }).includes("Off for this phone"));
  assert.ok(html({ alerts: "none" }).includes("Blocked for GoServe. Allow notifications for GoServe in settings, then come back."));
  const ask = html({ alerts: "ask" });
  assert.ok(!ask.includes("for this phone") && !ask.includes("Blocked"));
  assert.ok(html({ alertsError: "Alerts could not be turned on." }).includes("Alerts could not be turned on."));
});

test("AccountScreen: a live order shows its row and opens it", () => {
  assert.ok(!html().includes("No. "));
  const out = html({ live: { label: "Cooking", no: "GS-41", onOpen: say("live") } });
  assert.ok(out.includes("Cooking") && out.includes("No. GS-41"));
  tap("live"); assert.deepEqual(calls, ["live"]);
});

test("AccountScreen: signed in shows the name, not the Google button", () => {
  const out = html({ signedInName: "Priya S" });
  assert.ok(out.includes("Signed in as Priya S"));
  assert.ok(!out.includes("Continue with Google"));
});

test("AccountScreen: the rows call their callbacks", async () => {
  html();
  tap("back"); assert.deepEqual(calls, ["menu"]);
  tap("change-address"); assert.deepEqual(calls, ["addresses"]);
  tap("saved-addresses"); assert.deepEqual(calls, ["addresses"]);
  tap("your-orders"); assert.deepEqual(calls, ["orders"]);
  tap("alerts", false); assert.deepEqual(calls, ["alerts"]);
  tap("google-signin"); assert.deepEqual(calls, ["google"]);
  tap("feedback"); assert.deepEqual(calls, ["menu", "feedback"]);   // web leaves You, then opens the feedback sheet
  tap("privacy"); assert.deepEqual(calls, ["privacy"]);
  tap("terms"); assert.deepEqual(calls, ["terms"]);
  let picked = ""; html({ onLook: (t) => { picked = t; } });
  tap("look-night"); assert.equal(picked, "night");
  // The two sheets are Modals (nothing in static markup); their buttons are still made, so the wiring is checked here.
  html();
  tap("sign-out-confirm"); assert.deepEqual(calls, ["forget"]);
  await tap("delete-confirm"); assert.deepEqual(calls, ["delete"]);
  for (const id of ["sign-out", "delete-account", "stay-signed-in", "keep-it", "edit"]) assert.ok(taps.has(id), `${id} has a handler`);
});

test("AccountScreen helper: buildLabel", () => {
  assert.equal(buildLabel(undefined), "Build dev");
  assert.equal(buildLabel("dev"), "Build dev");
  assert.equal(buildLabel("ac13c7ab99"), "Build ac13c7a");
});

test("AccountScreen: web's numbers (state account at 62d2cf4, as a phone draws it), Day and Night", () => {
  const { ink } = require("@goserve/design-system");
  const { accountLayout } = require("./AccountScreen");
  for (const theme of ["day", "night"]) {
    const t = ink(theme), s = accountLayout(t);
    assert.deepEqual([s.page.backgroundColor, s.scroll.paddingHorizontal, s.top.gap, s.top.marginBottom, s.back.width, s.h1.fontSize], [t.color.youPage, 16, 12, 16, 48, 22]);
    assert.deepEqual([s.cards.gap, s.card.paddingVertical, s.card.paddingHorizontal, s.card.borderRadius, s.card.backgroundColor], [12, 4, 16, 12, t.color.mdSurface]);
    // the lime card keeps dark ink in Night too
    assert.deepEqual([s.lime.paddingVertical, s.lime.backgroundColor, s.h2.color, s.link.color], [16, t.color.limeSoft, t.color.mdOnTertiaryContainer, t.color.mdOnTertiaryContainer]);
    assert.deepEqual([s.row.minHeight, s.rowLabel.paddingVertical, s.look.paddingVertical, s.chip.minHeight, s.chip.paddingHorizontal, s.chipText.fontSize, s.risky.marginTop], [52, 8, 16, 44, 16, 13, 12]);
    assert.deepEqual([s.google.paddingTop, s.google.paddingBottom, s.legal.marginTop, s.legalText.fontSize, s.legalText.color], [16, 12, 16, 11, t.color.youPageText]);
  }
});

test("AccountScreen: Night on the Look chips pins Night for the whole app and keeps it; Day takes the pin away (web #225)", () => {
  const { stage } = require("../../../../tests/stage");
  const { InkThemeProvider, memoryStore, THEME_KEY } = require("@goserve/ui-components");
  const store = memoryStore();
  const draw = () => stage(React.createElement(InkThemeProvider, { store }, React.createElement(AccountScreen, { ...props })));
  draw().press("look-night");
  assert.equal(store.getItem(THEME_KEY), "night");
  draw().press("look-day");
  assert.equal(store.getItem(THEME_KEY), null);
});

test("N-08 (CR-0024): You's list sits in the shared scroll cue; nothing shows before it is measured", () => {
  const h = html();
  assert.ok(h.indexOf('data-testid="account-cue"') >= 0 && h.indexOf('data-testid="account-cue"') < h.indexOf('data-testid="back"'), "the page is inside the cue");
  assert.doesNotMatch(h, /See below/);
});
