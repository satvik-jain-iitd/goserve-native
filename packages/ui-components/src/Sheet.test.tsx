// P-08: the sheet's look (card P 2.10; drawings zp-017a-d, zp-017b-d, zp-014-d).
import "../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ink } from "@goserve/design-system";
import { SheetBar, SheetFrame, SheetHead, SheetTitle, YellowNote, sheetFrameLayout, sheetLook } from "./Sheet";

const at = (theme: "day" | "night", bottom = 0, flush = false) => sheetFrameLayout(ink(theme), { bottom, flush });
const draw = (el: React.ReactElement) => {
  const error = console.error;
  console.error = () => {};
  try { return renderToStaticMarkup(el); } finally { console.error = error; }
};

test("the dim and the sheet, Day and Night", () => {
  assert.equal(at("day").dim.backgroundColor, "rgba(38, 53, 40, 0.5)");
  assert.equal(at("night").dim.backgroundColor, "rgba(8, 14, 28, 0.62)");
  assert.deepEqual(sheetLook(ink("day")), { backgroundColor: "#ffffff", borderTopLeftRadius: 20, borderTopRightRadius: 20 });
  assert.equal(sheetLook(ink("night")).backgroundColor, "#1c2740");
  assert.deepEqual(at("day").dim, { position: "absolute", left: 0, right: 0, top: 0, bottom: 0, backgroundColor: "rgba(38, 53, 40, 0.5)" });
  assert.deepEqual(at("day").sheet, { backgroundColor: "#ffffff", borderTopLeftRadius: 20, borderTopRightRadius: 20, position: "absolute", left: 0, right: 0, bottom: 0, maxHeight: "90%", overflow: "visible" });
  assert.deepEqual(at("day").head, { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 16 });
  assert.deepEqual(at("day").inner, { paddingTop: 26, paddingHorizontal: 20, paddingBottom: 20 });
  assert.equal(at("day", 34).inner.paddingBottom, 34);
  assert.deepEqual([at("day", 0, true).inner, at("day", 0, true).sheet.overflow], [{}, "hidden"]);
});

test("the title, the bar and the yellow note", () => {
  const s = at("day");
  assert.deepEqual([s.title.fontFamily, s.title.fontSize, s.title.lineHeight, s.title.letterSpacing, s.title.color], ["BricolageGrotesque_800ExtraBold_24", 24, 28, -0.48, "#263528"]);
  assert.equal(at("night").title.color, "#e8ecf5");
  assert.equal(s.bar.marginTop, 20);
  assert.deepEqual(s.note, { marginTop: 16, paddingVertical: 10, paddingHorizontal: 14, borderRadius: 6, backgroundColor: "#ffde59" });
  for (const theme of ["day", "night"] as const) {
    const w = at(theme).noteWords;
    assert.deepEqual([w.fontFamily, w.fontSize, w.lineHeight, w.color], ["AnekLatin_600SemiBold", 15, 21.8, "#263528"]);
  }
});

test("a static draw shows the dim, the named sheet and its parts; no window", () => {
  const html = draw(
    <SheetFrame label="Where to deliver" testID="sheet">
      <SheetHead title="Filter" right={<b>4 of 12 dishes</b>} />
      <SheetTitle>Where should we deliver?</SheetTitle>
      <YellowNote>We come only to these streets.</YellowNote>
      <SheetBar><i>bar</i></SheetBar>
    </SheetFrame>,
  );
  for (const bit of ['aria-label="Where to deliver"', 'data-testid="sheet"', ">Filter<", "<b>4 of 12 dishes</b>", ">Where should we deliver?<", ">We come only to these streets.<", "<i>bar</i>"]) assert.ok(html.includes(bit), bit);
  assert.match(html, /<h\d[^>]*>Filter</);
  assert.match(html, /aria-live="polite"/);
  const src = readFileSync(join(__dirname, "Sheet.tsx"), "utf8");
  assert.ok(!src.includes("Modal,") && !/<Modal\b/.test(src));
  assert.ok(src.includes("accessibilityViewIsModal") && src.includes('keyboardShouldPersistTaps="handled"') && src.includes("bounces={false}"));
});

test("the dim is drawn before the sheet; the head and the note take their room", () => {
  const html = draw(<SheetFrame label="x"><SheetHead title="Filter" under={6} /><YellowNote above={0}>a</YellowNote></SheetFrame>);
  const dim = html.indexOf("background-color:rgba(38,53,40,0.50)");
  assert.ok(dim >= 0 && dim < html.indexOf('aria-label="x"'), html);
  assert.match(html, /margin-bottom:6px[^"]*"><h/);
  assert.ok(html.includes("margin-top:0px") && !html.includes("margin-top:16px"), html);
  assert.ok(draw(<SheetFrame label="x"><SheetHead title="F" /><YellowNote>a</YellowNote></SheetFrame>).includes("margin-top:16px"));
});
