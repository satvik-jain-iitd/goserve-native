// A2-S20: the kitchen declines with a pick that fills the words (QA's pick, 12 Dec: five rows; the words box stays).
import "../../../../test-setup";
import React from "react";
import test from "node:test";
import assert from "node:assert/strict";
import { stage } from "../../../../tests/stage";
import { stopReasonsFor } from "@goserve/brain";
import { Order } from "@goserve/domain-models";
import { DECLINE_WORDS, DeclineReasonRows, declineThenSave } from "./DeclineReasonRows";
import { OrderSheet, MIN_REASON } from "../screens/OrderSheet";

test("five rows in the list's order, none picked", () => {
  const out = stage(<DeclineReasonRows value={null} onPick={() => {}} />).html;
  const labels = stopReasonsFor("kitchen").map((r) => r.label);
  assert.equal(labels.length, 5);
  let at = 0;
  for (const l of labels) { const i = out.indexOf(`>${l}<`); assert.ok(i > at, l); at = i; }
  assert.equal(out.match(/width:12px;height:12px/g), null, "no radio has its dot");
});

test("a pick fills the words; every word is long enough; Other leaves the box empty", () => {
  const got: [string, string][] = [];
  const s = stage(<DeclineReasonRows value={null} onPick={(c, w) => got.push([c, w])} />);
  s.press("why-dish_finished"); s.press("why-other");
  assert.deepEqual(got, [["dish_finished", "Sorry, a dish in your order is finished today."], ["other", ""]]);
  for (const [code, w] of Object.entries(DECLINE_WORDS)) assert.ok(w!.length >= MIN_REASON, code);
  assert.equal(stage(<DeclineReasonRows value="dish_finished" onPick={() => {}} />).html.match(/width:12px;height:12px/g)?.length, 1, "one dot");
});

test("the save comes after the decline, and only when it worked", async () => {
  const seen: string[] = [];
  const save = async (...a: unknown[]) => { seen.push(`save ${JSON.stringify(a)}`); return true as const; };
  const ok = await declineThenSave(async () => { seen.push("decline"); return null; }, "o1", "dish_finished", "Sorry, a dish in your order is finished today.", save);
  assert.equal(ok, null);
  assert.deepEqual(seen.splice(0), ["decline", 'save ["o1","kitchen","dish_finished",null]']);
  assert.equal(await declineThenSave(async () => "Refused", "o1", "dish_finished", "x", save), "Refused");
  await declineThenSave(async () => null, "o1", null, "typed words of my own here", save);
  assert.deepEqual(seen, [], "no pick, no save");
  await declineThenSave(async () => null, "o1", "other", "The gas ran out just now, sorry.", save);
  assert.deepEqual(seen, ['save ["o1","kitchen","other","The gas ran out just now, sorry."]']);
});

const order = { id: "o1", displayId: "GS-401", items: [{ id: "l1", name: "Veg Thali", quantity: 2 }], createdAt: new Date().toISOString(), status: "confirmed" } as unknown as Order;
const sheet = (p: Partial<React.ComponentProps<typeof OrderSheet>>) =>
  stage(<OrderSheet order={order} visible onAccept={() => {}} onDecline={async () => null} onClose={() => {}} {...p} />);

test("the decline step: rows only with reasonRows; the red button sleeps until the words are long enough", () => {
  const plain = sheet({ start: { deciding: true } }).html;
  assert.doesNotMatch(plain, /A dish is finished/, "left out: the step is as today");
  const rows = sheet({ reasonRows: true, start: { deciding: true } });
  assert.match(rows.html, />A dish is finished</);
  assert.equal(rows.off("decline-confirm"), true);
  const picked = sheet({ reasonRows: true, start: { deciding: true, picked: "dish_finished", reason: DECLINE_WORDS.dish_finished } });
  assert.equal(picked.off("decline-confirm"), false);
  assert.match(picked.html, /Sorry, a dish in your order is finished today\./);
  assert.equal(sheet({ reasonRows: true, start: { deciding: true, picked: "dish_finished", reason: "Sorry" } }).off("decline-confirm"), true, "cut short: asleep");
});

// W6: the kitchen screen hands reasonRows to its order sheet (App passes apiClient.live). The sheet is swapped for a spy in the
// module cache before KitchenScreen is first loaded (as KitchenScreen.test.tsx does for Modal).
test("W6: the kitchen screen passes reasonRows to the order sheet; left out, the step is as today", () => {
  const sheetPath = require.resolve("../screens/OrderSheet");
  const real = require(sheetPath);
  const seen: unknown[] = [];
  require.cache[sheetPath]!.exports = { ...real, OrderSheet: (p: { reasonRows?: boolean }) => (seen.push(p.reasonRows), null) };
  try {
    const { KitchenScreen } = require("../screens/KitchenScreen") as typeof import("../screens/KitchenScreen");
    const gate = { kitchenId: "k1", name: "K", open: true, opensAt: null, closesAt: null, lat: null, lng: null, email: null, flipOpen: async () => {}, retry: () => {}, signOut: () => {} };
    stage(<KitchenScreen gate={gate} initialOrders={[]} reasonRows />);
    stage(<KitchenScreen gate={gate} initialOrders={[]} />);
    assert.deepEqual(seen, [true, false]);
  } finally {
    require.cache[sheetPath]!.exports = real;
  }
});
