// Port of web app/tests/unit/scrollEdges.test.ts (8028c403, CR-0024): the pure rules of the shared scroll cue, then native's own steps.
import test from "node:test";
import assert from "node:assert/strict";
import { edgeState, cueState, orderArrived, tapScroll, CUE_MIN, CUE_H, SHADOW_H, cueStart, cueLaid, cueScroll, cueAgain, cueShow, cueTap } from "./scrollEdges";

test("edgeState: at rest at the top, nothing is under the header, the rest is under the foot", () => assert.deepEqual(edgeState(0, 600, 1400), { scrolled: false, more: true }));
test("edgeState: in the middle both lips show", () => assert.deepEqual(edgeState(300, 600, 1400), { scrolled: true, more: true }));
test("edgeState: at the end the foot lip goes", () => assert.deepEqual(edgeState(800, 600, 1400), { scrolled: true, more: false }));
test("edgeState: a short list that fits has no lip at all", () => {
  assert.deepEqual(edgeState(0, 600, 500), { scrolled: false, more: false });
  assert.deepEqual(edgeState(0, 600, 600), { scrolled: false, more: false });
});

test("cueState: a box that hides 48 or more opens with the shadow and See below", () => {
  assert.deepEqual(cueState(285, 285, false), { shadow: true, strip: true });
  assert.deepEqual(cueState(CUE_MIN, CUE_MIN, false), { shadow: true, strip: true });
});
test("cueState: under 48 no cue at all (label 7)", () => {
  assert.deepEqual(cueState(47, 47, false), { shadow: false, strip: false });
  assert.deepEqual(cueState(31, 31, false), { shadow: false, strip: false });
});
test("cueState: after the first scroll the strip goes and the shadow stays while anything is below", () => {
  assert.deepEqual(cueState(400, 200, true), { shadow: true, strip: false });
  assert.deepEqual(cueState(400, 20, true), { shadow: true, strip: false });
});
test("cueState: at the end nothing shows, and the shadow comes back on the way up", () => {
  assert.deepEqual(cueState(400, 0, true), { shadow: false, strip: false });
  assert.deepEqual(cueState(400, 150, true), { shadow: true, strip: false });
});

test("orderArrived: See below comes back when a new order starts below the edge", () => assert.equal(orderArrived(6, 7, 900, 850), true));
test("orderArrived: not when the new order is in view, or when no order came", () => {
  assert.equal(orderArrived(6, 7, 600, 850), false);
  assert.equal(orderArrived(7, 7, 900, 850), false);
  assert.equal(orderArrived(7, 6, 900, 850), false);
});

// a box from 69 to 547 on the screen (edge 547), scrolled to 0, able to scroll 285
test("tapScroll: the named target comes fully into view, 16 above the edge", () => assert.equal(tapScroll(0, 285, 69, 547, { top: 690, bottom: 760 }, []), 229));
test("tapScroll: the first order that starts under the strip comes into view", () => {
  const items = [{ top: 100, bottom: 200 }, { top: 210, bottom: 480 }, { top: 490, bottom: 600 }, { top: 610, bottom: 700 }];
  assert.equal(tapScroll(0, 900, 69, 547, null, items), 69);
  assert.equal(items[2].bottom > 547 - CUE_H + 1, true);
});
test("tapScroll: otherwise one screen down, and never past the end", () => {
  assert.equal(tapScroll(0, 1422, 69, 547, null, []), 406);
  assert.equal(tapScroll(1300, 1422, 69, 547, null, []), 1422);
});
test("tapScroll: a target taller than the view is brought to the top", () => assert.equal(tapScroll(0, 2000, 69, 547, { top: 600, bottom: 1300 }, []), 523));

// Native: a ScrollView reports its own height (onLayout), its content (onContentSizeChange) and its offset (onScroll).
test("native: the sizes are web's (36 strip, 12 shadow, 48 least)", () => assert.deepEqual([CUE_H, SHADOW_H, CUE_MIN], [36, 12, 48]));
test("native: a box not laid out yet, or under a sheet, shows nothing", () => {
  assert.deepEqual(cueShow(cueStart, false), { shadow: false, strip: false });
  const m = cueLaid(cueStart, 478, 763);
  assert.deepEqual(cueShow(m, false), { shadow: true, strip: true });
  assert.deepEqual(cueShow(m, true), { shadow: false, strip: false });
});
test("native: open, scroll, end, way up; a new order brings the strip back", () => {
  let m = cueLaid(cueStart, 478, 763);                       // hides 285
  m = cueScroll(m, 2);  assert.deepEqual(cueShow(m, false), { shadow: true, strip: true });    // a 2 dp wobble is not a scroll
  m = cueScroll(m, 120); assert.deepEqual(cueShow(m, false), { shadow: true, strip: false });
  m = cueScroll(m, 285); assert.deepEqual(cueShow(m, false), { shadow: false, strip: false });
  m = cueScroll(m, 135); assert.deepEqual(cueShow(m, false), { shadow: true, strip: false });
  m = cueAgain(m);       assert.deepEqual(cueShow(m, false), { shadow: true, strip: true });
  assert.deepEqual(cueShow(cueLaid(cueStart, 478, 520), false), { shadow: false, strip: false });   // hides 42: nothing
});
test("native: a tap goes one screen down, or to a target given in the list's own place", () => {
  const m = cueLaid(cueStart, 478, 1900);
  assert.equal(cueTap(m), 406);
  assert.equal(cueTap(m, { top: 621, bottom: 691 }), 229);  // web's target, moved into the list's own place (690 - 69)
  assert.equal(cueTap(cueScroll(m, 1400)), 1422);
});
