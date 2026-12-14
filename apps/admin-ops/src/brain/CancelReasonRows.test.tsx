// L2: the admin cancels with a picked reason (rows as the kitchen's DeclineReasonRows), saved after the cancel works.
import "../../../../test-setup";
import React from "react";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { stage } from "../../../../tests/stage";
import { stopReasonsFor, type StopCode } from "@goserve/brain";
import { CANCEL_WORDS, CancelReasonRows, cancelThenSave } from "./CancelReasonRows";

test("the admin's five rows in the list's order, Other last", () => {
  const out = stage(<CancelReasonRows value={null} onPick={() => {}} />).html;
  const labels = stopReasonsFor("admin").map((r) => r.label);
  assert.equal(labels.length, 5);
  let at = 0;
  for (const l of labels) { const i = out.indexOf(`>${l}<`); assert.ok(i > at, l); at = i; }
  assert.equal(labels.at(-1), "Other");
  assert.equal(CANCEL_WORDS.other, undefined, "Other fills nothing");
});

test("the save comes after the cancel, only when it worked, as the admin", async () => {
  const seen: string[] = [];
  const save = async (...a: unknown[]) => { seen.push(`save ${a.join(" ")}`); return true as const; };
  const ok = await cancelThenSave(async () => { seen.push("cancel"); return null; }, "o1", "no_rider", "Sorry", save);
  assert.equal(ok, null);
  assert.deepEqual(seen, ["cancel", "save o1 admin no_rider "]);
  seen.length = 0;
  assert.equal(await cancelThenSave(async () => { seen.push("cancel"); return "Could not cancel the order. Try again."; }, "o1", "no_rider", "", save), "Could not cancel the order. Try again.");
  assert.deepEqual(seen, ["cancel"], "no save on a cancel error");
  await cancelThenSave(async () => null, "o1", "other", "the customer called twice", save);
  assert.equal(seen.at(-1), "save o1 admin other the customer called twice", "only Other carries words");
  seen.length = 0;
  await cancelThenSave(async () => null, "o1", null, "x", save);
  assert.deepEqual(seen, [], "no code (not live): no save");
});

test("a failed or throwing save never reaches the cancel", async () => {
  assert.equal(await cancelThenSave(async () => null, "o1", "customer_asked" as StopCode, "", async () => { throw new Error("offline"); }), null);
});

test("AdminOrders: a pick is asked before the words, and the cancel goes through cancelThenSave", () => {
  const src = fs.readFileSync(path.join(__dirname, "..", "screens", "AdminOrders.tsx"), "utf8");
  const confirm = src.slice(src.indexOf("const confirm"), src.indexOf("const { tokens }"));
  const pick = confirm.indexOf('"Pick a reason for the cancel."'), words = confirm.indexOf('"Give a reason for the cancel."');
  assert.ok(pick > 0 && words > pick, "pick first, then words");
  assert.match(confirm, /cancelThenSave\(/);
  assert.match(confirm, /apiClient\.live \? picked : null/);
  assert.match(src, /<CancelReasonRows value=\{picked\}/);
});
