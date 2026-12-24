// P-06: the field (card P 2.6; drawings v3-003-d, v3-003-n, mm-006w-d).
import "../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ink } from "@goserve/design-system";
import { Field, fieldBoxes, fieldInputProps, fieldLayout } from "./Field";

const day = fieldLayout(ink("day"));
const night = fieldLayout(ink("night"));
const draw = (el: React.ReactElement) => {
  const error = console.error;
  console.error = () => {};
  try { return renderToStaticMarkup(el); } finally { console.error = error; }
};

test("label, frame, input and +91 by day", () => {
  assert.deepEqual(day.label, { fontFamily: "DMMono_400Regular", fontSize: 12, lineHeight: 17.4, includeFontPadding: false, color: "#46524a", marginBottom: 6 });
  assert.deepEqual([day.frame.height, day.frame.borderWidth, day.frame.borderColor, day.frame.borderRadius, day.frame.backgroundColor], [48, 1, "#45654e", 6, "#ffffff"]);
  assert.deepEqual([day.input.height, day.input.backgroundColor, day.input.borderRadius, day.input.fontFamily, day.input.fontSize, day.input.lineHeight], [44, "#ffffff", 6, "DMMono_400Regular", 18, undefined]);
  assert.deepEqual([day.cell.left, day.cell.top, day.cell.bottom, day.cell.width, day.cell.borderRightWidth, day.cell.borderColor], [0, 10, 10, 51, 1, "#45654e"]);
  assert.deepEqual([day.nine.fontFamily, day.nine.fontSize, day.nine.color], ["DMMono_400Regular", 16, "#46524a"]);
});

test("night has its own label, grounds and edge", () => {
  assert.deepEqual([night.label.color, night.nine.color], ["#a9b3c9", "#a9b3c9"]);
  assert.deepEqual([night.frame.backgroundColor, night.frame.borderColor, night.input.backgroundColor], ["#141c2e", "#7c89a6", "#0b1220"]);
});

const flat = (list: unknown[]) => Object.assign({}, ...list.flat().filter(Boolean)) as Record<string, number | string>;
const states = [false, true].flatMap((plus91) => [false, true].flatMap((typing) => [false, true].map((wrong) => ({ plus91, typing, wrong }))));

test("all eight states: the edges, one walnut edge while wrong, and nothing moves", () => {
  assert.deepEqual([day.typing, night.typing], [{ borderWidth: 2, borderColor: "#45654e" }, { borderWidth: 2, borderColor: "#ffde59" }]);
  assert.deepEqual([day.wrong, night.wrong], [{ borderWidth: 2, borderColor: "#7a3b20" }, { borderWidth: 2, borderColor: "#ffc4ac" }]);
  for (const state of states) {
    const { plus91, typing, wrong } = state;
    const b = fieldBoxes(ink("day"), state);
    const frame = flat(b.frame), input = flat(b.input), cell = flat(b.cell);
    const edge = typing && !wrong ? 2 : 1;
    const name = JSON.stringify(state);
    assert.deepEqual([frame.height, frame.borderWidth, frame.borderColor], [48, edge, "#45654e"], name);
    assert.deepEqual([input.borderWidth, input.borderColor], wrong ? [2, "#7a3b20"] : [0, undefined], name);
    assert.equal(edge + Number(input.borderWidth) + Number(input.paddingLeft), plus91 ? 65 : 13, `${name} words from the left`);
    assert.equal(edge + Number(input.borderWidth) + Number(input.paddingRight), 13, `${name} words from the right`);
    assert.deepEqual([edge + Number(cell.left), edge + Number(cell.top), 48 - 2 * edge - Number(cell.top) - Number(cell.bottom), cell.width], [1, 11, 26, 51], `${name} +91 stays`);
    assert.equal(cell.position, "absolute");
  }
  const at = (typing: boolean) => flat(fieldBoxes(ink("day"), { plus91: true, typing }).input).paddingLeft;
  assert.deepEqual([at(false), at(true)], [64, 63]);
  assert.deepEqual([day.frame.justifyContent, day.input.color, day.input.includeFontPadding, day.nine.lineHeight], ["center", "#263528", false, 23.2]);
});

test("what the input gets: +91's number keys, held, the key's submit, other props", () => {
  const go = () => {};
  const p = fieldInputProps({ plus91: true, onSubmit: go, value: "98", placeholder: "10 digit number" });
  assert.deepEqual([p.keyboardType, p.autoComplete, p.editable, p.onSubmitEditing, p.returnKeyType, p.value, p.placeholder, p.maxLength], ["number-pad", "tel-national", undefined, go, "go", "98", "10 digit number", undefined]);
  assert.equal(fieldInputProps({ held: true }).editable, false);
  assert.equal(fieldInputProps({ editable: false }).editable, false, "the caller's own stays");
  assert.equal(fieldInputProps({ keyboardType: "email-address" }).keyboardType, "email-address");
});

test("one control, named by its label; +91 is not in the value; no clear button", () => {
  const html = draw(<Field label="Mobile" plus91 value="9876543210" onChangeText={() => {}} placeholder="10 digit number" testID="mobile" />);
  assert.equal((html.match(/<input|<textarea/g) ?? []).length, 1);
  const id = html.match(/id="([^"]+)"[^>]*>Mobile</)?.[1];
  assert.ok(id && html.includes(`aria-labelledby="${id}"`), html);
  assert.ok(html.includes(">+91<") && html.includes('value="9876543210"') && html.includes('data-testid="mobile"'), html);
  assert.ok(!html.includes('role="button"') && !html.includes("<button"));
  assert.ok(!draw(<Field label="Email" />).includes("+91"));
});

test("drawn: wrong has a walnut edge of 2 on the input and 1 on the frame; muted words to fill in; held is read only at full strength", () => {
  const html = draw(<Field label="Mobile" plus91 wrong held placeholder="10 digit number" />);
  const input = html.match(/<input[^>]*>/)![0];
  assert.ok(input.includes("border-top-width:2px") && input.includes("border-top-color:rgba(122,59,32,1.00)") && input.includes("--placeholderTextColor:#46524a"), input);
  assert.ok(/readonly/i.test(input) && !input.includes("opacity"), input);
  assert.ok(html.includes("border-top-width:1px") && !html.includes("border-top-width:2px;border-right-width:2px;border-bottom-width:2px;border-left-width:2px;border-top-color:rgba(69"), html);
});

test("the caller's focus and blur are still called", () => {
  const got: string[] = [];
  let tree: React.ReactElement<{ children: React.ReactElement<{ children: React.ReactElement<{ onFocus: (e: unknown) => void; onBlur: (e: unknown) => void }>[] }>[] }> | null = null;
  const Grab = () => { tree = Field({ label: "x", onFocus: () => got.push("focus"), onBlur: () => got.push("blur") }) as never; return tree; };
  draw(<Grab />);
  const input = tree!.props.children[1].props.children[0];
  input.props.onFocus({});
  input.props.onBlur({});
  assert.deepEqual(got, ["focus", "blur"]);
});
