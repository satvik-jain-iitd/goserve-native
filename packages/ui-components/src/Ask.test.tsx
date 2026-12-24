// P-03: the question page's frame (CR-0079; web look.css 28 to 37 and 94 to 100 at b91fcdf; drawings v3-003 and v3-002).
import "../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ink } from "@goserve/design-system";
import { Ask, AskSubLink, LETTER_CAP, TopStatusBar, askLayout, shortPage, topGrow, topHeight, topLook } from "./Ask";

const at = (theme: "day" | "night" = "day", o: Partial<{ height: number; top: number; bottom: number }> = {}) => askLayout(ink(theme), { height: 915, top: 0, bottom: 0, ...o });
const draw = (el: React.ReactElement) => {
  const error = console.error;
  console.error = () => {};   // react-native-web does not know some of the phone's own props
  try { return renderToStaticMarkup(el); } finally { console.error = error; }
};

test("the page, the head and the top, Day and Night", () => {
  assert.equal(at().page.backgroundColor, "#ffffff");
  assert.equal(at("night").page.backgroundColor, "#0b1220");
  assert.deepEqual(at().head, { paddingTop: 44, paddingHorizontal: 20, paddingBottom: 14, marginBottom: -14 });
  const top = { backgroundColor: "#45654e", borderBottomLeftRadius: 20, borderBottomRightRadius: 20, position: "absolute", left: 0, right: 0, top: 0, bottom: 0, minHeight: 128 };
  assert.deepEqual(at().top, top);
  assert.deepEqual(topGrow(ink("day"), { min: 128 }), top);
  assert.equal(at("night").top.backgroundColor, "#1c2740");
  assert.deepEqual(at().body, { flex: 1, paddingHorizontal: 20, paddingBottom: 20 });
  assert.deepEqual(topLook(ink("day")), { backgroundColor: "#45654e", borderBottomLeftRadius: 20, borderBottomRightRadius: 20 });
  assert.deepEqual(topLook(ink("day"), false), { backgroundColor: "#45654e", borderBottomLeftRadius: 0, borderBottomRightRadius: 0 });
});

test("the top is as tall as its words need, and 128 at the least", () => {
  for (const [titleTop, words, want] of [[44, 51, 128], [34, 51, 128], [44, 70, 128], [44, 89.8, 147.8], [68, 51, 133]]) {
    assert.ok(Math.abs(topHeight(titleTop, words) - want) < 1e-9, `${titleTop}, ${words}`);
  }
});

test("a short page, a tall status bar and a phone bar at the foot", () => {
  assert.equal(shortPage(699), true);
  assert.equal(shortPage(700), false);
  assert.equal(LETTER_CAP, 1.3);
  assert.equal(at("day", { height: 640 }).head.paddingTop, 34);
  assert.equal(at("day", { top: 48 }).head.paddingTop, 56);
  assert.equal(at("day", { bottom: 34 }).body.paddingBottom, 34);
  const welcome = at().welcomeTop;
  assert.equal(welcome.height, undefined);
  assert.deepEqual([welcome.position, welcome.top, welcome.bottom, welcome.marginBottom, welcome.backgroundColor], ["absolute", 0, "67.3%", -40, "#45654e"]);
});

test("the words' type: title, sub line, link", () => {
  const l = at();
  assert.deepEqual(l.title, { fontFamily: "BricolageGrotesque_800ExtraBold_24", fontSize: 24, lineHeight: 28, includeFontPadding: false, color: "#ffffff", letterSpacing: -0.48 });
  assert.deepEqual(l.sub, { fontFamily: "AnekLatin_400Regular", fontSize: 14, lineHeight: 19, includeFontPadding: false, color: "rgba(255, 255, 255, 0.9)" });
  assert.deepEqual(l.subBox, { marginTop: 4, minHeight: 19 });
  assert.deepEqual([l.linkWord.fontFamily, l.linkWord.fontSize, l.linkWord.color, l.linkWord.textDecorationLine], ["AnekLatin_600SemiBold", 14, "#ffde59", "underline"]);
  assert.deepEqual(l.link, { height: 48, marginVertical: -14.5, justifyContent: "center", paddingHorizontal: 4, marginLeft: 10 });
  assert.deepEqual(l.subRow, { flexDirection: "row", alignItems: "center" });
  assert.deepEqual(l.subWords, { flexShrink: 1 });
});

