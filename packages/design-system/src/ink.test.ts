import assert from "node:assert";
import test from "node:test";
import fs from "node:fs";
import path from "node:path";
import { INK_WEB_COMMIT, ink, inkColor, inkFontStack, inkShadow, inkSize, inkWebName, type InkShadow, type InkTheme } from "./ink";

// Foundation F2 (docs/parity): native's tokens are made from web's, never typed. This test is the lock: ink.ts must
// hold exactly what Chromium resolved from web at the pinned commit, for Day and for Night.
type WebToken = { kind: "colour" | "size" | "shadow" | "text"; day: { value: string }; night: { value: string } };
const root = path.join(__dirname, "..", "..", "..");
const file = path.join(root, "docs", "parity", "evidence", "web", INK_WEB_COMMIT.slice(0, 7), "tokens.json");
const web: { web_commit: string; tokens: Record<string, WebToken> } = JSON.parse(fs.readFileSync(file, "utf8"));
const THEMES: InkTheme[] = ["day", "night"];

const key = (name: string): string => {
  const p = name.split("-");
  if (p[0] === "gs") p.shift();
  return p[0] + p.slice(1).map((x) => x[0].toUpperCase() + x.slice(1)).join("");
};
const flat = (layers: InkShadow): string =>
  layers.map((l) => `${l.color} ${l.offsetX}px ${l.offsetY}px ${l.blurRadius}px ${l.spreadDistance}px${l.inset ? " inset" : ""}`).join(", ");
const get = (o: object, k: string): unknown => (o as Record<string, unknown>)[k];

test("ink: made from the web commit the evidence file names", () => {
  assert.match(INK_WEB_COMMIT, /^[0-9a-f]{40}$/);
  assert.strictEqual(web.web_commit, INK_WEB_COMMIT);
});

test("ink: every web token is here, with web's value in Day and in Night", () => {
  const names = Object.keys(web.tokens);
  assert.ok(names.length >= 100, `only ${names.length} web tokens in the evidence file`);
  for (const name of names) {
    const t = web.tokens[name], k = key(name);
    assert.strictEqual(get(inkWebName, k), "--" + name, `--${name} has no name here`);
    for (const th of THEMES) {
      if (t.kind === "colour") assert.strictEqual(get(inkColor[th], k), t[th].value, `--${name} in ${th}`);
      else if (t.kind === "shadow") assert.strictEqual(flat(get(inkShadow[th], k) as InkShadow), t[th].value, `--${name} in ${th}`);
      else if (t.kind === "size") assert.strictEqual(`${get(inkSize, k)}px`, t[th].value, `--${name} in ${th}`);
      else assert.strictEqual(get(inkFontStack, k), t[th].value, `--${name} in ${th}`);
    }
  }
});

test("ink: nothing here that web does not have", () => {
  const all = new Set(Object.keys(web.tokens).map(key));
  const here = [inkColor.day, inkColor.night, inkShadow.day, inkShadow.night, inkSize, inkFontStack, inkWebName].flatMap((o) => Object.keys(o));
  for (const k of here) assert.ok(all.has(k), `${k} is not a web token`);
  assert.strictEqual(Object.keys(inkWebName).length, all.size);
});

test("ink: values read from web's tokens.css by eye, so a wrong evidence file cannot pass", () => {
  assert.strictEqual(inkColor.day.cream, "#e4e6d9");
  assert.strictEqual(inkColor.night.cream, "#0b1220");
  assert.strictEqual(inkColor.day.mdPrimary, "#45654e");
  assert.strictEqual(inkColor.night.mdPrimary, "#c8d888");      // Night: the action colour is lime, with ink text on it
  assert.strictEqual(inkColor.night.mdOnPrimary, "#263528");
  assert.strictEqual(inkColor.day.mdSurface, "#f7f3ef");
  assert.strictEqual(inkColor.day.statusAccepted, "#6b7f2e");
  assert.strictEqual(inkColor.night.statusAccepted, "#a3bd5a");
  assert.strictEqual(inkColor.day.disabledBg, "#dcdfd6");
  assert.strictEqual(inkSize.gutter, 20);
  assert.strictEqual(inkSize.tap, 44);
  assert.strictEqual(inkSize.radiusCard, 10);
  assert.strictEqual(inkSize.textXs, 13);
  assert.deepStrictEqual(inkShadow.day.shadowM, [{ offsetX: 0, offsetY: 8, blurRadius: 24, spreadDistance: 0, color: "rgba(38, 53, 40, 0.12)" }]);
  assert.strictEqual(inkShadow.day.elev1.length, 2, "a web shadow with two layers stays two layers");
});

test("ink: one call gives the tokens of a theme", () => {
  const t = ink("night");
  assert.strictEqual(t.theme, "night");
  assert.strictEqual(t.color, inkColor.night);
  assert.strictEqual(t.shadow, inkShadow.night);
  assert.strictEqual(t.size.gutter, 20);
});
