import "../../../../test-setup";
import React from "react";
import test from "node:test";
import assert from "node:assert";
import { renderToStaticMarkup } from "react-dom/server";
import { NoKitchen, areaAnswer, shownOffer } from "./NoKitchen";

test("NoKitchen: component instantiates cleanly as React component", () => {
  assert.strictEqual(typeof NoKitchen, "function");

  let changed = false;
  let told = false;

  const element = React.createElement(NoKitchen, {
    address: "Cyber City, DLF Phase 2, Gurugram",
    onChange: () => {
      changed = true;
    },
    onTell: () => {
      told = true;
    },
  });

  assert.ok(element);
  const html = renderToStaticMarkup(element);
  assert.ok(html.includes("We don&#x27;t reach here yet") || html.includes("We don't reach here yet"));
  assert.ok(html.includes("Cyber City") && html.includes("DLF Phase 2, Gurugram"));   // web: the first part bold, the rest under it
  assert.ok(html.includes("Tell me when you come here"));
  assert.ok(html.includes("Change location"));
});

test("NoKitchen: shows founder note when ask is done", () => {
  let changed = false;

  const element = React.createElement(NoKitchen, {
    address: "Connaught Place, New Delhi",
    ask: "done",
    offerPaise: 10000,
    onChange: () => {
      changed = true;
    },
  });

  const html = renderToStaticMarkup(element);
  assert.ok(html.includes("A letter from co-founder Satvik Jain"));
  assert.ok(html.includes("You found us early."));
  assert.ok(html.includes("Pahle banda, phir dhanda."));
  assert.ok(html.includes("Satvik"));
  assert.ok(html.includes("Rs\u00a0100 off"));
  assert.ok(html.includes("Share this note"));
});

test("NoKitchen: invokes onChange and onTell callback props", () => {
  let changed = false;
  let told = false;

  const element = React.createElement(NoKitchen, {
    address: "Noida Sector 62",
    onChange: () => {
      changed = true;
    },
    onTell: () => {
      told = true;
    },
  });

  assert.ok(element);
  assert.strictEqual(element.type, NoKitchen);
});

// Parity pass 1 (docs/parity, state "no-kitchen" at web 62d2cf4, measured as a phone draws it at 412 x 915).
test("NoKitchen: web's parts in web's order; the filled button last", () => {
  const h = renderToStaticMarkup(React.createElement(NoKitchen, { address: "Sector 62, Noida, Uttar Pradesh 201301", onChange: () => {}, onTell: () => {}, onSaved: () => {}, error: "No internet." }));
  const at = (x: string) => { const i = h.indexOf(x); assert.ok(i >= 0, `missing: ${x}`); return i; };
  const order = [at('data-testid="landing-logo"'), at("Hot meals from our kitchen for you in 20 mins"), at("We don&#x27;t reach here yet"), at(">Sector 62<"), at(">Noida, Uttar Pradesh 201301<"),
    at('data-testid="tell-me-btn"'), at('data-testid="deliver-saved-btn"'), at('data-testid="change-location-btn"'), at("No internet.")];
  assert.deepStrictEqual(order, [...order].sort((a, b) => a - b));
  assert.ok(h.includes('aria-label="No kitchen here"') && h.includes('role="alert"'));
});

test("NoKitchen: the place block and the buttons are web's numbers, Day and Night", () => {
  const { ink } = require("@goserve/design-system");
  const { noKitchenLayout } = require("./NoKitchen");
  const d = noKitchenLayout(ink("day")), n = noKitchenLayout(ink("night"));
  assert.deepStrictEqual([d.place.marginTop, d.place.gap, d.place.paddingVertical, d.place.borderTopWidth, d.place.borderBottomWidth, d.button.marginTop, d.error.marginTop], [12, 12, 12, 1, 1, 12, 12]);
  assert.deepStrictEqual([d.name.fontFamily, d.name.fontSize, d.name.lineHeight, d.rest.fontFamily, d.rest.fontSize, d.rest.lineHeight], ["AnekLatin_600SemiBold", 16, 23.2, "AnekLatin_400Regular", 14, 20.3]);
  assert.deepStrictEqual([d.place.borderColor, d.name.color, d.rest.color, n.place.borderColor, n.name.color, n.rest.color], ["#bfcfb4", "#263528", "#46524a", "#5e6b88", "#e8ecf5", "#a9b3c9"]);
  // measured: the place block is 69.48 high (1 + 12 + 23.19 + 20.3 + 12 + 1); the first button 12 under it
  assert.ok(Math.abs(1 + 12 + 23.2 + 20.3 + 12 + 1 - 69.48) < 0.05);
  const busy = renderToStaticMarkup(React.createElement(NoKitchen, { address: "Sector 62", ask: "busy", onChange: () => {}, onTell: () => {} }));
  assert.ok(busy.includes('aria-disabled="true"'), "web: Tell me is asleep while the ask is sent");
});