test("the words come in order; two strings give two lines; the title is a header; only the link is a control", () => {
  const html = draw(<Ask title="Enter the code" sub={["Sent to you", "by SMS"]} subLink={{ word: "Change", say: "Change the number", testID: "change", onPress: () => {} }} label="Welcome" testID="page" photo={<i>photo</i>}><b>answer</b></Ask>);
  const order = ["Enter the code", "Sent to you", "by SMS", "Change", "<i>photo</i>", "<b>answer</b>"].map((w) => html.indexOf(w.startsWith("<") ? w : `>${w}<`));
  assert.ok(order.every((n) => n >= 0), html);
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
  assert.match(html, /<h\d[^>]*>Enter the code</);
  assert.equal((html.match(/role="button"|<button/g) ?? []).length >= 1, true);
  assert.equal((html.match(/tabindex="0"/g) ?? []).length, 1, "one control");
  for (const bit of ['aria-label="Welcome"', 'data-testid="page"', 'data-testid="change"', 'aria-label="Change the number"']) assert.ok(html.includes(bit), bit);
});

test("with no sub line its box is still there; the link's name is its word; a press calls once", () => {
  const html = draw(<Ask title="Where?" photo={null} />);
  assert.ok(html.includes('data-testid="ask-sub"'));
  assert.ok(!html.includes('tabindex="0"'), "no control");
  let presses = 0;
  const link = AskSubLink({ word: "Change", onPress: () => { presses++; }, l: at() }) as React.ReactElement<{ onPress: () => void; accessibilityLabel: string; accessibilityRole: string }>;
  assert.deepEqual([link.props.accessibilityLabel, link.props.accessibilityRole], ["Change", "button"]);
  link.props.onPress();
  assert.equal(presses, 1);
});

type El = React.ReactElement<{ children?: unknown; style?: unknown; testID?: string; "aria-hidden"?: boolean }>;
/** The tree Ask draws, so that the test can see which part holds which. */
const tree = (props: Parameters<typeof Ask>[0]) => {
  let got: El | null = null;
  const Grab = () => { got = Ask(props) as El; return got; };
  const html = draw(<Grab />);
  const [bar, welcomeTop, head] = (got! as El).props.children as El[];
  return { html, bar, welcomeTop, head, inHead: (head.props.children as El[])[0] };
};

test("white status bar icons", () => {
  assert.equal((TopStatusBar as unknown as () => El)().props["style" as "style"], "light");
  assert.equal(tree({ title: "t", photo: null }).bar.type, TopStatusBar);
});

test("the coloured top: inside the head on a plain page, the page's own on the welcome, hidden, drawn before the title", () => {
  const plain = tree({ title: "Title", photo: null });
  assert.deepEqual([plain.welcomeTop, plain.inHead.props.testID, plain.inHead.props["aria-hidden"]], [null, "ask-top", true]);
  const welcome = tree({ title: "Title", photo: null, look: "welcome" });
  assert.deepEqual([welcome.inHead, welcome.welcomeTop.props.testID, welcome.welcomeTop.props["aria-hidden"]], [null, "ask-top", true]);
  for (const t of [plain, welcome]) assert.ok(t.html.indexOf('data-testid="ask-top"') < t.html.indexOf(">Title<"), t.html);
});

test("a long last line with a link wraps and the link stays; the welcome's sub line is 15", () => {
  const email = `${"a".repeat(30)}@example.com`;
  const html = draw(<Ask title="t" sub={["For ", email]} subLink={{ word: "Change", onPress: () => {} }} photo={null} />);
  assert.match(html, new RegExp(`style="[^"]*flex-shrink:1[^"]*"[^>]*>${email}<`));
  assert.ok(!/style="[^"]*height:48px[^"]*"[^>]*><div[^>]*>a{30}/.test(html), "the row itself is not 48 tall");
  assert.match(draw(<Ask title="t" sub="x" look="welcome" photo={null} />), /font-size:15px;line-height:19px[^"]*"[^>]*>x</);
  assert.match(draw(<Ask title="t" sub="x" photo={null} />), /font-size:14px;line-height:19px[^"]*"[^>]*>x</);
  const src = readFileSync(join(__dirname, "Ask.tsx"), "utf8");
  assert.ok(src.includes('textBreakStrategy="balanced" maxFontSizeMultiplier={LETTER_CAP}>{words}') && src.includes('textBreakStrategy="simple" maxFontSizeMultiplier={LETTER_CAP}>{title}'));
});

test("the page measures nothing and takes no short prop", () => {
  const src = readFileSync(join(__dirname, "Ask.tsx"), "utf8");
  assert.ok(!src.includes("onLayout") && !/\bshort\?:/.test(src) && !src.includes("numberOfLines"));
  assert.ok(src.includes("useWindowDimensions()"));
});
