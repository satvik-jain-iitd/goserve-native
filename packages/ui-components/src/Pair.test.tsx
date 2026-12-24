// P-12: the joined bar at rest (card P 2.5; drawings zp-017a-d, v3-002-three, v3-004-after).
import "../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ink } from "@goserve/design-system";
import { Pair, PairPart, pairLayout, partLook, type Part } from "./Pair";

const day = ink("day"), night = ink("night");
const draw = (el: React.ReactElement) => {
  const error = console.error;
  console.error = () => {};
  try { return renderToStaticMarkup(el); } finally { console.error = error; }
};
type Drawn = { onPress: () => void; disabled?: boolean; style: (s: { pressed: boolean }) => unknown[] };
/** One drawn part's own Pressable, so that a press and the pressed look can be tried. */
const part = (props: Part) => {
  let got: React.ReactElement<Drawn> | null = null;
  const Grab = () => { got = PairPart(props) as never; return got; };
  const html = draw(<Grab />);
  return { html, button: got!.props };
};
const count = (html: string) => (html.match(/role="button"/g) ?? []).length;

test("the bar and its parts", () => {
  const s = pairLayout(day);
  assert.deepEqual(s.bar, { flexDirection: "row", alignSelf: "stretch", height: 56, borderWidth: 1, borderColor: "#45654e", borderRadius: 6, overflow: "hidden" });
  assert.equal(pairLayout(night).bar.borderColor, "#7c89a6");
  assert.equal(pairLayout(day, { quiet: true }).bar.height, 52);
  assert.deepEqual(s.part, { flex: 1, minWidth: 0, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, paddingHorizontal: 4 });
  assert.deepEqual(s.after, { borderLeftWidth: 1, borderColor: "#45654e" });
  assert.deepEqual([s.words.fontFamily, s.words.fontSize, s.words.lineHeight], ["AnekLatin_600SemiBold", 16, 20]);
  assert.equal(s.faded.opacity, 0.45);
});

test("plain and main, Day and Night; an off main part loses its ground", () => {
  assert.deepEqual(partLook(day, {}), { ground: undefined, words: "#45654e" });
  assert.equal(partLook(night, {}).words, "#e3e8f2");
  assert.deepEqual(partLook(day, { kind: "main" }), { ground: "#45654e", words: "#ffffff" });
  assert.deepEqual(partLook(night, { kind: "main" }), { ground: "#ffde59", words: "#263528" });
  assert.deepEqual(partLook(day, { kind: "main", off: true }), { ground: undefined, words: "#45654e" });
});

test("one, two or three buttons in the given order; the group is named; the line is the right part's edge", () => {
  const words = ["No", "Maybe", "Yes"];
  for (const n of [1, 2, 3]) {
    const html = draw(<Pair label="Answer" parts={words.slice(0, n).map((word) => ({ word }))} />);
    assert.equal(count(html), n);
    const at = words.slice(0, n).map((w) => html.indexOf(`>${w}<`));
    assert.deepEqual(at, [...at].sort((a, b) => a - b));
    assert.equal((html.match(/border-left-width:1px/g) ?? []).length, n, html);   // the bar, and each part after the first
  }
  assert.match(draw(<Pair label="Answer" parts={[{ word: "Yes" }]} />), /role="group"[^>]*aria-label="Answer"|aria-label="Answer"[^>]*role="group"/);
});

test("names, icons of 22 and 28 in the words' colour, the mark", () => {
  const worded = part({ word: "Call", icon: "phone", say: "Call the shop" });
  assert.ok(worded.html.includes('aria-label="Call the shop"') && worded.html.includes('width="22"') && worded.html.includes('stroke="#45654e"'), worded.html);
  const bare = part({ word: null, icon: "mail", say: "Use email" });
  assert.ok(bare.html.includes('width="28"') && bare.html.includes('aria-label="Use email"') && !bare.html.includes("<div dir"), bare.html);
  assert.ok(part({ word: "Call" }).html.includes('aria-label="Call"'));
  const marked = part({ word: null, mark: <i>g</i>, say: "Google" });
  assert.ok(marked.html.includes("<i>g</i>"));
});

test("a press calls once; off takes none and is said; expanded is said; pressed fades to 0.86 with no scale", () => {
  let n = 0;
  const onPress = () => { n++; };
  part({ word: "Yes", onPress }).button.onPress();
  assert.equal(n, 1);
  const off = part({ word: "Yes", off: true, onPress });
  off.button.onPress();
  assert.ok(off.button.disabled && off.html.includes('aria-disabled="true"') && off.html.includes("opacity:0.45") && n === 1, off.html);
  assert.ok(part({ word: "More", expanded: true }).html.includes('aria-expanded="true"'));
  const look = JSON.stringify(part({ word: "Yes" }).button.style({ pressed: true }));
  assert.ok(look.includes('"opacity":0.86') && !look.includes("scale"), look);
  assert.ok(!JSON.stringify(part({ word: "Yes" }).button.style({ pressed: false })).includes("0.86"));
});
