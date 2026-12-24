import "../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ink } from "@goserve/design-system";
import { InkBadge, InkButton, InkLanding, badgeMarkColor, landingFrame, landingLayout } from "./InkLanding";
import { InkThemeProvider } from "./InkTheme";

// Web's landing frame and big button, measured at 62d2cf4 (states alerts-ask, first-open-ask, no-kitchen, welcome).
test("landing: the frame's numbers are web's", () => {
  const d = landingLayout(ink("day")), n = landingLayout(ink("night"));
  assert.deepEqual([d.content.paddingHorizontal, d.kicker.marginTop, d.slip.borderWidth, d.slip.paddingTop, d.slip.paddingHorizontal, d.slip.paddingBottom], [20, 28, 1, 13, 18, 18]);
  assert.equal(d.kicker.fontFamily, "DMMono_400Regular");
  assert.deepEqual([d.title.fontFamily, d.title.fontSize, d.title.lineHeight, d.title.letterSpacing], ["BricolageGrotesque_800ExtraBold_24", 24, 24, -0.48]);
  assert.deepEqual([d.page.backgroundColor, d.slip.backgroundColor, d.slip.borderColor, d.title.color, d.kicker.color], ["#ffffff", "#ffffff", "#e1e6dd", "#263528", "#46524a"]);
  assert.deepEqual([n.page.backgroundColor, n.slip.backgroundColor, n.slip.borderColor, n.title.color, n.kicker.color], ["#0b1220", "#1c2740", "#5e6b88", "#e8ecf5", "#a9b3c9"]);
});

test("landing: the frame follows the phone's size by web's rules", () => {
  const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 0.0005, `${a} is not ${b}`);
  const f = landingFrame(412, 915, true);   // measured as a phone draws it: logo at 64, kicker 11.948 / 17.3246 / 0.47792, the paper's top line at 194.47 (32 under the kicker)
  assert.deepEqual([f.firstTop, f.slipTop, f.slipMin], [64, 32, 488]);
  near(f.kicker.fontSize, 11.948); near(f.kicker.lineHeight, 17.3246); near(f.kicker.letterSpacing, 0.47792);
  assert.deepEqual([landingFrame(412, 915).slipMin, landingFrame(360, 740, true).slipMin, landingFrame(320, 568, true).slipMin], [428, 438, 404]);
  assert.deepEqual([landingFrame(360, 649).firstTop, landingFrame(320, 568).firstTop, landingFrame(320, 568).slipTop], [45, 24, 16]);
  near(landingFrame(320, 568).kicker.fontSize, 10); near(landingFrame(360, 649).kicker.fontSize, 10.44); near(landingFrame(600, 900).kicker.fontSize, 13);
  assert.deepEqual(landingFrame(0, 0, true), landingFrame(412, 915, true));
});

test("landing: the big button's numbers are web's, filled and ghost, Day and Night, and when disabled", () => {
  const d = landingLayout(ink("day")), n = landingLayout(ink("night"));
  assert.deepEqual([d.button.height, d.button.borderRadius], [56, 6]);
  assert.deepEqual([d.label.fontFamily, d.label.fontSize, d.label.lineHeight], ["AnekLatin_600SemiBold", 18, 26.1]);
  assert.deepEqual([d.primary.backgroundColor, d.primaryLabel.color, d.ghost.borderWidth, d.ghost.borderColor, d.ghostLabel.color], ["#45654e", "#ffffff", 1, "#45654e", "#45654e"]);
  assert.deepEqual([n.primary.backgroundColor, n.primaryLabel.color, n.ghost.borderColor, n.ghostLabel.color], ["#ffde59", "#263528", "#7c89a6", "#ffde59"]);
  assert.deepEqual([d.disabled.backgroundColor, d.disabledLabel.color], ["#dcdfd6", "#4f5a50"]);   // web story 1170: a solid fill, readable words
  // N-04 (web CR-0012, CR-0025): a waiting button has a 1 px inner edge: Night --gs-gray, Day the disabled words at 55%
  assert.deepEqual([d.disabled.borderWidth, d.disabled.borderColor, n.disabled.borderWidth, n.disabled.borderColor], [1, "#4f5a508c", 1, "#9da6b8"]);
  assert.deepEqual(d.pressed.transform, [{ scale: 0.97 }]);
});

