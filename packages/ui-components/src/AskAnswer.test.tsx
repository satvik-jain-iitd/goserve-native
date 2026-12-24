// P-04: the small pieces of the answer (card P 2.11; CR-0149; drawings mm-002e-d, mm-005e-d, v3-004-wait, v3-007-d).
import "../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ink } from "@goserve/design-system";
import { AskGap, AskLine, AskRoom, AskSmall, AskZone, answerLayout } from "./AskAnswer";

const day = answerLayout(ink("day"));
const draw = (el: React.ReactElement) => {
  const error = console.error;
  console.error = () => {};
  try { return renderToStaticMarkup(el); } finally { console.error = error; }
};

test("the line's type and room, Day and Night, wrong, first and news", () => {
  assert.deepEqual(day.line, { fontFamily: "AnekLatin_600SemiBold", fontSize: 15, lineHeight: 20, includeFontPadding: false, color: "#263528", textAlign: "center", marginVertical: 10 });
  assert.equal(answerLayout(ink("night")).line.color, "#e8ecf5");
  assert.equal(day.wrong.color, "#7a3b20");
  assert.equal(answerLayout(ink("night")).wrong.color, "#ffc4ac");
  assert.deepEqual(day.first, { marginTop: 0 });
  assert.deepEqual(day.news, { marginTop: 0, marginBottom: 8 });
});

test("a plain or wrong line is an alert; news and polite are not; no words, no line", () => {
  for (const el of [<AskLine>No network.</AskLine>, <AskLine wrong>Wrong code.</AskLine>]) assert.match(draw(el), /role="alert"/);
  for (const el of [<AskLine news>Sent.</AskLine>, <AskLine polite>We do not reach there.</AskLine>]) {
    const html = draw(el);
    assert.ok(!html.includes('role="alert"'), html);
    assert.match(html, /aria-live="polite"/);
  }
  for (const el of [<AskLine />, <AskLine>{""}</AskLine>]) assert.equal(draw(el), "");
});

test("the small line: words and a link in one centred row, in order; with no link no control", () => {
  assert.deepEqual(day.small, { fontFamily: "AnekLatin_400Regular", fontSize: 13, lineHeight: 18, includeFontPadding: false, color: "#46524a" });
  assert.equal(answerLayout(ink("night")).small.color, "#a9b3c9");
  assert.deepEqual([day.smallRow.flexDirection, day.smallRow.flexWrap, day.smallRow.justifyContent, day.smallRow.marginBottom], ["row", "wrap", "center", 14]);
  assert.deepEqual([day.link.height, day.linkWord.color, day.linkWord.textDecorationLine], [48, "#263528", "underline"]);
  let presses = 0;
  const parts = ["a ", { word: "Terms", onPress: () => { presses++; } }, " b"];
  const html = draw(<AskSmall parts={parts} />);
  const order = [">a <", ">Terms<", "> b<"].map((w) => html.indexOf(w));
  assert.ok(order.every((n) => n >= 0), html);
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
  assert.equal((html.match(/role="link"/g) ?? []).length, 1);
  assert.ok(!draw(<AskSmall parts={["only words"]} />).includes("tabindex"), "no control");
  (parts[1] as { onPress: () => void }).onPress();
  assert.equal(presses, 1);
});

test("the gap, the zone and the room keep their places", () => {
  assert.deepEqual([day.gap.height, day.wide.height, day.room.height], [14, 24, 56]);
  assert.deepEqual(day.zone, { height: 52, marginVertical: 14, justifyContent: "center", alignItems: "center" });
  assert.deepEqual(day.afterLine, { marginTop: 0 });
  assert.ok(draw(<AskZone testID="zone"><b>wait</b></AskZone>).includes("<b>wait</b>"));
  assert.ok(draw(<><AskGap /><AskGap wide /><AskRoom /></>).length > 0);
});
