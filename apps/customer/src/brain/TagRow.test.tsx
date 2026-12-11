// A5-S16: the tag rows under a low score (QA's pick, 12 Dec: full-width rows, tap to pick many, skippable).
import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { RATING_ASK_PARAMS as P, RATING_TAGS } from "@goserve/brain";
import { TagRow, nextTags } from "./TagRow";

const draw = (score: number | null, picked: string[] = [], field: "food" | "rider" = "food") =>
  renderToStaticMarkup(<TagRow field={field} score={score} picked={picked} onToggle={() => {}} />);
const picked = (html: string) => (html.match(/aria-selected="true"/g) ?? []).length;

test("a low score shows the 7 food tags, none picked", () => {
  const html = draw(2);
  for (const t of RATING_TAGS.food) assert.ok(html.includes(`>${t.label}<`), t.label);
  assert.equal((html.match(/role="checkbox"/g) ?? []).length, 7);
  assert.equal(picked(html), 0);
});

test("the rider row shows its own 5 tags", () => {
  const html = draw(1, [], "rider");
  for (const t of RATING_TAGS.rider) assert.ok(html.includes(`>${t.label}<`), t.label);
  assert.ok(!html.includes(">Food was cold<"));
});

test("a high score or no score hides the row", () => {
  assert.equal(draw(5, ["cold"]), "");
  assert.equal(draw(4), "");
  assert.equal(draw(null), "");
});

test("a picked tag shows as picked; a second tap unpicks it", () => {
  const html = draw(2, ["cold"]);
  assert.equal(picked(html), 1);
  assert.match(html, /aria-selected="true"[^>]*>(?:(?!<\/button>).)*Food was cold/s);
  assert.deepEqual(nextTags(["cold"], "cold", "food", 2, P), []);
  assert.deepEqual(nextTags(["cold"], "taste", "food", 2, P), ["cold", "taste"]);
});

test("a 4th tag is not sent", () => {
  assert.equal(nextTags(["cold", "taste", "spilled"], "missing_item", "food", 2, P), null);
});
