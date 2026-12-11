// 5-S20: a dish's cook card, typed in a sheet of its own (QA's pick 12 Dec). The save is a prop; nothing is saved live by default.
import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { CookCard } from "@goserve/brain";
import { CookCardFields, cookCardTextOf, saveCookCardText } from "./CookCardFields";

const dish = { id: "d-dal", name: "Dal Tadka" };
const dal: CookCard = { dishId: "d-dal", dishName: "Dal Tadka", mode: "batch", portionsPerBatch: 20, smallestBatch: 10, cookMin: 40, holdMin: 120 };
const noSave = async () => null;
const spy = () => { const calls: CookCard[] = []; return { calls, onSave: async (c: CookCard) => { calls.push(c); return null; } }; };

test("a saved Dal Tadka card shows batch, 20, 10, 40, 120", () => {
  const h = renderToStaticMarkup(<CookCardFields dish={dish} card={dal} onSave={noSave} />);
  assert.match(h, /aria-checked="true"[^>]*>(<[^>]+>)*Batch</, "Batch is the picked part of the bar");
  for (const v of ["20", "10", "40", "120"]) assert.ok(h.includes(`value="${v}"`), v);
  for (const w of ["Plates a batch", "Smallest batch", "Cook time (min)", "Hold time (min)", "Save"]) assert.ok(h.includes(w), w);
});

test("no card yet: batch picked and every field empty", () => {
  assert.deepEqual(cookCardTextOf(null), { mode: "batch", portionsPerBatch: "", smallestBatch: "", cookMin: "", holdMin: "" });
});

test("0 in portions a batch: the problem sits at that field and onSave is not called", async () => {
  const s = spy();
  const out = await saveCookCardText(dish, { ...cookCardTextOf(dal), portionsPerBatch: "0" }, s.onSave);
  assert.deepEqual(out, { problems: { portionsPerBatch: "Must be 1 or more" }, error: null });
  assert.equal(s.calls.length, 0);
  const h = renderToStaticMarkup(<CookCardFields dish={dish} card={dal} onSave={s.onSave} start={{ text: { ...cookCardTextOf(dal), portionsPerBatch: "0" }, problems: out.problems }} />);
  const at = h.indexOf("Must be 1 or more");
  assert.ok(at > h.indexOf('value="0"') && at < h.indexOf("Smallest batch"), "under the Plates a batch box, before the next field");
});

test("a good card calls onSave once with the five values", async () => {
  const s = spy();
  const out = await saveCookCardText(dish, cookCardTextOf(dal), s.onSave);
  assert.deepEqual(out, { problems: {}, error: null });
  assert.deepEqual(s.calls, [dal]);
});

test("a to order card needs no numbers and sends none", async () => {
  const s = spy();
  await saveCookCardText(dish, { ...cookCardTextOf(dal), mode: "to_order" }, s.onSave);
  assert.deepEqual(s.calls, [{ ...dal, mode: "to_order", portionsPerBatch: null, smallestBatch: null, cookMin: null, holdMin: null }]);
  const h = renderToStaticMarkup(<CookCardFields dish={dish} card={{ ...dal, mode: "to_order" }} onSave={noSave} />);
  assert.ok(!h.includes("Plates a batch"), "no number boxes for a to order dish");
});

test("a failed save is one line, and no field is marked", async () => {
  const out = await saveCookCardText(dish, cookCardTextOf(dal), async () => "Could not save. Try again.");
  assert.deepEqual(out, { problems: {}, error: "Could not save. Try again." });
});

test("a held-time problem lands at Hold time; an empty box is missing", async () => {
  const out = await saveCookCardText(dish, { ...cookCardTextOf(dal), holdMin: "0", cookMin: "" }, noSave);
  assert.deepEqual(out.problems, { cookMin: "Is missing" });
  const held = await saveCookCardText(dish, { ...cookCardTextOf(dal), holdMin: "0" }, noSave);
  assert.deepEqual(held.problems, { holdMin: "A dish that cannot be held is a to order dish" });
});

test("the words under a box are plain: no code names", async () => {
  const s = spy();
  const out = await saveCookCardText(dish, { ...cookCardTextOf(dal), portionsPerBatch: "10", smallestBatch: "12" }, s.onSave);
  assert.deepEqual(out.problems, { smallestBatch: "Cannot be more than plates a batch" });
  for (const w of Object.values(out.problems)) assert.doesNotMatch(String(w), /[a-z][A-Z]/, "no camelCase field name");
});
