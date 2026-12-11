// 1-S20: tomorrow's busy hours on the kitchen Today tab (the owner's frame A, 12 Dec).
import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { ForecastChose } from "@goserve/brain";
import { ForecastStrip, forecastRowsOf } from "./ForecastStrip";
import { KitchenScreen } from "../screens/KitchenScreen";
import type { KitchenGateState } from "../screens/KitchenGate";

const mid = (m: number, lo: number, hi: number): ForecastChose => ({ mid: m, lo, hi, days: 4, used: [], left: [] });
const guesses = [
  { slot: "2026-12-13T20", chose: mid(30, 24, 35) },
  { slot: "2026-12-13T13", chose: mid(20.6, 18.2, 25.5) },
];

test("each guess becomes one row: the hour, about N, the range; earliest first", () => {
  assert.deepEqual(forecastRowsOf(guesses), [
    { hour: "1 pm", about: "about 21", range: "18 to 26" },
    { hour: "8 pm", about: "about 30", range: "24 to 35" },
  ]);
});

test("the clock words: noon, midnight, morning", () => {
  const at = (h: string) => forecastRowsOf([{ slot: `2026-12-13T${h}`, chose: mid(5, 4, 6) }])[0].hour;
  assert.deepEqual([at("12"), at("00"), at("09")], ["12 pm", "12 am", "9 am"]);
});

test("an hour with no average yet gives no row", () => {
  assert.deepEqual(forecastRowsOf([{ slot: "2026-12-13T13", chose: { none: "not_enough_days", lastWeek: 7 } }]), []);
});

test("the strip shows the title and each hour with its number and range", () => {
  const out = renderToStaticMarkup(<ForecastStrip rows={forecastRowsOf(guesses)} />);
  assert.match(out, /Tomorrow&#x27;s busy hours/);
  for (const w of ["1 pm", "about 21", "18 to 26", "8 pm", "about 30", "24 to 35"]) assert.ok(out.includes(`>${w}<`), w);
  assert.doesNotMatch(out, /No forecast yet/);
});

test("no guess for tomorrow: one row says No forecast yet.", () => {
  for (const rows of [null, []]) {
    const out = renderToStaticMarkup(<ForecastStrip rows={rows} />);
    assert.match(out, /Tomorrow&#x27;s busy hours/);
    assert.match(out, />No forecast yet\.</);
  }
});

const gate: KitchenGateState = {
  kitchenId: "k1", name: "Patna Central Kitchen", open: true, opensAt: "00:00", closesAt: "23:59",
  lat: 25.612, lng: 85.1215, email: "chef@goserve.in", flipOpen: async () => {}, retry: () => {}, signOut: () => {},
};
const today = (forecast?: Parameters<typeof ForecastStrip>[0]["rows"]) =>
  renderToStaticMarkup(<KitchenScreen gate={gate} initialOrders={[]} initialTab="kitchen" forecast={forecast} />);

test("Today tab: the strip sits at the bottom, under Send feedback, and nothing else moves", () => {
  const before = today();
  assert.doesNotMatch(before, /busy hours/, "no forecast passed: the tab is as it was");
  for (const rows of [forecastRowsOf(guesses), null]) {
    const after = today(rows);
    const strip = renderToStaticMarkup(<ForecastStrip rows={rows} />);
    assert.ok(after.includes(strip), "the strip is drawn whole");
    assert.ok(after.indexOf(strip) > after.indexOf("Send feedback"), "under Send feedback");
    assert.equal(after.replace(strip, ""), before, "every other part is the same");
  }
});
