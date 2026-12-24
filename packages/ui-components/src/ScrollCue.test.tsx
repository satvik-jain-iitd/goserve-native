import "../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ink } from "@goserve/design-system";
import { ScrollCue, cueLayout, type ScrollCueBind } from "./ScrollCue";

test("ScrollCue: web's look (CR-0024): a 36 strip in the colour it meets, green words 15 / 600, a 12 shadow, darker at Night", () => {
  const d = cueLayout(ink("day"), "#e4e6d9"), n = cueLayout(ink("night"), "#0b1220");
  assert.deepEqual([d.strip.height, d.strip.backgroundColor, d.strip.borderTopWidth, d.strip.borderTopColor, d.words.color, d.words.fontSize], [36, "#e4e6d9", 1, "#45654e59", "#45654e", 15]);
  assert.deepEqual([n.strip.backgroundColor, n.words.color, n.strip.borderTopColor], ["#0b1220", "#ffde59", "#7c89a659"]);
  assert.deepEqual([d.shadow.height, d.dark, n.dark], [12, [0.13, 0.05], [0.55, 0.22]]);
});

test("ScrollCue: wraps any list with its own scroll, layout and size handlers; nothing shows before the list is measured", () => {
  let bind: ScrollCueBind | null = null;
  const h = renderToStaticMarkup(React.createElement(ScrollCue, { testID: "cue", children: (b: ScrollCueBind) => { bind = b; return React.createElement("i", null, "list"); } }));
  assert.ok(bind);
  const b = bind as ScrollCueBind;
  assert.deepEqual([typeof b.onScroll, typeof b.onLayout, typeof b.onContentSizeChange, b.scrollEventThrottle], ["function", "function", "function", 16]);
  assert.match(h, /data-testid="cue"/);
  assert.match(h, /list/);
  assert.doesNotMatch(h, /See below/);
});