test("landing: logo, kicker, slip, title and the children, in web's order", () => {
  const h = renderToStaticMarkup(React.createElement(InkLanding, { title: "Get order alerts", label: "Order alerts" }, React.createElement(InkButton, { label: "Turn on alerts", testID: "go" })));
  const at = (x: string) => { const i = h.indexOf(x); assert.ok(i >= 0, `missing: ${x}`); return i; };
  const order = [at('data-testid="landing-logo"'), at("Hot meals from a kitchen near you"), at('data-testid="landing-slip"'), at("Get order alerts"), at('data-testid="go"')];
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
  assert.ok(h.includes('aria-label="Order alerts"') && h.includes('role="button"'));
  assert.ok(!h.includes("githubusercontent"), "the logo is inside the app");
});

test("landing: a waiting button keeps its place and cannot be pressed", () => {
  const h = renderToStaticMarkup(React.createElement(InkButton, { label: "Later", waiting: true }));
  assert.ok(h.includes("Later") && h.includes('aria-disabled="true"'));
});

test("brand: the two logo files are web's own bytes (app/public/brand at 62d2cf4)", () => {
  const md5 = (f: string) => crypto.createHash("md5").update(fs.readFileSync(path.join(__dirname, "..", "assets", "brand", f))).digest("hex");
  assert.equal(md5("lockup-day.png"), fs.readFileSync(path.join(__dirname, "..", "assets", "brand", "lockup.md5"), "utf8").split("\n")[0].split(" ")[0]);
  assert.equal(md5("lockup-night.png"), fs.readFileSync(path.join(__dirname, "..", "assets", "brand", "lockup.md5"), "utf8").split("\n")[1].split(" ")[0]);
});

// The owner's rule of 10 Dec 2026 (DEC-25): a mark on the soft-lime disc must be seen at Night. Web at 62d2cf4 draws it
// lime on lime there (1.03 to 1). Day stays web's own colour. At web b91fcdf the pair is 1.13 to 1.
test("badge: the mark on the soft-lime disc can be seen in Day and at Night", () => {
  const lum = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const d = ink("day"), n = ink("night");
  assert.equal(badgeMarkColor(d), "#45654e");                       // Day: web's own (--md-primary)
  assert.equal(badgeMarkColor(n), "#263528");                       // Night: the ink web uses on its other soft-lime surfaces (--md-on-tertiary)
  assert.ok(ratio(n.color.mdPrimary, n.color.limeSoft) < 3, "web's Night pair is under the 3 to 1 the mark needs");
  for (const t of [d, n]) assert.ok(ratio(badgeMarkColor(t), t.color.limeSoft) >= 3, `${t.theme}: the mark is at least 3 to 1 on the disc`);
  const night = { getItem: () => "night", setItem: () => {}, removeItem: () => {} };
  const h = renderToStaticMarkup(React.createElement(InkThemeProvider, { store: night }, React.createElement(InkBadge, { testID: "b", size: 70, children: (mark: { color: string }) => React.createElement("i", { "data-mark": mark.color }) })));
  assert.ok(h.includes('data-mark="#263528"') && h.includes("width:70px") && h.includes("border-top-left-radius:35px") && h.includes("rgba(207,217,152,1.00)"), h);
});


// N-01 (web CR-0007, 4cc3a72b .ui-busy-bar): a busy button keeps its words and fill, shows a 3 dp bar along its bottom
// edge in its words' colour, and does nothing on a press. Reduce motion: the bar stands at 90%.
test("busy: the button keeps its words and fill, shows the bar, and a screen reader hears the busy words", () => {
  const { busyFill } = require("./InkLanding");
  const { InkGoogleButton } = require("./InkWelcome");
  const h = renderToStaticMarkup(React.createElement(InkButton, { label: "Send code", busy: true, busyLabel: "Sending code" }));
  assert.ok(h.includes(">Send code<"), "the words stay");
  assert.ok(h.includes('data-testid="busy-bar"'), "the bar shows");
  assert.ok(h.includes('aria-label="Sending code"') && h.includes('aria-busy="true"') && h.includes('aria-disabled="true"'));
  assert.ok(h.includes("rgba(69,101,78,1.00)") && !h.includes("rgba(220,223,214,1.00)"), "the fill stays, not the disabled grey");
  assert.ok(!renderToStaticMarkup(React.createElement(InkButton, { label: "Send code" })).includes("busy-bar"), "no bar when not busy");
  const g = renderToStaticMarkup(React.createElement(InkGoogleButton, { onPress: () => {}, busy: true }));
  assert.ok(g.includes('data-testid="busy-bar"') && g.includes("Continue with Google") && g.includes('aria-label="Opening Google"'));
  assert.deepEqual(busyFill(false), { from: 0, to: 0.9, duration: 3000 });
  assert.deepEqual(busyFill(true), { from: 0.9, to: 0.9, duration: 0 });   // reduce motion: the bar stands at 90%
});

