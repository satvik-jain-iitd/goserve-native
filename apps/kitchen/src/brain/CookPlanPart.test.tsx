// 5-S27: the part that draws the cook plan rows (QA's pick, 12 Dec, the same pick as 5-S19).
import "../../../../test-setup";
import React from "react";
import test from "node:test";
import assert from "node:assert/strict";
import { stage } from "../../../../tests/stage";
import type { CookLine, CookPlanChose } from "@goserve/brain";
import { cookPlanRowsOf } from "./cookPlanRows";
import { CookPlanRows } from "./CookPlanPart";

const at = (hm: string) => new Date(`2026-12-12T${hm}:00+05:30`).toISOString();
const line = (startBy: string, portions: number, batches: number[], dishName: string): CookLine =>
  ({ dishId: dishName, dishName, portions, batches, small: false, startBy: at(startBy), readyBy: at(startBy), forecast: portions });
const plan: CookPlanChose = {
  basis: "forecast", limitKnown: true, toOrder: [], noCard: ["Jeera Rice"],
  lines: [line("11:10", 60, [20, 20, 20], "Dal Tadka"), line("11:30", 20, [20], "Paneer Thali")],
  clashes: [{ from: at("11:10"), to: at("11:40"), needs: 3, limit: 2, dishes: ["Dal Tadka", "Paneer Thali"] }],
};
const html = (p: CookPlanChose | null) => stage(<CookPlanRows rows={cookPlanRowsOf(p)} />).html;

test("the sample rows show the dish and its line", () => {
  const out = html(plan);
  assert.match(out, />Cook plan today</);
  assert.match(out, />Dal Tadka</);
  assert.match(out, />Cook 60 · 3 batches · start by 11:10</);
  assert.match(out, />No cook card yet: Jeera Rice\.</);
});

test("a clash row is in full ink with a mark, as an alert", () => {
  const out = html(plan);
  assert.match(out, /role="alert"[^]*>11:10 to 11:40: 3 pots, you have 2\.</);
  assert.equal(out.match(/role="alert"/g)?.length, 1);
});

test("the empty row shows one line only", () => {
  const out = html(null);
  assert.match(out, />No plan today\. Cook as you do\.</);
  assert.equal(out.match(/class="css-text-[^"]*"/g)?.length, 2, "the title and the one line");
});

// W3: the part on the Today tab, at the bottom, so nothing else moves; left out (no read) draws nothing.
import { renderToStaticMarkup } from "react-dom/server";
import { KitchenScreen } from "../screens/KitchenScreen";
import type { KitchenGateState } from "../screens/KitchenGate";
const gate: KitchenGateState = {
  kitchenId: "k1", name: "Patna Central Kitchen", open: true, opensAt: "00:00", closesAt: "23:59",
  lat: 25.612, lng: 85.1215, email: "chef@goserve.in", flipOpen: async () => {}, retry: () => {}, signOut: () => {},
};
test("Today tab: the cook plan sits at the bottom, and nothing else moves", () => {
  const today = (cookPlan?: ReturnType<typeof cookPlanRowsOf>) =>
    renderToStaticMarkup(<KitchenScreen gate={gate} initialOrders={[]} initialTab="kitchen" cookPlan={cookPlan} />);
  const before = today();
  const rows = cookPlanRowsOf(plan);
  const part = renderToStaticMarkup(<CookPlanRows rows={rows} testID="cook-plan" />);
  const after = today(rows);
  assert.ok(after.indexOf(part) > after.indexOf("Send feedback"), "under Send feedback");
  assert.equal(after.replace(part, ""), before, "every other part is the same");
});
