import { test } from "node:test";
import assert from "node:assert/strict";
import { menuRowText, type MenuRowView } from "./menuRowText";

const row = (p: Partial<MenuRowView>): MenuRowView => ({ kind: "star", plates: 80, score: 4.4, keptPerPlate: 5200, say: "keep", ...p });

test("a workhorse row", () => {
  assert.equal(menuRowText(row({ kind: "workhorse", say: "try_price", tryPricePaise: 13000 }), 28), "Workhorse · 4.4 · Rs 52 kept · Try Rs 130");
});

test("a thin dish row", () => {
  assert.equal(menuRowText(row({ kind: "too_few", plates: 12 }), 28), "Only 12 plates in 28 days");
});

test("a dish with no cost", () => {
  assert.equal(menuRowText(row({ kind: "no_cost", keptPerPlate: null }), 28), "Cost not set");
});

test("no score is No rating", () => {
  assert.equal(menuRowText(row({ score: null, keptPerPlate: 4200 }), 28), "Star · No rating · Rs 42 kept · Keep");
});

test("the score is said to one place and every say word is set", () => {
  const says: [string, string][] = [["show_it_more", "Show it more"], ["think_of_dropping", "Think of dropping"], ["fix_the_food", "Fix the food"], ["wait", "Wait"]];
  for (const [say, words] of says) assert.equal(menuRowText(row({ kind: "puzzle", score: 3.96, say }), 28), `Puzzle · 4.0 · Rs 52 kept · ${words}`);
});

test("try_price with no price never shows a made-up number", () => {
  assert.equal(menuRowText(row({ kind: "weak", say: "try_price" }), 28), "Weak · 4.4 · Rs 52 kept");
});
