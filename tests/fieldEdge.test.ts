// N-05 (web CR-0010, 6b068867): every text field's resting edge is the outline colour (the outlined button's edge),
// not the light outline-variant or the .ui-eg mix. A grep test: each field's style line names the outline colour.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = path.join(__dirname, "..");
const styleLine = (file: string, key: string) => {
  const line = fs.readFileSync(path.join(root, file), "utf8").split("\n").find((l) => new RegExp(`^\\s*${key}: \\{`).test(l));
  assert.ok(line, `${file}: no style ${key}`);
  return line!;
};
// [file, style key, the outline colour there, the light colours it must not use]
const FIELDS: [string, string, string, string[]][] = [
  ["apps/customer/src/screens/SignInSteps.tsx", "box", "borderColor: color.mdOutline,", ["mdOutlineVariant"]],
  ["apps/customer/src/screens/SignInSteps.tsx", "digit", "borderColor: color.mdOutline,", ["mdOutlineVariant"]],
  ["packages/ui-components/src/InkForm.tsx", "box", "borderColor: color.mdOutline,", ["mdOutlineVariant", "borderColor: eg"]],
  ["packages/ui-components/src/InkPinMap.tsx", "input", "borderColor: color.mdOutline,", ["borderColor: eg"]],
  ["packages/ui-components/src/InkPinMap.tsx", "bar", "borderColor: color.mdOutline,", ["borderColor: eg"]],
  ["packages/ui-components/src/InkPinMap.tsx", "barRule", "borderLeftColor: color.mdOutline", ["eg"]],
  ["apps/customer/src/screens/BillScreen.tsx", "codeBox", "borderColor: color.mdOutline,", ["mdOutlineVariant"]],
  ["apps/admin-ops/src/screens/AdminSettingsBlocks.tsx", "pct", "borderColor: Palette.forestGreen", ["Palette.muted"]],
  ["apps/admin-ops/src/screens/AdminSettingsBlocks.tsx", "input", "borderColor: Palette.forestGreen", ["Palette.muted"]],
];

test("field edge: every field's resting edge is the outline colour (CR-0010)", () => {
  for (const [file, key, want, bad] of FIELDS) {
    const line = styleLine(file, key);
    assert.ok(line.includes(want), `${file} ${key}: ${line.trim()}`);
    for (const b of bad) assert.ok(!line.includes(b), `${file} ${key} still uses ${b}`);
  }
  const form = fs.readFileSync(path.join(root, "packages/ui-components/src/InkForm.tsx"), "utf8");
  assert.ok(!/plain && \{ borderColor: tokens\.color\.mdOutlineVariant \}/.test(form), "InkInput plain: no light line");
  const codes = form.slice(form.indexOf("export const codeBoxLayout"));
  assert.ok(/^\s*box: \{[^\n]*borderColor: color\.mdOutline,/m.test(codes), "InkForm code boxes: the outline colour");
  // GoInput (old palette): the field and the veg badge take GoButton outline's edge, not the 12% line
  const go = fs.readFileSync(path.join(root, "packages/ui-components/src/GoInput.tsx"), "utf8");
  assert.ok(!go.includes("borderColor: Palette.border"), "GoInput: no light line");
});
