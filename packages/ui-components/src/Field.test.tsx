// P-06: the field (card P 2.6; drawings v3-003-d, v3-003-n, mm-006w-d).
import "../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ink } from "@goserve/design-system";
import { Field, fieldInputProps, fieldLayout, fieldRoom } from "./Field";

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

test("typing and wrong edges; the typed words never move", () => {
  assert.deepEqual([day.typing, night.typing], [{ borderWidth: 2, borderColor: "#45654e" }, { borderWidth: 2, borderColor: "#ffde59" }]);
  assert.deepEqual([day.wrong, night.wrong], [{ borderWidth: 2, borderColor: "#7a3b20" }, { borderWidth: 2, borderColor: "#ffc4ac" }]);
  assert.deepEqual(fieldRoom({}), { paddingLeft: 12, paddingRight: 12 });
  assert.deepEqual(fieldRoom({ typing: true }), { paddingLeft: 11, paddingRight: 11 });
  assert.equal(fieldRoom({ plus91: true }).paddingLeft, 64);
  for (const plus91 of [false, true]) for (const typing of [false, true]) for (const wrong of [false, true]) {
    const x = (typing ? 2 : 1) + (wrong ? 2 : 0) + fieldRoom({ plus91, typing, wrong }).paddingLeft;
    assert.equal(x, plus91 ? 65 : 13);
  }
});

test("what the input gets: +91's number keys, held, the key's submit, other props", () => {
  const go = () => {};
  const p = fieldInputProps({ plus91: true, onSubmit: go, value: "98", placeholder: "10 digit number" });
  assert.deepEqual([p.keyboardType, p.autoComplete, p.editable, p.onSubmitEditing, p.value, p.placeholder, p.maxLength], ["number-pad", "tel-national", true, go, "98", "10 digit number", undefined]);
  assert.equal(fieldInputProps({ held: true }).editable, false);
  assert.equal(fieldInputProps({ keyboardType: "email-address" }).keyboardType, "email-address");
});

test("one control, named by its label; +91 is not in the value; no clear button", () => {
  const html = draw(<Field label="Mobile" plus91 value="9800000000" onChangeText={() => {}} placeholder="10 digit number" testID="mobile" />);
  assert.equal((html.match(/<input|<textarea/g) ?? []).length, 1);
  const id = html.match(/id="([^"]+)"[^>]*>Mobile</)?.[1];
  assert.ok(id && html.includes(`aria-labelledby="${id}"`), html);
  assert.ok(html.includes(">+91<") && html.includes('value="9800000000"') && html.includes('data-testid="mobile"'), html);
  assert.ok(!html.includes('role="button"') && !html.includes("<button"));
  assert.ok(!draw(<Field label="Email" />).includes("+91"));
});
