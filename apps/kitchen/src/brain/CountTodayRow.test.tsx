// 6-S24: the count row on Today (QA's pick, 12 Dec: "Count today's leftovers ›" at the end of Today).
import "../../../../test-setup";
import React from "react";
import test from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { stage } from "../../../../tests/stage";
import type { WasteLine } from "@goserve/brain";
import { CountTodayRow } from "./CountTodayRow";
import { KitchenScreen } from "../screens/KitchenScreen";
import type { KitchenGateState } from "../screens/KitchenGate";

const line = (dishId: string, savedAt: string): WasteLine =>
  ({ kitchenId: "k1", day: "2026-12-12", slot: "day", dishId, dishName: dishId, cooked: 10, left: 0, went: null, savedAt });

test("not counted yet", () => {
  const s = stage(<CountTodayRow last={[]} onCount={() => {}} />);
  assert.match(s.html, />Count today&#x27;s leftovers</);
  assert.match(s.html, />Not counted yet</);
});

test("counted: the time of the last save and the dishes", () => {
  let n = 0;
  const nine = Array.from({ length: 9 }, (_, i) => line(`d${i}`, "2026-12-12T16:30:00Z"));
  const s = stage(<CountTodayRow last={[...nine, line("d0", "2026-12-12T16:40:00Z")]} onCount={() => n++} />);
  assert.match(s.html, />Counted at 22:10 · 9 dishes</);
  s.press("count-today"); assert.equal(n, 1);
  assert.match(stage(<CountTodayRow last={[line("d0", "2026-12-12T16:40:00Z")]} onCount={() => {}} />).html, />Counted at 22:10 · 1 dish</);
});

test("no table, no row", () => {
  assert.equal(renderToStaticMarkup(<CountTodayRow last={null} onCount={() => {}} />), "");
});

const gate: KitchenGateState = {
  kitchenId: "k1", name: "Patna Central Kitchen", open: true, opensAt: "00:00", closesAt: "23:59",
  lat: 25.612, lng: 85.1215, email: "chef@goserve.in", flipOpen: async () => {}, retry: () => {}, signOut: () => {},
};
const today = (countLast?: WasteLine[] | null) =>
  renderToStaticMarkup(<KitchenScreen gate={gate} initialOrders={[]} initialTab="kitchen" forecast={null} countLast={countLast} />);

test("Today tab: the row is the last part, under the busy hours, and nothing else moves; null or left out: no row", () => {
  const before = today();
  assert.equal(today(null), before);
  const row = renderToStaticMarkup(<CountTodayRow last={[]} onCount={() => {}} />);
  const after = today([]);
  assert.ok(after.indexOf(row) > after.indexOf("busy hours"), "under 1-S20's part");
  assert.equal(after.replace(row, ""), before, "every other part is the same");
});
