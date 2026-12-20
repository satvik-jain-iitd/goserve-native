import "../../../../test-setup";
import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { WelcomeScreen, welcomeLayout } from "./WelcomeScreen";
import { ink } from "@goserve/design-system";

const html = (p: Partial<React.ComponentProps<typeof WelcomeScreen>> = {}) => renderToStaticMarkup(React.createElement(WelcomeScreen, { onVerified: () => {}, ...p }));

test("WelcomeScreen: both switches off, so only Google shows (web: the one-tap welcome)", () => {
  const h = html();
  assert.ok(h.includes("Continue with Google"));
  assert.ok(!h.includes("Continue with mobile") && !h.includes("Continue with email") && !h.includes('data-testid="welcome-ways"'));
});

// Web OtpSheet.tsx, step "ways" (epic 1953), as the Play app showed it on 10 Dec 2026 (docs/parity/evidence/play-app).
test("WelcomeScreen: web's ways in web's order: email, Google, mobile; the last one shown is the filled one", () => {
  const { welcomeWays } = require("./WelcomeScreen");
  assert.deepEqual(welcomeWays({ email: true, mobile: true }), { listed: ["email", "google", "mobile"], last: "mobile" });
  assert.deepEqual(welcomeWays({ email: false, mobile: true }), { listed: ["google", "mobile"], last: "mobile" });
  assert.deepEqual(welcomeWays({ email: true, mobile: false }), { listed: ["email", "google"], last: "google" });
  assert.deepEqual(welcomeWays({ email: false, mobile: false }), { listed: ["google"], last: "google" });
  const three = html({ ways: { email: true, mobile: true } });
  const at = (x: string) => { const i = three.indexOf(x); assert.ok(i >= 0, `missing: ${x}`); return i; };
  for (const order of [
    [at("By continuing you agree to our"), at('data-testid="email-signin-button"'), at('data-testid="google-signin-button"'), at('data-testid="phone-signin-button"')],
    [at("By continuing you agree to our"), at("Continue with email"), at("Continue with Google"), at("Continue with mobile")],
  ]) assert.deepEqual(order, [...order].sort((x, y) => x - y));
  assert.ok(!three.includes("Sign in with mobile number"), "web's words are Continue with mobile");
  const two = html({ otpLoginOn: true });   // the older switch name still means the mobile way
  assert.ok(two.includes("Continue with mobile") && !two.includes("Continue with email") && two.indexOf("Continue with Google") < two.indexOf("Continue with mobile"));
});

test("WelcomeScreen: the ways' numbers are web's (measured: buttons at y 680, 748, 816; every mark from x 100, words from x 144)", () => {
  const { ink } = require("@goserve/design-system");
  const { welcomeLayout, welcomeWaysFrame } = require("./WelcomeScreen");
  const d = welcomeLayout(ink("day")), n = welcomeLayout(ink("night"));
  assert.deepEqual([d.wayButton.height, d.wayButton.borderRadius, d.wayButton.borderWidth, d.wayButton.justifyContent, d.wayMark.width, d.wayMark.height, d.wayMark.marginRight], [56, 6, 1, "flex-start", 32, 32, 12]);
  assert.deepEqual([d.wayLabel.fontFamily, d.wayLabel.fontSize, d.wayLabel.lineHeight], ["AnekLatin_600SemiBold", 18, 26.1]);
  assert.deepEqual([d.wayGhost.borderColor, d.wayFilled.backgroundColor, d.wayFilled.borderColor, n.wayGhost.borderColor, n.wayFilled.backgroundColor], ["#45654e", "#45654e", "transparent", "#c8d888", "#c8d888"]);
  // 412 wide: the buttons are 334 wide from x 39; the mark starts 1 (the line) + 60 inside: x 100; the words 44 later: x 144
  assert.deepEqual(welcomeWaysFrame(334, 915, 3), { start: 60, gap: 12, mainOnly: false });
  assert.equal(39 + 1 + welcomeWaysFrame(334, 915, 3).start + 32 + 12, 144);
  assert.deepEqual([welcomeWaysFrame(282, 649, 3), welcomeWaysFrame(200, 540, 2), welcomeWaysFrame(282, 540, 3).mainOnly], [{ start: 34, gap: 8, mainOnly: false }, { start: 12, gap: 8, mainOnly: true }, false]);
});

