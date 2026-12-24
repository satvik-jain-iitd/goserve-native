// P-04 and P-04b: the small pieces of the answer (card P 2.11; CR-0149; drawings mm-002e-d, mm-005e-d, v3-004-wait, v3-007-d).
// The tests read the drawn parts, not only the table of numbers.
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

test("the line's type and room, Day and Night", () => {
  assert.deepEqual(day.line, { fontFamily: "AnekLatin_600SemiBold", fontSize: 15, lineHeight: 20, includeFontPadding: false, color: "#263528", textAlign: "center", marginVertical: 10 });
  assert.equal(answerLayout(ink("night")).line.color, "#e8ecf5");
  assert.equal(answerLayout(ink("night")).wrong.color, "#ffc4ac");
});

const style = (el: React.ReactElement) => draw(el).match(/style="([^"]*)"/)![1];
/** The drawn room above and under, whatever their order in the style. */
const room = (el: React.ReactElement) => ["top", "bottom"].map((side) => style(el).match(new RegExp(`margin-${side}:(\\d+)px`))?.[1]).join(" ");

test("the drawn line: plain ink with 10 above and under; wrong is walnut; first and news change only the room", () => {
  assert.ok(style(<AskLine>No network.</AskLine>).includes("color:rgba(38,53,40,1.00)"));
  assert.ok(style(<AskLine wrong>Wrong code.</AskLine>).includes("color:rgba(122,59,32,1.00)"));
  assert.deepEqual([<AskLine>x</AskLine>, <AskLine first>x</AskLine>, <AskLine news>x</AskLine>, <AskLine polite>x</AskLine>].map(room), ["10 10", "0 10", "0 8", "10 10"]);
});

test("a line is an alert at once unless polite; news alone is still an alert; no words, no line", () => {
  for (const el of [<AskLine>No network.</AskLine>, <AskLine wrong>Wrong code.</AskLine>, <AskLine news>No internet.</AskLine>]) {
    const html = draw(el);
    assert.ok(html.includes('role="alert"') && html.includes('aria-live="assertive"'), html);
  }
  for (const el of [<AskLine polite>We do not reach there.</AskLine>, <AskLine polite news>Sent.</AskLine>]) {
    const html = draw(el);
    assert.ok(!html.includes('role="alert"') && html.includes('aria-live="polite"'), html);
  }
  for (const el of [<AskLine />, <AskLine>{""}</AskLine>]) assert.equal(draw(el), "");
});

/** The tree AskSmall draws, so that the test can reach the drawn link's own props. */
const tree = (props: Parameters<typeof AskSmall>[0]) => {
  let got: React.ReactElement | null = null;
  const Grab = () => { got = AskSmall(props) as React.ReactElement; return got; };
  const html = draw(<Grab />);
  return { html, pieces: (got! as React.ReactElement<{ children: React.ReactElement[] }>).props.children };
};

test("the small line: words and a link in one centred row, in order; the link's own look and touch", () => {
  assert.deepEqual(day.small, { fontFamily: "AnekLatin_400Regular", fontSize: 13, lineHeight: 18, includeFontPadding: false, color: "#46524a", textAlign: "center" });
  assert.equal(answerLayout(ink("night")).small.color, "#a9b3c9");
  let presses = 0;
  const { html, pieces } = tree({ parts: ["a ", { word: "Terms", onPress: () => { presses++; } }, " b"] });
  const order = [">a <", ">Terms<", "> b<"].map((w) => html.indexOf(w));
  assert.ok(order.every((n) => n >= 0), html);
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
  const row = html.match(/style="([^"]*)"/)![1];
  assert.ok(row.includes("flex-direction:row") && row.includes("flex-wrap:wrap") && row.includes("justify-content:center") && row.includes("align-items:center") && row.includes("margin-bottom:14px"), row);
  assert.equal((html.match(/role="link"/g) ?? []).length, 1);
  const linkBox = html.match(/role="link"[^>]*style="([^"]*)"/)![1];
  assert.ok(["height:48px", "margin-top:-15px", "margin-bottom:-15px"].every((p) => linkBox.includes(p)), linkBox);
  const word = html.match(/style="([^"]*)"[^>]*>Terms</)![1];
  assert.ok(word.includes("color:rgba(38,53,40,1.00)") && word.includes("text-decoration-line:underline") && word.includes("font-size:13px"), word);
  const link = pieces[1] as React.ReactElement<{ onPress: () => void; hitSlop: { left: number; right: number }; accessibilityLabel: string }>;
  assert.deepEqual([link.props.hitSlop, link.props.accessibilityLabel], [{ left: 8, right: 8 }, "Terms"]);
  link.props.onPress();
  assert.equal(presses, 1);
  assert.ok(!draw(<AskSmall parts={["only words"]} />).includes("tabindex"), "no control");
});

test("on the welcome the small line is 14 / 18", () => {
  const { html } = tree({ parts: ["x ", { word: "Terms", onPress: () => {} }], welcome: true });
  assert.equal((html.match(/font-size:14px;line-height:18px/g) ?? []).length, 2, html);
  assert.ok(draw(<AskSmall parts={["x"]} />).includes("font-size:13px;line-height:18px"));
});

test("the gap, the zone and the room keep their places", () => {
  assert.ok(style(<AskGap />).includes("height:14px"));
  assert.ok(style(<AskGap wide />).includes("height:24px"));
  assert.ok(style(<AskRoom />).includes("height:56px"));
  const zone = style(<AskZone><b>wait</b></AskZone>);
  assert.ok(zone.includes("height:52px") && zone.includes("justify-content:center") && zone.includes("align-items:center"), zone);
  assert.deepEqual([room(<AskZone><b>wait</b></AskZone>), room(<AskZone afterLine />)], ["14 14", "0 14"]);
  assert.ok(draw(<AskZone testID="zone"><b>wait</b></AskZone>).includes("<b>wait</b>"));
});
