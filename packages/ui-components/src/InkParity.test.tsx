import "../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { PARITY_STILL } from "./InkMotion";
import { InkParityScreens, parityOrder } from "./InkParity";

const R = require("react");
const { Linking, LogBox } = require("react-native-web");

const link = (moment: string) => `goserve-customer://parity?moment=${moment}`;

// A static render runs no effects, and there is no other renderer here. So in this test an effect runs at once, and each
// read of the opening link gets the next link of the list. A link that sets state makes the same render run again.
function draw(links: string[], enabled?: boolean) {
  const real = { effect: R.useEffect, initial: Linking.getInitialURL, add: Linking.addEventListener };
  let reads = 0;
  R.useEffect = (run: () => unknown) => { run(); };
  Linking.getInitialURL = () => { reads++; const url = links.shift(); return { then: (take: (u?: string) => void) => { take(url); return { catch: () => {} }; } }; };
  Linking.addEventListener = () => ({ remove: () => {} });
  try {
    const screens = { "v3-002-d": () => <b>moment 002</b>, "v3-003-d": () => <b>moment 003</b> };
    const html = renderToStaticMarkup(<InkParityScreens screens={screens} enabled={enabled}><i>app</i></InkParityScreens>);
    return { html, reads };
  } finally { R.useEffect = real.effect; Linking.getInitialURL = real.initial; Linking.addEventListener = real.add; }
}

test("parity: a moment link is read, the name keeps its digits, and the theme comes with it", () => {
  assert.deepEqual(parityOrder(`${link("v3-002-d")}&theme=night`), { theme: "night", moment: "v3-002-d" });
  assert.deepEqual(parityOrder("goserve-rider://parity?screen=new-trip"), { screen: "new-trip" }, "the staff links stay as they were");
});

test("parity: a moment link draws that moment in place of the app", () => {
  assert.equal(draw([link("v3-002-d")], true).html, "<b>moment 002</b>");
  assert.equal(draw([link("v3-002-d"), link("v3-003-d")], true).html, "<b>moment 003</b>", "a second link replaces the first");
});

test("parity: the yellow warning box is off in a parity build, and only there", () => {
  const real = LogBox.ignoreAllLogs;
  const calls: boolean[] = [];
  LogBox.ignoreAllLogs = (v: boolean) => { calls.push(v); };
  try {
    draw([]);
    assert.deepEqual(calls, []);
    draw([], true);
    assert.deepEqual(calls, [true]);
  } finally { LogBox.ignoreAllLogs = real; }
});

test("parity: a moment nobody knows draws the app, also after a known one", () => {
  assert.equal(draw([link("v3-999-d")], true).html, "<i>app</i>");
  assert.equal(draw([link("v3-002-d"), link("v3-999-d")], true).html, "<i>app</i>");
  assert.equal(draw([link("constructor")], true).html, "<i>app</i>", "a name every object has is not a moment");
});

test("parity: a shipped build ignores the link", () => {
  assert.equal(PARITY_STILL, false, "this run is not a parity build");
  assert.deepEqual(draw([link("v3-002-d")]), { html: "<i>app</i>", reads: 0 });
});

test("parity: the customer's first two moments draw today's no-internet screen, with no phone bar insets", () => {
  // test-setup's stand-in has no insets context: give it one before the moments load
  const Module = require("node:module");
  const Insets = React.createContext<unknown>(null);
  const real = Module.prototype.require;
  Module.prototype.require = function (this: unknown, id: string) {
    const got = real.apply(this, arguments);
    return id === "react-native-safe-area-context" ? { ...got, SafeAreaInsetsContext: Insets } : got;
  };
  try {
    const { MOMENTS } = require("../../../apps/customer/src/locked/moments");
    for (const name of ["v3-nonet-d", "v3-nonet-n"]) {
      assert.ok(renderToStaticMarkup(React.createElement(MOMENTS[name])).includes("Could not connect to the internet."), name);
      const host = MOMENTS[name]();
      assert.equal(host.type, Insets.Provider, name);
      assert.deepEqual(host.props.value, { top: 0, right: 0, bottom: 0, left: 0 }, name);
    }
  } finally { Module.prototype.require = real; }
});