test("WelcomeScreen: a failed sign-in shows its line", () => {
  const h = html({ error: "No internet. Connect and tap again." });
  assert.ok(h.includes("No internet. Connect and tap again."));
  assert.ok(h.includes('role="alert"'));
});

// Parity pass 1 (docs/parity, state "welcome" at web 62d2cf4, measured at 412 x 915).
test("WelcomeScreen: web's words, web's order, web's fonts, and nothing from the network", () => {
  const h = html();
  assert.ok(h.includes("Hot meals from a kitchen near you"), "the owner's kicker (note 3, 20 Dec): no minutes promise");
  assert.ok(!h.includes("githubusercontent"), "the logo is inside the app, not fetched from the internet");
  const at = (needle: string) => { const i = h.indexOf(needle); assert.ok(i >= 0, `missing: ${needle}`); return i; };
  const order = [at('data-testid="welcome-logo"'), at("Hot meals from a kitchen near you"), at('data-testid="welcome-slip"'), at("Sign in to start"), at("By continuing you agree to our"), at("Continue with Google")];
  assert.deepEqual(order, [...order].sort((a, b) => a - b), "the parts are not in web's order");
});

test("WelcomeScreen: every size, font and colour is web's measured one, in Day and in Night", () => {
  const day = welcomeLayout(ink("day")), night = welcomeLayout(ink("night"));
  // boxes (web anchors at 412 x 915, as a phone draws it): logo 372 x 53.14; kicker 28 under it; paper from y 194.47; button 334 x 56, corners 6
  assert.equal(day.screen.paddingHorizontal, 20);
  const { logoBox } = require("@goserve/ui-components");
  assert.deepEqual(logoBox(412), { width: 372, height: 372 / 7 });   // web: .ui-lockup is a 7 to 1 box, 372 x 53.14 at 412 wide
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


// N-13 (owner note 3, 20 Dec): the kicker is a promise we may not keep; no "in 20 mins" (or any minutes) is left in it.
test("N-13: no screen of the customer app promises \"in 20 mins\"", () => {
  const fs = require("fs"), path = require("path");
  const roots = [path.join(__dirname, ".."), path.join(__dirname, "..", "..", "..", "..", "packages", "ui-components", "src")];
  const hits: string[] = [];
  const walk = (d: string) => { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else if (/\.tsx?$/.test(f) && !/\.test\.tsx?$/.test(f) && /in 20 mins?/.test(fs.readFileSync(p, "utf8"))) hits.push(p); } };
  roots.forEach(walk);
  assert.deepEqual(hits, []);
});

// N-14 (owner note 4, 20 Dec): the line under "Sign in to start" made no sense; it is gone, with no empty line left.
test("N-14: the welcome has no \"Then: order alerts and your address.\" line", () => {
  const h = html({ ways: { email: true, mobile: true } });
  assert.ok(h.includes("Sign in to start"));
  assert.ok(!h.includes("Then: order alerts"));
  const fs = require("fs");
  assert.ok(!fs.readFileSync(require.resolve("./WelcomeScreen"), "utf8").includes("Then: order alerts"));
});

// N-15 (owner note 2 + CR-0003, D1 = frame A, 20 Dec): no thali and no room for it; the card sits at the bottom, as tall as
// what it holds; the GoServe name fades in once, under 1 s, opacity only; reduce motion: no fade; nothing loops.
test("N-15: the welcome draws no thali and keeps no room for it; the card sits at the bottom", () => {
  for (const h of [html(), html({ ways: { email: true, mobile: true } })]) {
    assert.ok(!h.includes('data-testid="thali') && !h.includes('data-testid="welcome-thali"'), "no thali, no thali room");
    const at = (x: string) => { const i = h.indexOf(x); assert.ok(i >= 0, `missing: ${x}`); return i; };
    const order = [at("Sign in to start"), at("By continuing you agree to our"), at("Continue with Google")];
    assert.deepEqual(order, [...order].sort((a, b) => a - b));
  }
  const three = html({ ways: { email: true, mobile: true } });
  const i = (x: string) => three.indexOf(x);
  assert.ok(i("Continue with email") < i("Continue with Google") && i("Continue with Google") < i("Continue with mobile"), "email, Google, mobile");
  assert.ok(!require("fs").readFileSync(require.resolve("./WelcomeScreen"), "utf8").includes("components/Thali"), "WelcomeScreen no longer uses the Thali");
  const { welcomeLayout: wl } = require("@goserve/ui-components");
  const d = wl(ink("day"));
  assert.equal(d.slipAtFoot.marginTop, "auto", "the card is pushed to the bottom");
  assert.equal("flex" in d.slipAtFoot, false, "the card is only as tall as what it holds");
});

test("N-15: the name fades in once, opacity only, under 1 s; reduce motion or still: shown at once", () => {
  const { welcomeNameFade } = require("@goserve/ui-components");
  const on = welcomeNameFade(false);
  assert.equal(on.from, 0);
  assert.ok(on.duration > 0 && on.duration < 1000, "under 1 s, so nothing moves after 1 s");
  assert.deepEqual(welcomeNameFade(true), { from: 1, duration: 0 }, "reduce motion: no fade");
  const src = require("fs").readFileSync(require.resolve("@goserve/ui-components/src/InkWelcome"), "utf8") as string;
  assert.ok(!/Animated\.loop/.test(src), "no loop on the welcome");
});

// N-16 (owner note 1, 20 Dec): no Google account: the line names both other ways the welcome shows.
test("N-16: the welcome hands the Google sign-in every other way it shows", () => {
  const src = require("fs").readFileSync(require.resolve("./WelcomeScreen"), "utf8") as string;
  assert.ok(/googleSignIn\("link", [^\n]*\{ mobile: listed\.includes\("mobile"\), email: listed\.includes\("email"\) \}\)/.test(src));
});

// Web 4cc3a72b (CR-0007): Google busy on the screen with the ways: the bar on Google, the other ways and Terms rest.
test("WelcomeScreen: while Google opens, its button has the bar and says Opening Google; the other ways and Terms rest", () => {
  const { stage } = require("../../../../tests/stage");
  const s = stage(React.createElement(WelcomeScreen, { onVerified: () => {}, ways: { email: true, mobile: true }, start: { busy: true } }));
  assert.ok(s.html.includes('data-testid="busy-bar"') && s.html.includes('aria-label="Opening Google"'));
  assert.equal(s.off("google-signin-button"), true, "a second tap starts nothing");
  assert.equal(s.off("email-signin-button"), true);
  assert.equal(s.off("phone-signin-button"), true);
  assert.ok((s.html.match(/opacity: ?0\.5/g) ?? []).length >= 3, "email, mobile and the Terms line at 50%");
  const one = stage(React.createElement(WelcomeScreen, { onVerified: () => {}, start: { busy: true } }));
  assert.ok(one.html.includes('data-testid="busy-bar"') && one.html.includes("r-pointerEvents-"), "one-tap welcome: bar, Terms rests");
});

// Web 4cc3a72b (CR-0009): a sign-in lost with dishes in the bill: the wall says why, and that the bill is kept.
test("WelcomeScreen: the lost sign-in note, in body colour 600, where the error line goes; an error wins", () => {
  const { LOST_NOTE, lostNote } = require("./WelcomeScreen");
  assert.equal(LOST_NOTE, "You were signed out. Sign in to place your order. Your bill is kept.");
  assert.deepEqual([lostNote(2), lostNote(0)], [LOST_NOTE, null], "only when the bill holds dishes");
  for (const ways of [undefined, { email: true, mobile: true }]) {
    const h = html({ note: LOST_NOTE, ways });
    assert.ok(h.includes(LOST_NOTE) && !h.includes('role="alert"'));
    assert.ok(h.indexOf(LOST_NOTE) < h.indexOf("By continuing you agree to our"));
  }
  const n = welcomeLayout(ink("day"));
  assert.deepEqual([n.note.fontFamily, n.note.fontSize, n.note.color], ["AnekLatin_600SemiBold", 14, ink("day").color.mdOnSurface]);
  assert.ok(!html({ note: LOST_NOTE, error: "No internet. Connect and tap again." }).includes(LOST_NOTE));
});
