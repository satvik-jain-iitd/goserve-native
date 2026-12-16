// 11-S23: the menu check list for the admin Menu screen (rows like AdminNumbers, QA's pick 12 Dec).
import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { formatRupees as R } from "@goserve/shared-utils";
import { MenuCheckList, menuVerdictWords, type MenuCheckListRow } from "./MenuCheckList";

const row = (o: Partial<MenuCheckListRow>): MenuCheckListRow => ({
  dishId: "d-dal", name: "Dal Tadka", kind: "star", plates: 40, score: 4.5, keptPerPlate: 6000, say: "keep", ...o,
});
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

const text = (h: string) => h.replace(/(<[^>]+>)+/g, "|");
const nine = [
  row({ dishId: "a", name: "Butter Chicken", plates: 182, say: "keep" }),
  row({ dishId: "b", name: "Dal Makhani", kind: "workhorse", plates: 140, score: 4.2, keptPerPlate: 4000, say: "try_price", tryPricePaise: 22000 }),
  row({ dishId: "c", name: "Paneer Tikka", kind: "puzzle", plates: 38, say: "show_it_more" }),
  row({ dishId: "d", name: "Veg Biryani", kind: "weak", plates: 61, score: 2.9, say: "fix_the_food" }),
  row({ dishId: "e", name: "Aloo Gobi", kind: "weak", plates: 20, say: "think_of_dropping" }),
  row({ dishId: "f", name: "Butter Roti", kind: "too_few", plates: 6, score: null, keptPerPlate: null, say: "wait" }),
  row({ dishId: "g", name: "Gulab Jamun", kind: "no_cost", plates: 44, keptPerPlate: null, say: "wait" }),
];

test("frame C: three groups in order, each with its count, rows by plates inside", () => {
  const h = html(nine);
  const t = text(h);
  const at = ["Needs a look", "Fine as it is", "Not enough to say yet"].map((g) => t.indexOf(`|${g} |`));
  assert.ok(at.every((i) => i >= 0) && at[0] < at[1] && at[1] < at[2], String(at));
  assert.ok(t.includes("|Needs a look |4|") && t.includes("|Fine as it is |1|") && t.includes("|Not enough to say yet |2|"), t);
  const order = ["Dal Makhani", "Veg Biryani", "Paneer Tikka", "Aloo Gobi", "Butter Chicken", "Gulab Jamun", "Butter Roti"].map((n) => t.indexOf(`|${n}|`));
  assert.ok(order.every((i, k) => i >= 0 && (k === 0 || order[k - 1] < i)), String(order));
  assert.ok(!t.includes("|Menu check|"), "no single title");
});

test("frame C: a group with no rows is hidden", () => {
  const t = text(html([nine[0], nine[5]]));
  assert.ok(!t.includes("Needs a look"));
  assert.ok(t.includes("|Fine as it is |1|") && t.includes("|Not enough to say yet |1|"));
});

test("frame C: the action sits on the right, words only, not in the mono line", () => {
  const h = html(nine);
  const t = text(h);
  for (const [name, facts, act] of [
    ["Butter Chicken", "Star · 4.5 · " + R(6000) + " kept", "Keep"],
    ["Dal Makhani", "Workhorse · 4.2 · " + R(4000) + " kept", "Try " + R(22000)],
    ["Paneer Tikka", "Puzzle · 4.5 · " + R(6000) + " kept", "Show it more"],
    ["Veg Biryani", "Weak · 2.9 · " + R(6000) + " kept", "Fix the food"],
    ["Aloo Gobi", "Weak · 4.5 · " + R(6000) + " kept", "Think of dropping"],
    ["Butter Roti", "Only 6 plates in 28 days", "Wait"],
    ["Gulab Jamun", "Cost not set", "Set the cost"],
  ]) assert.ok(t.includes(`|${name}|${facts}|${act}|`), `${name}: ${t}`);
  assert.ok(!/role="button"|onPress|<button/.test(h), "words only, no button");
});

test("frame C: the price line stays under the facts", () => {
  const t = text(html([row({ say: "try_price", tryPricePaise: 9000, price: "Before and after: fell" })]));
  assert.ok(t.includes(`|Dal Tadka|Star · 4.5 · ${R(6000)} kept|Before and after: fell|Try ${R(9000)}|`), t);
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
