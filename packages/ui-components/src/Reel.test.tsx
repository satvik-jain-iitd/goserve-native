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
  const dal = draw(<Reel slides={slides} from="dal" />);
  assert.ok(dal.includes(">Dal, poured hot<"));
  // web: the bars before the shown photo are full
  assert.deepEqual([...dal.matchAll(/style="height:3px;[^"]*"/g)].map((m) => m[0].match(/width:([^;"]+)/)![1]), ["100%", "100%", "0px", "0px"]);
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

test("drawn over the picture: bars, then the caption or cap, then the mark", () => {
  for (const [el, over] of [[<Reel slides={slides} mark="Today" />, ">Tadka, the"], [<Reel slides={slides} mark="Today" cap={<b>Our words</b>} />, "<b>Our words"]] as const) {
    const html = draw(el);
    const order = ["position:absolute;left:0px;right:0px;top:0px;bottom:0px", "bottom:12px;flex-direction:row", over, ">Today<"].map((w) => html.indexOf(w));
    assert.ok(order.every((n) => n >= 0), html);
    assert.deepEqual(order, [...order].sort((a, b) => a - b), html);
  }
});

test("each style is drawn: the box, the cut, the fade, the words, the bars, the mark", () => {
  const html = draw(<Reel slides={slides} mark="Today" />);
  const bits = ["flex:1;margin-top:14px;margin-bottom:14px", "flex:1;border-top-left-radius:10px", "padding-top:48px", "linear-gradient(to top", "font-size:20px;line-height:24px",
    "font-size:13px;line-height:17px", "bottom:12px;flex-direction:row;gap:6px", "height:3px;border-top-left-radius:2px", "position:absolute;left:12px;top:12px", "letter-spacing:0.72px"];
  for (const bit of bits) assert.ok(html.includes(bit), `${bit} in ${html}`);
  const banner = draw(<Reel slides={slides} banner />);
  assert.ok(banner.includes("bottom:10px;flex-direction:row") && !banner.includes("box-shadow") && !banner.includes("margin-top:14px"), banner);
  assert.ok(draw(<Reel slides={slides} cap={<b>x</b>} />).includes("flex:1;margin-top:14px"));
});

test("the banner's Night ground; the Day one stays; the mark's words take the token", () => {
  assert.equal(reelLayout(ink("night"), { banner: true }).box.backgroundColor, "#5e6b88");
  assert.equal(reelLayout(ink("day"), { banner: true }).box.backgroundColor, "#1b1a17");
  assert.equal(reelLayout(ink("night")).box.backgroundColor, "#1b1a17");
  assert.equal(reelLayout(ink("night")).markWords.color, ink("night").color.mdOnTertiary);
});

/** The reel's own box, as drawn. */
const box = (props: Parameters<typeof Reel>[0]) => {
  let got: React.ReactElement<{ importantForAccessibility: string; "aria-hidden"?: boolean; onLayout: (e: unknown) => void }> | null = null;
  const Grab = () => { got = Reel(props) as never; return got; };
  const html = draw(<Grab />);
  return { html, props: got!.props };
};

test("style goes last and keeps the shadow; onLayout is handed on; the screen's words are read", () => {
  const plain = box({ slides, style: { marginVertical: 0 } });
  assert.ok(plain.html.includes("margin-top:0px") && !plain.html.includes("margin-top:14px") && plain.html.includes("box-shadow"), plain.html);
  const got: unknown[] = [];
  const e = { nativeEvent: { layout: { height: 400 } } };
  box({ slides, onLayout: (x) => got.push(x) }).props.onLayout(e);
  assert.deepEqual(got, [e]);
  assert.deepEqual([box({ slides }).props.importantForAccessibility, box({ slides }).props["aria-hidden"]], ["no-hide-descendants", true]);
  assert.deepEqual([box({ slides, cap: "x" }).props.importantForAccessibility, box({ slides, cap: "x" }).props["aria-hidden"]], ["auto", undefined]);
  const src = readFileSync(join(__dirname, "Reel.tsx"), "utf8");
  assert.equal(count(src, 'textBreakStrategy="balanced"'), 2);
  assert.ok(src.includes("numberOfLines={1}"));
});

