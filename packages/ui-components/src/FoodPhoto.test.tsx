// P-05: the photo box (card P 2.3; web look.css 42 to 44, 94 to 100 at b91fcdf; drawings v3-003-d, v3-003-360, v3-004-360).
import "../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { Dimensions } from "react-native";
import { renderToStaticMarkup } from "react-dom/server";
import { ink } from "@goserve/design-system";
import { CROP, FoodPhoto, firstBox, foodPhotoLayout, photoPlace, type Food } from "./FoodPhoto";

const near = (got: ReturnType<typeof photoPlace>, want: number[], what: string) =>
  [got.left, got.top, got.width, got.height].forEach((n, i) => assert.ok(Math.abs(n - want[i]) < 0.1, `${what}: ${[got.left, got.top, got.width, got.height]} is not ${want}`));

test("where each picture is held", () => {
  assert.deepEqual(CROP, { tadka: [50, 50], roti: [50, 62], tray: [50, 50], dal: [42, 60] });
});

test("the picture's place: the six rows of the card", () => {
  const rows: [Food, number, number, boolean, boolean, number[]][] = [
    ["roti", 372, 630.6, false, false, [-100.4, 0, 572.8, 716]],
    ["dal", 372, 630.6, false, false, [-84.3, 0, 572.8, 716]],
    ["roti", 320, 365.6, true, false, [0, -21.3, 320, 400]],
    ["roti", 320, 315, true, false, [0, -52.7, 320, 400]],
    ["tray", 320, 419, true, true, [-16, 0, 352, 440]],
    ["roti", 372, 760, false, false, [-118, 0, 608, 760]],
    ["tray", 372, 630.6, false, true, [-100.4, 0, 572.8, 716]],   // a tall page: deep changes nothing
  ];
  for (const [food, width, height, short, deep, want] of rows) near(photoPlace({ food, width, height, short, deep }), want, `${food} ${width} x ${height}`);
});

test("the first draw, before the box is measured", () => {
  near(photoPlace({ food: "roti", short: false, ...firstBox({ width: 412, height: 915 }, 20) }), [-100.4, 0, 572.8, 716], "412 x 915");
  assert.deepEqual(firstBox({ width: 360, height: 640 }, 20), { width: 320, height: 365 });
  assert.deepEqual(firstBox({ width: 412, height: 1000 }, 20), { width: 372, height: 801 });
});

test("the box: free room, corner, ground and shadow; an inner view cuts; no percent, no fade", () => {
  const s = foodPhotoLayout(ink("day"));
  assert.deepEqual(s.box, { flex: 1, marginVertical: 14, borderRadius: 10, backgroundColor: "#1b1a17", boxShadow: [{ offsetX: 0, offsetY: 10, blurRadius: 28, spreadDistance: 0, color: "rgba(38, 53, 40, 0.2)" }] });
  assert.deepEqual(s.cut, { flex: 1, borderRadius: 10, overflow: "hidden" });
});

test("children are drawn on it; hidden from the reader; no control", () => {
  const html = renderToStaticMarkup(<FoodPhoto source={{ uri: "mock-asset" }} food="roti" shade="linear-gradient(to bottom, rgba(10,12,10,.35), rgba(10,12,10,0) 40%)" testID="photo"><b>card</b></FoodPhoto>);
  assert.match(html, /^<div[^>]*aria-hidden="true"/);
  assert.ok(html.includes("<b>card</b>") && html.includes('data-testid="photo"'), html);
  assert.ok(!html.includes("tabindex") && !html.includes('role="button"'));
});

test("drawn on a 412 x 915 page: the picture's four numbers, no fade, the shade under the children", () => {
  Dimensions.set({ window: { width: 412, height: 915, scale: 1, fontScale: 1 } });
  type El = React.ReactElement<{ children: unknown; style: { [k: string]: unknown }; fadeDuration?: number }>;
  let tree: El | null = null;
  const Grab = () => { tree = FoodPhoto({ source: { uri: "x" }, food: "roti", shade: "linear-gradient(x)", children: <b>card</b> }) as El; return tree; };
  renderToStaticMarkup(<Grab />);
  const [picture, shade, child] = ((tree! as El).props.children as El).props.children as [El, El, El];
  const { position, left, top, width, height } = picture.props.style as Record<string, number>;
  assert.equal(position, "absolute");
  near({ left, top, width, height }, [-100.4, 0, 572.8, 716], "drawn");
  assert.equal(picture.props.fadeDuration, 0);
  assert.ok(JSON.stringify(shade.props.style).includes('"backgroundImage":"linear-gradient(x)"'));
  assert.equal(child.type, "b");
});