// N-02 (web CR-0007 [data-busy]): while one button is busy the others rest at 50% and do not react.
test("rest: a rested button keeps its look at 50% and ignores a press; InkRest rests anything inside it", () => {
  const { InkRest } = require("./InkLanding");
  const { InkGoogleButton } = require("./InkWelcome");
  const h = renderToStaticMarkup(React.createElement(InkButton, { label: "Other ways to sign in", variant: "ghost", resting: true }));
  assert.ok(h.includes("opacity:0.5") && h.includes('aria-disabled="true"') && h.includes("rgba(69,101,78,1.00)"), "half seen, no press, its own colours");
  assert.ok(!renderToStaticMarkup(React.createElement(InkButton, { label: "Go" })).includes("opacity:0.5"));
  const g = renderToStaticMarkup(React.createElement(InkGoogleButton, { onPress: () => {}, resting: true }));
  assert.ok(g.includes("opacity:0.5") && g.includes('aria-disabled="true"'));
  const r = renderToStaticMarkup(React.createElement(InkRest, { on: true }, React.createElement("i", null, "Terms")));
  assert.ok(r.includes("opacity:0.5") && r.includes("Terms") && r.includes("r-pointerEvents-633pao") /* react-native-web: pointerEvents none */ && !renderToStaticMarkup(React.createElement(InkRest, { on: false }, "x")).includes("opacity"));
});

// N-04: one edge for every waiting main button (InkButton, InkSmallButton; Order again in OrdersScreen.test), Day and Night.
test("off edge: the waiting button's inner edge is the same in every place, Day and Night", () => {
  const { offEdge } = require("./InkLanding");
  const { controlsLayout } = require("./InkControls");
  for (const t of [ink("day"), ink("night")]) {
    const want = { borderWidth: 1, borderColor: t.theme === "night" ? t.color.gray : `${t.color.disabledText}8c` };
    assert.deepEqual(offEdge(t), want);
    for (const st of [landingLayout(t).disabled, controlsLayout(t).btnOff]) assert.deepEqual([st.borderWidth, st.borderColor], [want.borderWidth, want.borderColor], t.theme);
  }
});

test("InkButton danger: CR-0026 walnut fill with white words; Night adds a 1.5 light walnut edge inside", () => {
  const d = landingLayout(ink("day")), n = landingLayout(ink("night"));
  assert.deepEqual([d.danger.backgroundColor, d.danger.borderWidth, d.dangerLabel.color], ["#7a3b20", 0, "#ffffff"]);
  assert.deepEqual([n.danger.backgroundColor, n.danger.borderWidth, n.danger.borderColor, n.dangerLabel.color], ["#7a3b20", 1.5, "#ffc4ac", "#ffffff"]);
  assert.deepEqual([d.ghostDanger.borderColor, n.ghostDanger.borderColor], ["#7a3b20", "#ffc4ac"]);   // the outline danger takes the line colour
  const { pinLayout } = require("./InkPinMap");
  const pd = pinLayout(ink("day")).error, pn = pinLayout(ink("night")).error;   // the pin map's error strip, the same fill and edge
  assert.deepEqual([pd.backgroundColor, pd.color, pd.borderWidth, pn.backgroundColor, pn.color, pn.borderWidth, pn.borderColor], ["#7a3b20", "#ffffff", 0, "#7a3b20", "#ffffff", 1.5, "#ffc4ac"]);
});

test("N-08 (CR-0024): the landing page scrolls inside the shared scroll cue; nothing shows before it is measured", () => {
  const h = renderToStaticMarkup(React.createElement(InkLanding, { title: "Get order alerts", label: "Order alerts", testID: "landing" }));
  assert.ok(h.indexOf('data-testid="landing-cue"') >= 0 && h.indexOf('data-testid="landing-cue"') < h.indexOf('data-testid="landing"'), "the page is inside the cue");
  assert.doesNotMatch(h, /See below/);
});
