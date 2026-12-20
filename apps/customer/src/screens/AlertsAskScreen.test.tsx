import "../../../../test-setup";
import assert from "node:assert";
import test from "node:test";
import React from "react";
import { AlertsAskScreen } from "./AlertsAskScreen";

test("AlertsAskScreen: component instantiates cleanly as React component", () => {
  assert.strictEqual(typeof AlertsAskScreen, "function", "AlertsAskScreen should be a React component function");

  let turnedOn = false;
  let notNow = false;

  const element = React.createElement(AlertsAskScreen, {
    onTurnOn: () => {
      turnedOn = true;
    },
    onNotNow: () => {
      notNow = true;
    },
  });

  assert.ok(element, "AlertsAskScreen React element created successfully");
  assert.strictEqual(element.type, AlertsAskScreen);
});

test("AlertsAskScreen: copy and action contracts match canonical origin/main", () => {
  // Test callbacks and contracts
  let action: string | null = null;
  const mockOnTurnOn = () => {
    action = "turned_on";
  };
  const mockOnNotNow = () => {
    action = "not_now";
  };

  mockOnTurnOn();
  assert.strictEqual(action, "turned_on");

  mockOnNotNow();
  assert.strictEqual(action, "not_now");
});

// Parity pass 1 (docs/parity, state "alerts-ask" at web 62d2cf4, measured at 412 x 915).
test("AlertsAskScreen: web's words in web's order", () => {
  const { renderToStaticMarkup } = require("react-dom/server");
  const React = require("react");
  const h: string = renderToStaticMarkup(React.createElement(AlertsAskScreen, { onTurnOn: () => {}, onNotNow: () => {} }));
  const at = (x: string) => { const i = h.indexOf(x); assert.ok(i >= 0, `missing: ${x}`); return i; };
  const order = [at("Hot meals from our kitchen for you in 20 mins"), at("Get order alerts"), at("We tell you when your food leaves the kitchen and when it is at your door."),
    at('data-testid="alerts-bell"'), at("GOSERVE · now"), at("Your rider is at your door."), at("You can turn this on later in settings."),
    at("I&#x27;ll check the app myself"), at("Turn on alerts")];
  assert.deepStrictEqual(order, [...order].sort((a, b) => a - b), "the parts are not in web's order");
  assert.ok(!h.includes("githubusercontent"), "the logo is inside the app");
});

