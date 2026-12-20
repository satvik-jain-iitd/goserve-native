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

// CR-0026 (web b4f22419): walnut brown in place of the error red. The numbers are the ones web's commit names.
const lum = (hex: string): number => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (x: string, y: string): number => { const [a, b] = [lum(x), lum(y)].sort((p, q) => q - p); return (a + 0.05) / (b + 0.05); };

test("ink: CR-0026 walnut, error in Day and Night, a fill with white words, and the Night edge", () => {
  const d = inkColor.day, n = inkColor.night;
  assert.deepStrictEqual([d.error, n.error, d.mdErrorFill, n.mdErrorFill, d.mdOnError, n.mdOnError], ["#7a3b20", "#e8a98a", "#7a3b20", "#7a3b20", "#ffffff", "#ffffff"]);
  assert.strictEqual(contrast(d.mdError, d.mdBackground).toFixed(2), "6.72");     // the error line on the Day page
  assert.strictEqual(contrast(n.mdError, n.mdBackground).toFixed(2), "9.34");     // light walnut on the Night page
  assert.strictEqual(contrast(d.mdOnError, d.mdErrorFill).toFixed(2), "8.49");    // white words on the fill, both looks
  assert.strictEqual(contrast(n.mdOnError, n.mdErrorFill).toFixed(2), "8.49");
  assert.strictEqual(contrast(n.error, n.raised).toFixed(2), "7.41");             // the Night edge against the sheet
  assert.deepStrictEqual(inkShadow.night.errorFillEdge, [{ offsetX: 0, offsetY: 0, blurRadius: 0, spreadDistance: 1.5, color: "#e8a98a", inset: true }]);
  assert.notStrictEqual(d.nonveg, d.error, "the non-veg mark keeps its own colour");
});

test("ink: CR-0026, no old error red is typed anywhere in apps or packages", () => {
  const bad = /#(BA1A1A|B42318|B3261E|FF8A80)\b/i;
  const hits: string[] = [];
  const walk = (dir: string): void => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      if (e.name === "node_modules" || e.name.startsWith(".")) continue;
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (/\.(ts|tsx|js|json)$/.test(e.name) && bad.test(fs.readFileSync(p, "utf8"))) hits.push(path.relative(root, p));
    }
  };
  walk(path.join(root, "apps"));
  walk(path.join(root, "packages"));
  assert.deepStrictEqual(hits.filter((h) => !h.endsWith("ink.test.ts")), []);
});
