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
// `later`: links that arrive while the app runs, through the url listener the host adds.
function draw(links: string[], enabled?: boolean, later: string[] = []) {
  const real = { effect: R.useEffect, initial: Linking.getInitialURL, add: Linking.addEventListener };
  let reads = 0, listeners = 0;
  R.useEffect = (run: () => unknown) => { run(); };
  Linking.getInitialURL = () => { reads++; const url = links.shift(); return { then: (take: (u?: string) => void) => { take(url); return { catch: () => {} }; } }; };
  Linking.addEventListener = (type: string, take: (e: { url: string }) => void) => {
    assert.equal(type, "url");
    listeners++;
    const url = later.shift(); if (url) take({ url });
    return { remove: () => {} };
  };
  try {
    const screens = { "v3-002-d": () => <b>moment 002</b>, "v3-003-d": () => <b>moment 003</b> };
    const html = renderToStaticMarkup(<InkParityScreens screens={screens} enabled={enabled}><i>app</i></InkParityScreens>);
    return { html, reads, listeners };
  } finally { R.useEffect = real.effect; Linking.getInitialURL = real.initial; Linking.addEventListener = real.add; }
}

test("parity: a moment link is read, the name keeps its digits, and the theme comes with it", () => {
  assert.deepEqual(parityOrder(`${link("v3-002-d")}&theme=night`), { theme: "night", moment: "v3-002-d" });
  assert.deepEqual(parityOrder("goserve-rider://parity?screen=new-trip"), { screen: "new-trip" }, "the staff links stay as they were");
});

test("parity: a broken percent sign is not a link and never throws", () => {
  for (const bad of ["%zz", "a%zz", "%E0%A4%A"]) assert.equal(parityOrder(link(bad)), null, bad);
  assert.equal(draw([link("v3-002-d")], true, [link("%zz")]).html, "<b>moment 002</b>", "the second link is ignored");
});

test("parity: a moment link draws that moment in place of the app", () => {
  assert.equal(draw([link("v3-002-d")], true).html, "<b>moment 002</b>");
  assert.equal(draw([link("v3-002-d")], true, [link("v3-003-d")]).html, "<b>moment 003</b>", "a second link replaces the first");
  assert.ok(draw([], true).listeners > 0, "a parity build listens for the next link");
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
  assert.equal(draw(["goserve-kitchen://parity?screen=constructor"], true).html, "<i>app</i>", "nor a screen");
});

test("parity: a shipped build ignores the link", () => {
  assert.equal(PARITY_STILL, false, "this run is not a parity build");
  assert.deepEqual(draw([link("v3-002-d")], undefined, [link("v3-003-d")]), { html: "<i>app</i>", reads: 0, listeners: 0 });
});

test("parity: every customer moment is drawn with no phone bar insets", () => {
  // test-setup's stand-in has no insets context: give it one, and a hook that reads it, before the moments load
  const Module = require("node:module");
  const Insets = React.createContext<unknown>(null);
  const useSafeAreaInsets = () => React.useContext(Insets) ?? { top: 44, right: 0, bottom: 34, left: 0 };
  const real = Module.prototype.require;
  Module.prototype.require = function (this: unknown, id: string) {
    const got = real.apply(this, arguments);
    return id === "react-native-safe-area-context" ? { ...got, SafeAreaInsetsContext: Insets, useSafeAreaInsets } : got;
  };
  try {
    const { MOMENTS } = require("../../../apps/customer/src/locked/moments");
    const Probe = () => <i>{JSON.stringify(useSafeAreaInsets())}</i>;
    assert.ok(Object.keys(MOMENTS).length >= 2);
    for (const name of Object.keys(MOMENTS)) {
      const host = MOMENTS[name]();
      assert.equal(host.type, Insets.Provider, name);
      assert.equal(renderToStaticMarkup(React.cloneElement(host, undefined, <Probe />)), "<i>{&quot;top&quot;:0,&quot;right&quot;:0,&quot;bottom&quot;:0,&quot;left&quot;:0}</i>", name);
    }
    for (const name of ["v3-nonet-d", "v3-nonet-n"]) assert.ok(renderToStaticMarkup(React.createElement(MOMENTS[name])).includes("Could not connect to the internet."), name);
  } finally { Module.prototype.require = real; }
});
