// P-11: the main button (card P 2.4; drawings v3-003-d, v3-004-wait, v3-010-w-d, v3-003-w-n).
import "../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ink } from "@goserve/design-system";
import { Go, goLayout } from "./Go";
import { InkMotionProvider } from "./InkMotion";

const day = ink("day"), night = ink("night");
const draw = (el: React.ReactElement) => {
  const error = console.error;
  console.error = () => {};
  try { return renderToStaticMarkup(el); } finally { console.error = error; }
};

test("rest, Day and Night", () => {
  const d = goLayout(day), n = goLayout(night);
  assert.deepEqual(d.button, { flexDirection: "row", alignItems: "center", justifyContent: "center", alignSelf: "stretch", height: 56, overflow: "hidden", paddingHorizontal: 20, gap: 8, borderRadius: 6, backgroundColor: "#45654e" });
  assert.deepEqual([d.label.fontFamily, d.label.fontSize, d.label.lineHeight, d.label.color], ["AnekLatin_600SemiBold", 18, 20, "#ffffff"]);
  assert.deepEqual([n.button.backgroundColor, n.label.color], ["#ffde59", "#263528"]);
  assert.equal(goLayout(day, { inAsk: true }).button.gap, 17);
});

test("sleeping, working, walnut and outline", () => {
  const off = goLayout(day, { off: true });
  assert.deepEqual([off.button.backgroundColor, off.label.color, off.button.boxShadow, off.button.borderWidth], ["#dcdfd6", "#4f5a50", undefined, undefined]);
  const offN = goLayout(night, { off: true });
  assert.deepEqual([offN.button.backgroundColor, offN.label.color], ["#1c2740", "rgba(255, 255, 255, 0.7)"]);
  assert.deepEqual(offN.button.boxShadow, [{ offsetX: 0, offsetY: 0, blurRadius: 0, spreadDistance: 1, color: night.color.gray, inset: true }]);
  assert.deepEqual(goLayout(day, { busy: true }).button, goLayout(day).button);
  assert.deepEqual([goLayout(night, { busy: true }).button.backgroundColor, goLayout(night, { busy: true }).label.color], ["#2b3a5c", "#ffffff"]);
  for (const t of [day, night]) for (const busy of [false, true]) {
    const w = goLayout(t, { kind: "danger", busy });
    assert.deepEqual([w.button.backgroundColor, w.label.color], ["#7a3b20", "#ffffff"]);
  }
  const ghost = goLayout(day, { kind: "ghost" });
  assert.deepEqual([ghost.button.backgroundColor, ghost.button.borderWidth, ghost.button.borderColor, ghost.label.color], ["transparent", 1, "#45654e", "#45654e"]);
});

/** The drawn Pressable, so that a press and the pressed look can be tried. */
const tree = (props: Parameters<typeof Go>[0], still = false) => {
  let got: React.ReactElement<{ onPress: () => void; disabled?: boolean; style: (s: { pressed: boolean }) => unknown[] }> | null = null;
  const Grab = () => { got = Go(props) as never; return got; };
  const html = draw(<InkMotionProvider still={still}><Grab /></InkMotionProvider>);
  return { html, button: got!.props };
};

test("one button named by its words or say; a press at rest; none while sleeping or working", () => {
  let n = 0;
  const onPress = () => { n++; };
  const rest = tree({ children: "Send code", onPress });
  assert.equal((rest.html.match(/role="button"/g) ?? []).length, 1);
  assert.ok(rest.html.includes('aria-label="Send code"') && rest.html.includes(">Send code<"), rest.html);
  rest.button.onPress();
  assert.equal(n, 1);
  assert.ok(tree({ children: "Go", say: "Send the code" }).html.includes('aria-label="Send the code"'));
  const off = tree({ children: "Go", off: true, onPress });
  off.button.onPress();
  assert.ok(off.button.disabled && off.html.includes('aria-disabled="true"'), off.html);
  const busy = tree({ children: "Go", busy: true, onPress });
  busy.button.onPress();
  assert.ok(busy.html.includes('aria-busy="true"') && busy.html.includes('data-testid="busy-bar"'), busy.html);
  assert.equal(n, 1);
});

test("pressed shrinks to 0.97, not with less motion", () => {
  const scale = (p: ReturnType<typeof tree>) => JSON.stringify(p.button.style({ pressed: true })).includes('"scale":0.97');
  assert.ok(scale(tree({ children: "x" })));
  assert.ok(!scale(tree({ children: "x" }, true)));
  assert.ok(!JSON.stringify(tree({ children: "x" }).button.style({ pressed: false })).includes("scale"));
});

test("an icon of 22 in the words' colour, or the mark, before the words; no ripple", () => {
  const html = draw(<Go icon="phone">Use my number</Go>);
  assert.ok(html.indexOf("<svg") >= 0 && html.indexOf("<svg") < html.indexOf(">Use my number<"), html);
  assert.ok(html.includes('width="22"') && html.includes('stroke="#ffffff"'), html);
  const marked = draw(<Go mark={<i>g</i>}>Google</Go>);
  assert.ok(marked.indexOf("<i>g</i>") < marked.indexOf(">Google<"), marked);
  assert.ok(!tree({ children: "x" }).html.includes("ripple"));
});
