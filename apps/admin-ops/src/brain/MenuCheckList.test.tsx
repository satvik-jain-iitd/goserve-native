// 11-S23: the menu check list for the admin Menu screen (rows like AdminNumbers, QA's pick 12 Dec).
import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MenuCheckList, menuVerdictWords, type MenuCheckListRow } from "./MenuCheckList";
import { menuRowText } from "./menuRowText";

const row = (o: Partial<MenuCheckListRow>): MenuCheckListRow => ({
  dishId: "d-dal", name: "Dal Tadka", kind: "star", plates: 40, score: 4.5, keptPerPlate: 6000, say: "keep", ...o,
});
const rows = [
  row({ dishId: "d-rice", name: "Jeera Rice", kind: "workhorse", plates: 25, score: 3.9, keptPerPlate: 2000, say: "show_it_more" }),
  row({}),
  row({ dishId: "d-roll", name: "Paneer Roll", kind: "too_few", plates: 3, score: null, keptPerPlate: null, say: "wait" }),
];
const html = (r: MenuCheckListRow[] | null) => renderToStaticMarkup(<MenuCheckList rows={r} windowDays={28} />);

test("null is one quiet line", () => {
  const h = html(null);
  assert.ok(h.includes(">No menu check yet<"));
  assert.ok(!h.includes("Menu check<"), "no title");
  assert.equal(h.replace(/<[^>]+>/g, ""), "No menu check yet");
});

test("no rows is the same quiet line", () => {
  assert.equal(html([]).replace(/<[^>]+>/g, ""), "No menu check yet");
});

test("rows by plates, most first, with menuRowText's words", () => {
  const h = html(rows);
  assert.ok(h.includes(">Menu check<"), "the h2 title");
  const at = ["Dal Tadka", "Jeera Rice", "Paneer Roll"].map((n) => h.indexOf(`>${n}<`));
  assert.ok(at.every((i) => i >= 0) && at[0] < at[1] && at[1] < at[2], String(at));
  for (const r of rows) assert.ok(h.includes(`>${menuRowText(r, 28)}<`), menuRowText(r, 28));
  assert.ok(h.includes(">Only 3 plates in 28 days<"));
  assert.ok(!h.includes("Before and after") && !h.includes("Too soon"));
});

test("a price verdict shows on its row", () => {
  const h = html([row({ price: "Before and after: fell" }), row({ dishId: "d2", name: "Jeera Rice", plates: 2, price: "Too soon" })]);
  assert.ok(h.includes(">Before and after: fell<"));
  assert.ok(h.includes(">Too soon<"));
});

test("verdict words for the screen hook", () => {
  assert.equal(menuVerdictWords("fell"), "Before and after: fell");
  assert.equal(menuVerdictWords("rose"), "Before and after: rose");
  assert.equal(menuVerdictWords("about_same"), "Before and after: about the same");
  assert.equal(menuVerdictWords("too_soon"), "Too soon");
  assert.equal(menuVerdictWords(null), undefined);
});