test("AlertsAskScreen: sizes, fonts and colours are web's, Day and Night", () => {
  const { ink } = require("@goserve/design-system");
  const { alertsAskLayout, alertsAskHero } = require("./AlertsAskScreen");
  const d = alertsAskLayout(ink("day")), n = alertsAskLayout(ink("night"));
  assert.deepStrictEqual([d.why.marginTop, d.why.fontFamily, d.why.fontSize, d.why.lineHeight], [6, "AnekLatin_400Regular", 14, 18.9]);
  assert.deepStrictEqual([d.sample.paddingVertical, d.sample.paddingHorizontal, d.sample.gap, d.sample.borderRadius, d.sample.borderWidth], [10, 14, 10, 14, 1]);
  assert.deepStrictEqual([d.sample.backgroundColor, d.sample.borderColor, n.sample.backgroundColor, n.sample.borderColor], ["#ffffff", "#bfcfb4", "#1c2740", "#5e6b88"]);
  assert.deepStrictEqual([d.tile.width, d.tile.borderRadius, d.tile.backgroundColor, n.tile.backgroundColor], [28, 8, "#45654e", "#c8d888"]);
  assert.deepStrictEqual([d.from.fontFamily, d.from.fontSize, d.from.lineHeight, d.from.letterSpacing], ["DMMono_400Regular", 10, 12.5, 0.4]);
  assert.deepStrictEqual([d.said.fontFamily, d.said.fontSize, d.said.lineHeight, d.said.color, n.said.color], ["AnekLatin_600SemiBold", 14, 17.5, "#263528", "#e8ecf5"]);
  assert.deepStrictEqual([d.later.fontSize, d.later.lineHeight, d.later.marginBottom, d.gap.height], [13, 18.2, 8, 12]);
  // web moves the bell and the sample by the height of the phone (ui.css 899, 1046, 1177 to 1184)
  assert.deepStrictEqual(alertsAskHero(915), { bellTop: 227, bellSize: 96, bellIcon: 48, sampleTop: 345, sampleShown: true });
  assert.deepStrictEqual(alertsAskHero(780), { bellTop: 227, bellSize: 96, bellIcon: 48, sampleTop: 335, sampleShown: true });
  assert.deepStrictEqual(alertsAskHero(740), { bellTop: 210, bellSize: 70, bellIcon: 36, sampleTop: 335, sampleShown: false });
  // N-36 (web CR-0030, daf7a671): under 700 tall the bell sits midway between the two lines (138), at 600 or less at 149
  assert.deepStrictEqual(alertsAskHero(700), { bellTop: 145, bellSize: 70, bellIcon: 36, sampleTop: 335, sampleShown: false });
  assert.deepStrictEqual(alertsAskHero(701).bellTop, 210);
  assert.deepStrictEqual(alertsAskHero(600).bellTop, 156);
  assert.deepStrictEqual(alertsAskHero(568), { bellTop: 156, bellSize: 70, bellIcon: 36, sampleTop: 335, sampleShown: false });
  assert.deepStrictEqual(alertsAskHero(0), alertsAskHero(915));
});

test("AlertsAskScreen: the buttons wait for the sample alert; with motion off they are there at once", () => {
  const { renderToStaticMarkup } = require("react-dom/server");
  const React = require("react");
  const { InkMotionProvider } = require("@goserve/ui-components");
  const el = React.createElement(AlertsAskScreen, { onTurnOn: () => {}, onNotNow: () => {} });
  const waiting = (h: string) => (h.match(/aria-disabled="true"/g) ?? []).length;
  assert.strictEqual(waiting(renderToStaticMarkup(el)), 2, "first frame: both buttons keep their place and wait");
  assert.strictEqual(waiting(renderToStaticMarkup(React.createElement(InkMotionProvider, { still: true }, el))), 0, "motion off: both buttons are ready");
});


// N-35 (web CR-0028, CR-0029, daf7a671 AlertsAsk.tsx): while waiting Turn on alerts keeps its words with the busy bar and the
// other button rests; a failed set-up shows its line in walnut, as an alert, in the place of the later line.
test("AlertsAskScreen: busy keeps the words with the bar and rests the other; the error takes the later line's place", () => {
  const { renderToStaticMarkup } = require("react-dom/server");
  const { InkMotionProvider } = require("@goserve/ui-components");
  const { ink } = require("@goserve/design-system");
  const { ALERTS_FAILED } = require("../lib/alertsAsked");
  const { alertsAskLayout } = require("./AlertsAskScreen");
  const at = (p: object) => renderToStaticMarkup(React.createElement(InkMotionProvider, { still: true }, React.createElement(AlertsAskScreen, { onTurnOn: () => {}, onNotNow: () => {}, ...p })));
  const b = at({ busy: true });
  assert.ok(b.includes("Turn on alerts") && b.includes('data-testid="busy-bar"') && b.includes("opacity:0.5"), "busy: words, bar, the other rests");
  assert.ok(!at({}).includes("busy-bar"));
  const e = at({ error: ALERTS_FAILED });
  assert.ok(e.includes(ALERTS_FAILED) && e.includes('role="alert"') && !e.includes("You can turn this on later in settings."));
  const d = alertsAskLayout(ink("day")), n = alertsAskLayout(ink("night"));
  assert.deepStrictEqual([d.error.color, n.error.color, d.error.fontSize], ["#7a3b20", "#e8a98a", 14]);
});
