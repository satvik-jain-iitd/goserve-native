// P-09: the reel standing still (card P 2.9, CR-0051; drawings v3-002-three, v3-sl-a, v3-m-top-d).
import "../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ink } from "@goserve/design-system";
import { InkMotionProvider } from "./InkMotion";
import { FADE_MS, KITCHEN_LINES, Reel, SLIDE_MS, kitchenSlides, nextSlide, reelLayout } from "./Reel";

const pics = { tadka: { uri: "t" }, roti: { uri: "r" }, dal: { uri: "d" }, tray: { uri: "y" } };
const slides = kitchenSlides(pics);
const draw = (el: React.ReactElement) => {
  const error = console.error;
  console.error = () => {};
  try { return renderToStaticMarkup(<InkMotionProvider still>{el}</InkMotionProvider>); } finally { console.error = error; }
};
const count = (html: string, bit: string) => html.split(bit).length - 1;

test("the four foods and their lines, letter for letter", () => {
  assert.deepEqual(KITCHEN_LINES.map((l) => [l.food, l.line, l.under]), [
    ["tadka", "Tadka, the moment you order", "Cooked fresh in a kitchen near you"],
    ["roti", "Rotis, puffed on the flame", "Made when you order, not before"],
    ["dal", "Dal, poured hot", "Packed while it is still steaming"],
    ["tray", "Packed, and on its way", "Hot at your door"],
  ]);
  assert.deepEqual(slides.map((s) => s.source), [pics.tadka, pics.roti, pics.dal, pics.tray]);
  assert.deepEqual([SLIDE_MS, FADE_MS], [3200, 700]);
});

test("the next photo that has arrived", () => {
  assert.equal(nextSlide(0, [true, true, true, true]), 1);
  assert.equal(nextSlide(3, [true, true, true, true]), 0);
  assert.equal(nextSlide(0, [true, false, false, true]), 3);
  assert.equal(nextSlide(0, [true, false, false, false]), 0);
});

test("box, caption, bars and mark", () => {
  const s = reelLayout(ink("day"));
  assert.deepEqual([s.box.marginVertical, s.box.borderRadius, s.box.backgroundColor, !!s.box.boxShadow], [14, 10, "#1b1a17", true]);
  const banner = reelLayout(ink("day"), { banner: true });
  assert.deepEqual([banner.box.marginVertical, banner.box.boxShadow, banner.bars.bottom, banner.bar.backgroundColor], [0, undefined, 10, "rgba(255, 255, 255, 0.4)"]);
  assert.deepEqual(s.photo, { position: "absolute", left: 0, right: 0, top: 0, bottom: 0 });
  assert.deepEqual([s.cap.left, s.cap.right, s.cap.bottom, s.cap.paddingTop, s.cap.paddingHorizontal, s.cap.paddingBottom, s.cap.backgroundImage],
    [0, 0, 0, 48, 16, 28, "linear-gradient(to top, rgba(20, 16, 10, 0.78), rgba(20, 16, 10, 0))"]);
  assert.deepEqual([s.line.fontFamily, s.line.fontSize, s.line.lineHeight, s.line.color], ["BricolageGrotesque_700Bold_20", 20, 24, "#ffffff"]);
  assert.deepEqual([s.under.fontFamily, s.under.fontSize, s.under.lineHeight, s.under.color, s.under.marginTop], ["AnekLatin_500Medium", 13, 17, "rgba(255, 255, 255, 0.9)", 4]);
  assert.deepEqual([s.bars.left, s.bars.right, s.bars.bottom, s.bars.gap, s.bar.flex, s.bar.height, s.bar.borderRadius, s.bar.backgroundColor],
    [12, 12, 12, 6, 1, 3, 2, "rgba(255, 255, 255, 0.35)"]);
  assert.deepEqual([s.fill.backgroundColor, s.fill.width], ["#ffde59", 0]);
  assert.deepEqual([s.mark.left, s.mark.top, s.mark.backgroundColor, s.mark.paddingVertical, s.mark.paddingHorizontal], [12, 12, "#ffde59", 3, 8]);
  assert.deepEqual([s.markWords.fontFamily, s.markWords.fontSize, s.markWords.lineHeight, s.markWords.letterSpacing, s.markWords.color], ["BricolageGrotesque_800ExtraBold_12", 12, 15.6, 0.72, "#263528"]);
});

test("still: one picture, photo 1 or from's, its two lines, four empty bars, hidden, no control", () => {
  const html = draw(<Reel slides={slides} />);
  assert.equal(count(html, "position:absolute;left:0px;right:0px;top:0px;bottom:0px"), 1, html);
  assert.ok(html.includes(">Tadka, the moment you order<") && html.includes(">Cooked fresh in a kitchen near you<") && !html.includes("Rotis"));
  assert.equal(count(html, "width:0px;background-color:rgba(255,222,89,1.00)"), 4, html);
  assert.match(html, /^<div[^>]*aria-hidden="true"/);
  assert.ok(!html.includes("tabindex") && !html.includes('role="button"'));
  assert.ok(draw(<Reel slides={slides} from="dal" />).includes(">Dal, poured hot<"));
});

test("cap takes the lines' place and is read; mark on photo 1 only; one slide has no bars", () => {
  const html = draw(<Reel slides={slides} cap={<b>Our words</b>} />);
  assert.ok(html.includes("<b>Our words</b>") && !html.includes("Tadka, the") && !/^<div[^>]*aria-hidden/.test(html), html);
  assert.ok(draw(<Reel slides={slides} mark="Today" />).includes(">Today<"));
  assert.ok(!draw(<Reel slides={slides} mark="Today" from="roti" />).includes(">Today<"));
  assert.equal(count(draw(<Reel slides={[slides[0]]} />), "width:0px;background-color"), 0);
  const src = readFileSync(join(__dirname, "Reel.tsx"), "utf8");
  assert.ok(src.includes("fadeDuration={0}") && src.includes('resizeMode="cover"'));
});
