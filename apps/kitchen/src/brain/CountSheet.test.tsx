// 6-S23: the count sheet (QA's pick, 12 Dec: one row per dish, Save count the main button at the bottom).
import "../../../../test-setup";
import React from "react";
import test from "node:test";
import assert from "node:assert/strict";
import { stage } from "../../../../tests/stage";
import type { WasteLine } from "@goserve/brain";
import { CountSheet, countOrder, saveCount, valuesOf } from "./CountSheet";

const dishes = [{ id: "thali", name: "Paneer Thali" }, { id: "rice", name: "Jeera Rice" }, { id: "dal", name: "Dal Tadka" }];
const sold = { dal: 12 };
const at = { kitchenId: "k1", day: "2026-12-12" };
const dal40: WasteLine = { ...at, slot: "day", dishId: "dal", dishName: "Dal Tadka", cooked: 40, left: 6, went: "thrown", savedAt: "2026-12-12T16:40:00Z" };
const props = { ...at, dishes, sold, last: [] as WasteLine[] | null, carried: {}, onSave: async () => 1 as number | null, onClose: () => {} };

test("sold dishes come first, then by name; every dish has a row", () => {
  assert.deepEqual(countOrder(dishes, sold).map((d) => d.name), ["Dal Tadka", "Jeera Rice", "Paneer Thali"]);
  const out = stage(<CountSheet {...props} />).html;
  const i = (w: string) => out.indexOf(`>${w}<`);
  assert.ok(i("Dal Tadka") > 0 && i("Dal Tadka") < i("Jeera Rice") && i("Jeera Rice") < i("Paneer Thali"));
});

test("save sends filled rows only, and says how many", async () => {
  const got: WasteLine[][] = [];
  const values = { ...valuesOf(dishes, null), dal: { cooked: "40", left: "6", went: "thrown" as const } };
  const r = await saveCount({ ...at, dishes, values, carried: {} }, async (l) => { got.push(l); return l.length; });
  assert.deepEqual(got, [[{ ...at, slot: "day", dishId: "dal", dishName: "Dal Tadka", cooked: 40, left: 6, went: "thrown" }]]);
  assert.deepEqual(r, { problems: {}, said: "Saved 1 dish" });
  assert.equal((await saveCount({ ...at, dishes, values, carried: {} }, async () => null)).said, "Could not save. Try again.");
});

test("a row with a problem stops the save and shows on that row", async () => {
  let called = false;
  const values = { ...valuesOf(dishes, null), dal: { cooked: "40", left: "46", went: null } };
  const r = await saveCount({ ...at, dishes, values, carried: {} }, async () => { called = true; return 1; });
  assert.equal(called, false);
  assert.deepEqual(r, { problems: { dal: "Left cannot be more than cooked." }, said: null });
  const out = stage(<CountSheet {...props} start={{ values, problems: r.problems }} />).html;
  assert.match(out, /role="alert"[^>]*>Left cannot be more than cooked\.</);
});

test("the last count shows again in the fields", () => {
  assert.deepEqual(valuesOf(dishes, [dal40]).dal, { cooked: "40", left: "6", went: "thrown" });
  const out = stage(<CountSheet {...props} last={[dal40]} />).html;
  assert.match(out, /aria-label="Cooked Dal Tadka"[^>]*value="40"/);
  assert.match(out, /aria-label="Left Dal Tadka"[^>]*value="6"/);
});

test("the button has no number", () => {
  const out = stage(<CountSheet {...props} />).html;
  assert.match(out, />Save count</);
  assert.doesNotMatch(out, /Save count \d|\d Save count/);
});

test("N-09 (CR-0024): the count rows sit in the sheet's own scroll cue, above Save count", () => {
  const out = stage(<CountSheet {...props} />).html;
  const cue = out.indexOf('data-testid="count-cue"');
  assert.ok(cue > 0 && cue < out.indexOf(">Dal Tadka<") && out.indexOf(">Dal Tadka<") < out.indexOf("Save count"));
});
