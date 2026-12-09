import "../../../../test-setup";
import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { WelcomeScreen, welcomeLayout } from "./WelcomeScreen";
import { ink } from "@goserve/design-system";

const html = (p: Partial<React.ComponentProps<typeof WelcomeScreen>> = {}) => renderToStaticMarkup(React.createElement(WelcomeScreen, { onVerified: () => {}, ...p }));

test("WelcomeScreen: the phone code login is off by default, so only Google shows (web googleOnly)", () => {
  const h = html();
  for (const w of ["Sign in to start", "Then: order alerts and your address.", "By continuing you agree to our", "Terms", "Privacy", "Continue with Google", "Hot meals from our kitchen for you in 20 mins"]) assert.ok(h.includes(w), `missing: ${w}`);
  assert.ok(!h.includes("Sign in with mobile number"));
});

test("WelcomeScreen: with the switch on both ways stack, Google (the main one) last", () => {
  const h = html({ otpLoginOn: true });
  assert.ok(h.includes("Sign in with mobile number"));
  assert.ok(h.indexOf("Sign in with mobile number") < h.indexOf("Continue with Google"));
  assert.ok(!h.includes(">Or<"));
});

test("WelcomeScreen: a failed sign-in shows its line", () => {
  const h = html({ error: "No internet. Connect and tap again." });
  assert.ok(h.includes("No internet. Connect and tap again."));
  assert.ok(h.includes('role="alert"'));
});

// Parity pass 1 (docs/parity, state "welcome" at web 62d2cf4, measured at 412 x 915).
test("WelcomeScreen: web's words, web's order, web's fonts, and nothing from the network", () => {
  const h = html();
  assert.ok(h.includes("Hot meals from our kitchen for you in 20 mins"), "web's own words, to the letter");
  assert.ok(!h.includes("githubusercontent"), "the logo is inside the app, not fetched from the internet");
  const at = (needle: string) => { const i = h.indexOf(needle); assert.ok(i >= 0, `missing: ${needle}`); return i; };
  // On web the thali sits inside the slip, between the two lines of words and the terms.
  const order = [at('data-testid="welcome-logo"'), at("Hot meals from our kitchen"), at('data-testid="welcome-slip"'), at("Sign in to start"),
    at("Then: order alerts and your address."), at('data-testid="welcome-thali"'), at("By continuing you agree to our"), at("Continue with Google")];
  assert.deepEqual(order, [...order].sort((a, b) => a - b), "the parts are not in web's order");
});

test("WelcomeScreen: every size, font and colour is web's measured one, in Day and in Night", () => {
  const day = welcomeLayout(ink("day")), night = welcomeLayout(ink("night"));
  // boxes (web anchors at 412 x 915, as a phone draws it): logo 372 x 53.14; kicker 28 under it; paper from y 194.47; button 334 x 56, corners 6
  assert.equal(day.screen.paddingHorizontal, 20);
  assert.equal(day.logo.aspectRatio, 7);   // web: .ui-lockup is a 7 to 1 box, 372 x 53.14 at 412 wide
  assert.equal(day.kicker.marginTop, 28);
  // the paper starts 33 under the kicker (17 on a phone 600 high or less): landingFrame, held in InkLanding.test
  assert.deepEqual([day.slip.borderWidth, day.slip.paddingTop, day.slip.paddingHorizontal, day.slip.paddingBottom], [1, 13, 18, 18]);
  assert.deepEqual([day.google.height, day.google.borderRadius, day.chip.width, day.chip.marginRight], [56, 6, 32, 12]);
  assert.equal("width" in day.way, false, "Google-only: the mark and words are a centred group as wide as the words, not a fixed 214");
  assert.deepEqual([day.sub.marginTop, day.thali.marginTop, day.thali.flex, day.foot.marginTop, day.terms.marginBottom], [8, 16, 1, 16, 16]);   // the thali's room: 16 under the line above, 16 above the Terms line
  // type: family file, size, line box, letter spacing
  assert.deepEqual([day.kicker.fontFamily, day.kicker.fontSize, day.kicker.lineHeight, day.kicker.letterSpacing], ["DMMono_400Regular", 12, 17.4, 0.48]);
  // a narrower phone (ui.css 515 to 520): the same line, smaller and with no spacing, so it still fits on one line
  const { welcomeKicker } = require("./WelcomeScreen");
  const k = (w: number) => { const x = welcomeKicker(w); return [x.fontSize, x.lineHeight, x.letterSpacing].map((n: number) => Math.round(n * 1000) / 1000); };
  assert.deepEqual([k(412), k(390), k(389), k(360), k(354), k(320), k(0)], [[12, 17.4, 0.48], [12, 17.4, 0.48], [11.667, 16.917, 0], [11.667, 16.917, 0], [10, 14.5, 0], [10, 14.5, 0], [12, 17.4, 0.48]]);
  assert.deepEqual([day.title.fontFamily, day.title.fontSize, day.title.lineHeight, day.title.letterSpacing], ["BricolageGrotesque_800ExtraBold_24", 24, 24, -0.48]);
  assert.deepEqual([day.sub.fontFamily, day.sub.fontSize, day.sub.lineHeight], ["AnekLatin_400Regular", 14, 20.3]);
  assert.deepEqual([day.terms.fontFamily, day.terms.fontSize, day.terms.lineHeight], ["AnekLatin_400Regular", 13, 18.2]);
  assert.deepEqual([day.googleLabel.fontFamily, day.googleLabel.fontSize, day.googleLabel.lineHeight], ["AnekLatin_600SemiBold", 18, 26.1]);
  assert.equal(day.link.textDecorationLine, "underline");
  // colours as web's computed styles give them
  assert.deepEqual([day.screen.backgroundColor, day.slip.backgroundColor, day.slip.borderColor, day.title.color, day.kicker.color, day.google.backgroundColor, day.googleLabel.color, day.chip.backgroundColor],
    ["#e4e6d9", "#ffffff", "#bfcfb4", "#263528", "#46524a", "#45654e", "#ffffff", "#ffffff"]);
  assert.deepEqual([night.screen.backgroundColor, night.slip.backgroundColor, night.slip.borderColor, night.title.color, night.kicker.color, night.google.backgroundColor, night.googleLabel.color, night.chip.backgroundColor],
    ["#0b1220", "#1c2740", "#5e6b88", "#e8ecf5", "#a9b3c9", "#c8d888", "#263528", "#ffffff"]);
  assert.equal(day.slip.boxShadow.length, 2, "web's slip shadow has two layers");
});

