import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { PackShareRows, type PackShareRow } from "./PackShareRows";

const html = (rows: PackShareRow[] | null) => renderToStaticMarkup(<PackShareRows rows={rows} />);
const hsr: PackShareRow = { kitchenId: "k-hsr", kitchenName: "HSR", share: { handed: 10, withPhoto: 7, skipped: 3, none: 0, share: 0.7 } };

test("one row per kitchen with its line", () => {
  const h = html([hsr, { kitchenId: "k-ind", kitchenName: "Indiranagar", share: { handed: 4, withPhoto: 4, skipped: 0, none: 0, share: 1 } }]);
  assert.ok(h.includes("Packed bag photo"));
  assert.ok(h.includes("HSR") && h.includes("7 of 10 handed-over orders had a fresh photo. 3 skipped."));
  assert.ok(h.indexOf("HSR") < h.indexOf("Indiranagar"));
  assert.ok(h.includes("4 of 4 handed-over orders had a fresh photo."));
  assert.ok(!h.includes("k-hsr"), "no ids on screen");
});

test("no table shows Not recorded yet", () => {
  const h = html([{ ...hsr, share: null }]);
  assert.ok(h.includes("HSR") && h.includes("Not recorded yet"));
  assert.ok(!h.includes("0 of"), "a failed read is never shown as 0");
});

test("no kitchen says so; a failed read draws nothing", () => {
  assert.ok(html([]).includes("No kitchen to show"));
  assert.equal(html(null), "");
});
