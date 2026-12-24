// P-07: the six code boxes (card P 2.8; drawings v3-004-wait, mm-004w-d, mm-004w-n).
import "../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ink } from "@goserve/design-system";
import { CodeBoxes, codeBoxProps, codeBoxesLayout, type CodeBoxesProps } from "./CodeBoxes";

const draw = (el: React.ReactElement) => {
  const error = console.error;
  console.error = () => {};
  try { return renderToStaticMarkup(el); } finally { console.error = error; }
};
const none = () => {};
const base: CodeBoxesProps = { digits: ["", "", "", "", "", ""], onType: none, onBack: none };

test("the row and the box, Day and Night", () => {
  const day = codeBoxesLayout(ink("day"));
  const night = codeBoxesLayout(ink("night"));
  assert.deepEqual(day.row, { flexDirection: "row", gap: 8 });
  assert.deepEqual([day.box.flex, day.box.height, day.box.borderWidth, day.box.borderColor, day.box.borderRadius, day.box.backgroundColor, day.box.textAlign, day.box.color], [1, 56, 1, "#45654e", 6, "#ffffff", "center", "#263528"]);
  assert.deepEqual([day.box.fontFamily, day.box.fontSize, night.box.borderColor, night.box.backgroundColor, night.box.color], ["DMMono_500Medium", 22, "#7c89a6", "#0b1220", "#e8ecf5"]);
  assert.equal(day.box.fontWeight, "700", "asked at 600: the 500 file made bold; a 500 ask has no bold mark");
  assert.deepEqual([day.cursor.borderColor, night.cursor.borderColor, day.cursor.borderWidth], ["#45654e", "#ffde59", 2]);
  assert.deepEqual([day.wrong.borderColor, night.wrong.borderColor, day.wrong.borderWidth], ["#7a3b20", "#ffc4ac", 2]);
});

test("typing and delete reach the screen with the box's number; a long text comes whole", () => {
  const got: unknown[] = [];
  const p = { ...base, digits: ["1", "2", "", "", "", ""], onType: (i: number, t: string) => got.push([i, t]), onBack: (i: number) => got.push(["back", i]) };
  codeBoxProps(2, p).onChangeText!("5");
  codeBoxProps(0, p).onChangeText!("123456");
  codeBoxProps(2, p).onKeyPress!({ nativeEvent: { key: "Backspace" } } as never);
  codeBoxProps(1, p).onKeyPress!({ nativeEvent: { key: "Backspace" } } as never);   // a full box: nothing
  assert.deepEqual(got, [[2, "5"], [0, "123456"], ["back", 2]]);
});

test("box 1 alone asks for the SMS's code; number keys, ids, held, no maxLength", () => {
  const p = { ...base, testID: "signin-digit", held: true };
  assert.deepEqual([codeBoxProps(0, p).autoComplete, codeBoxProps(0, p).textContentType], ["sms-otp", "oneTimeCode"]);
  for (let i = 0; i < 6; i++) {
    const b = codeBoxProps(i, p);
    assert.deepEqual([b.keyboardType, b.testID, b.editable, b.maxLength], ["number-pad", `signin-digit-${i + 1}`, false, undefined]);
    if (i) assert.deepEqual([b.autoComplete, b.textContentType], ["off", "none"]);
  }
});

test("six inputs named Digit 1 to Digit 6; wrong marks them all as not valid", () => {
  const html = draw(<CodeBoxes {...base} digits={["4", "", "", "", "", ""]} testID="signin-digit" />);
  assert.equal((html.match(/<input/g) ?? []).length, 6);
  for (let n = 1; n <= 6; n++) assert.ok(html.includes(`aria-label="Digit ${n}"`) && html.includes(`data-testid="signin-digit-${n}"`), String(n));
  assert.ok(!html.includes("aria-invalid"));
  assert.equal((draw(<CodeBoxes {...base} wrong />).match(/aria-invalid="true"/g) ?? []).length, 6);
});

const edges = (html: string) => [...html.matchAll(/<input[^>]*style="([^"]*)"/g)].map((m) => m[1].match(/border-top-width:(\d)px/)?.[1] + " " + m[1].match(/border-top-color:([^;]+)/)?.[1]);

test("the cursor's edge is painted at cursorAt; wrong wins over it on all six", () => {
  const at = edges(draw(<CodeBoxes {...base} cursorAt={0} />));
  assert.deepEqual([at[0], at[1]], ["2 rgba(69,101,78,1.00)", "1 rgba(69,101,78,1.00)"]);
  assert.deepEqual(edges(draw(<CodeBoxes {...base} cursorAt={0} wrong />)), Array(6).fill("2 rgba(122,59,32,1.00)"));
});

test("held boxes keep full opacity; the cursor is asked for at focusAt and not for null", () => {
  assert.ok(!draw(<CodeBoxes {...base} held digits={["1", "2", "3", "4", "5", "6"]} />).includes("opacity"));
  const focused = (html: string) => [...html.matchAll(/<input[^>]*>/g)].map((m) => /autofocus/i.test(m[0]));
  assert.deepEqual(focused(draw(<CodeBoxes {...base} focusAt={2} />)), [false, false, true, false, false, false]);
  assert.deepEqual(focused(draw(<CodeBoxes {...base} focusAt={null} />)), Array(6).fill(false));
});

test("a key, a paste and delete on the drawn boxes reach the screen", () => {
  const got: unknown[] = [];
  let tree: React.ReactElement<{ children: React.ReactElement<{ onChangeText: (t: string) => void; onKeyPress: (e: unknown) => void }>[] }> | null = null;
  const Grab = () => { tree = CodeBoxes({ ...base, onType: (i, t) => got.push([i, t]), onBack: (i) => got.push(["back", i]) }) as never; return tree; };
  draw(<Grab />);
  const boxes = tree!.props.children;
  boxes[2].props.onChangeText("5");
  boxes[0].props.onChangeText("123456");
  boxes[2].props.onKeyPress({ nativeEvent: { key: "Backspace" } });
  assert.deepEqual(got, [[2, "5"], [0, "123456"], ["back", 2]]);
});