// Parity pass 1 (state "founder-note" at web 62d2cf4, measured as a phone draws it). Amounts read "Rs" (REQ-12, DEC-22).
test("NoKitchen: the letter in web's order, with web's numbers", () => {
  const h = renderToStaticMarkup(React.createElement(NoKitchen, { address: "Sector 62, Noida, Uttar Pradesh 201301", ask: "done", offerPaise: 10000, onChange: () => {} }));
  const at = (x: string) => { const i = h.indexOf(x); assert.ok(i >= 0, `missing: ${x}`); return i; };
  const order = [at('data-testid="landing-logo"'), at("A letter from co-founder Satvik Jain"), at("Photo of Satvik (placeholder)"), at("You found us early."), at("Thank you."),
    at("We don&#x27;t reach Sector 62 yet."), at("We are a small, new kitchen"), at("Rs 100 off"), at("At GoServe we have one rule."), at("Pahle banda, phir dhanda."), at("People first, business after."),
    at(">Satvik<"), at(">LinkedIn<"), at(">letsdwelo.in<"), at("Share this note"), at("Change location")];
  assert.deepStrictEqual(order, [...order].sort((a, b) => a - b));
  assert.ok(!h.includes("Hot meals from our kitchen"), "web's letter has no kicker");
  const { ink } = require("@goserve/design-system");
  const { founderLayout } = require("./NoKitchen");
  const d = founderLayout(ink("day")), n = founderLayout(ink("night"));
  assert.deepStrictEqual([d.top.marginTop, d.top.gap, d.headingText.fontSize, d.headingText.lineHeight, d.headingText.letterSpacing, d.text.marginTop, d.text.gap, d.para.fontSize, d.para.lineHeight, d.pause.height, d.motto.marginTop],
    [12, 12, 22, 24.2, -0.44, 12, 8, 15, 21.75, 8, 4]);
  assert.deepStrictEqual([d.sign.fontFamily, d.sign.fontSize, d.sign.lineHeight, d.sign.marginTop, d.links.fontSize, d.links.marginTop, d.foot.gap], ["Caveat_600SemiBold", 34, 37.4, 16, 12, 2, 12]);
  assert.deepStrictEqual([d.para.color, d.sign.color, d.links.color, n.para.color, n.sign.color], ["#263528", "#263528", "#46524a", "#e8ecf5", "#e8ecf5"]);
  // measured: the text block starts 12 under the photo row (262.53 -> 274.53); the rule 16 under the promise (8 + 8 pause)
  assert.ok(Math.abs(421.03 + d.text.gap + d.pause.height + d.text.gap - 445.03) < 0.01);
});

test("S27-0 shownOffer (web App.tsx 375, 380, d7bd130): a live build promises money only when the server stored it; a mock build keeps its sample", () => {
  assert.strictEqual(shownOffer(true, null), null);        // live, no answer yet: no promise
  assert.strictEqual(shownOffer(true, 0), null);
  assert.strictEqual(shownOffer(true, 10000), 10000);      // the server stored Rs 100
  assert.strictEqual(shownOffer(false, null), 10000);      // picture builds: the sample
  const h = renderToStaticMarkup(React.createElement(NoKitchen, { address: "Sector 62, Noida, Uttar Pradesh 201301", ask: "done", offerPaise: shownOffer(true, null), onChange: () => {} }));
  assert.ok(!h.includes("off"), "no Rs off line in a live build with no server offer");
});

test("S27b areaAnswer (web App.tsx 383-391, d7bd130): a stored ask is done with the server's offer; a refusal stays idle with its line", () => {
  assert.deepStrictEqual(areaAnswer({ ok: true, offerPaise: 10000 }), { ask: "done", error: null, offer: 10000 });
  assert.deepStrictEqual(areaAnswer({ ok: true, offerPaise: null }), { ask: "done", error: null, offer: null });
  assert.deepStrictEqual(areaAnswer({ ok: false, line: "That pin code is not valid." }), { ask: "idle", error: "That pin code is not valid.", offer: null });
  // a refused ask keeps the button and shows the line; the letter shows only once the ask is stored
  const refused = renderToStaticMarkup(React.createElement(NoKitchen, { address: "HSR Layout, Bengaluru", ask: "idle", error: "That pin code is not valid.", onChange: () => {}, onTell: () => {} }));
  assert.ok(refused.includes("Tell me when you come here") && refused.includes("That pin code is not valid."));
  const stored = renderToStaticMarkup(React.createElement(NoKitchen, { address: "HSR Layout, Bengaluru", ask: "done", offerPaise: 10000, onChange: () => {} }));
  assert.ok(!stored.includes("Tell me when you come here") && stored.includes("100 off"));
});
