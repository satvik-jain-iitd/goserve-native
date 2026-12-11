// 6-S22: one dish row of the count sheet (QA's pick, 12 Dec: the four-way pick as full-width rows, rule 4).
import "../../../../test-setup";
import React from "react";
import test from "node:test";
import assert from "node:assert/strict";
import { stage } from "../../../../tests/stage";
import { CountRow, FATE_WORDS } from "./CountRow";

const seen: unknown[] = [];
const base = { dishName: "Dal Tadka", carriedIn: 0, cooked: "", left: "", went: null, onChange: (v: unknown) => seen.push(v), problem: null };
const st = (p: Partial<React.ComponentProps<typeof CountRow>>) => stage(<CountRow {...base} {...p} />);

test("a row has the dish and two number fields", () => {
  const out = st({}).html;
  assert.match(out, />Dal Tadka</);
  assert.match(out, />Cooked</);
  assert.match(out, />Left</);
  assert.equal(out.match(/inputMode="numeric"/g)?.length, 2, "both open the number keyboard");
  assert.doesNotMatch(out, /Thrown away/, "nothing left: no question");
});

test("a left-over asks where it went: four full-width rows; a tap sends the pick", () => {
  const s = st({ cooked: "40", left: "6" });
  for (const w of ["Thrown away", "Staff ate it", "Given away", "Kept for tomorrow"]) assert.ok(s.html.includes(`>${w}<`), w);
  assert.equal(s.html.match(/role="radio"/g)?.length, 4);
  s.press("went-staff_meal");
  assert.deepEqual(seen.pop(), { cooked: "40", left: "6", went: "staff_meal" });
  assert.deepEqual(Object.keys(FATE_WORDS), ["thrown", "staff_meal", "given_away", "kept"]);
});

test("the problem shows under the row", () => {
  assert.match(st({ cooked: "40", left: "46", problem: "Left cannot be more than cooked." }).html, /role="alert"[^>]*>Left cannot be more than cooked\.</);
  assert.doesNotMatch(st({}).html, /role="alert"/);
});

test("carried food is said under the dish name", () => {
  assert.match(st({ carriedIn: 4 }).html, />Kept from yesterday: 4</);
  assert.doesNotMatch(st({}).html, /Kept from yesterday/);
});
