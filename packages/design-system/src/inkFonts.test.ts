import assert from "node:assert";
import test from "node:test";
import fs from "node:fs";
import path from "node:path";
import { inkFont, inkFontFiles, inkDisplaySizes, type InkFontKind } from "./inkFonts";
import { FontFamilies } from "./typography";

// Foundation F1 (docs/parity): the font files are made from web's own files. This test is the lock: every font web is
// measured to draw, in every captured state, must have its file here, picked by web's own rules.
const root = path.join(__dirname, "..", "..", "..");
const fontsDir = path.join(__dirname, "..", "assets", "fonts");
const KIND: Record<string, InkFontKind> = { "Anek Latin": "body", "Bricolage Grotesque": "display", "DM Mono": "mono", "Caveat": "hand" };

const checked = (): Record<string, string>[] => {
  // The fonts have their own web commit (inkFonts.ts names it); the colours may move on without them (N-03 took ink.ts to b4f22419).
  const commit = /Source: web ([0-9a-f]{40})/.exec(fs.readFileSync(path.join(__dirname, "inkFonts.ts"), "utf8"))![1];
  const file = path.join(root, "docs", "parity", "evidence", "fonts", commit.slice(0, 7), "font-check.csv");
  const lines = fs.readFileSync(file, "utf8").split("\n").filter((l) => l && !l.startsWith("#"));
  const head = lines[0].split(",");
  return lines.slice(1).map((l) => Object.fromEntries(l.split(",").map((v, i) => [head[i], v])));
};

test("fonts: the list and the folder hold the same files", () => {
  const onDisk = fs.readdirSync(fontsDir).filter((f) => f.endsWith(".ttf")).map((f) => f.slice(0, -4)).sort();
  assert.deepStrictEqual(onDisk, [...inkFontFiles].sort());
  assert.ok(onDisk.length >= 10);
});

test("fonts: every font web is measured to draw has its file, picked by web's rules", () => {
  const rows = checked();
  assert.ok(rows.length >= 40, `only ${rows.length} measured uses`);
  for (const r of rows) {
    const got = inkFont(KIND[r.family], Number(r.asked_weight), Number(r.size_px));
    const what = `${r.family} ${r.asked_weight} at ${r.size_px}px (${r.example_state})`;
    assert.strictEqual(got.fontFamily + ".ttf", r.made_file, what);
    assert.strictEqual(got.exact, true, what);
    assert.strictEqual(got.fontWeight === "700", r.browser_fakes_bold === "yes", what);
    assert.notStrictEqual(r.result, "differs", `${what}: the made file does not draw as web does`);
  }
});

test("fonts: web's limits", () => {
  assert.strictEqual(inkFont("body", 700, 16).fontFamily, "AnekLatin_600SemiBold");      // web holds Anek Latin at 600
  assert.strictEqual(inkFont("body", 900, 17).fontFamily, "AnekLatin_600SemiBold");
  assert.strictEqual(inkFont("body", 400, 14).fontFamily, "AnekLatin_400Regular");
  assert.strictEqual(inkFont("display", 800, 11).fontFamily, "BricolageGrotesque_800ExtraBold_12");   // optical size starts at 12
  assert.strictEqual(inkFont("display", 700, 24).fontFamily.startsWith("BricolageGrotesque_"), true);
  assert.deepStrictEqual(inkFont("mono", 700, 14), { fontFamily: "DMMono_500Medium", fontWeight: "700", exact: true });   // the browser fakes this bold from 500
  assert.deepStrictEqual(inkFont("mono", 400, 12), { fontFamily: "DMMono_400Regular", exact: true });
  assert.deepStrictEqual(inkFont("hand", 600, 34), { fontFamily: "Caveat_600SemiBold", exact: true });
});

test("fonts: a display size with no file takes the nearest and says so", () => {
  const sizes = inkDisplaySizes[800];
  const gap = sizes[0] + 1.5 === sizes[1] ? sizes[0] + 0.75 : sizes[0] + 1.5;
  if (!sizes.includes(gap)) assert.strictEqual(inkFont("display", 800, gap).exact, false);
});

test("fonts: every name the older screens use is a real file", () => {
  for (const [role, name] of Object.entries(FontFamilies)) assert.ok((inkFontFiles as readonly string[]).includes(name), `${role}: ${name} has no font file`);
});

// W1-17: sizes the locked drawings (web b91fcdf) use for the display font that had no file.
test("fonts: the locked drawings' display sizes have their own files", () => {
  for (const [weight, size] of [[700, 20], [700, 21], [700, 30], [800, 17]] as const) {
    const got = inkFont("display", weight, size);
    assert.strictEqual(got.exact, true, `${weight} at ${size}`);
    assert.strictEqual(got.fontFamily, `BricolageGrotesque_${weight}${weight === 700 ? "Bold" : "ExtraBold"}_${size}`);
  }
});

// W1-17b: the width rule's two limits. A browser rounds widths a little differently from version to version.
test("fonts: every made file is as wide as web's (gap under 0.05 % or under 0.1 px) with no solid pixel apart", () => {
  for (const r of checked()) {
    const web = Number(r.web_width_px), gap = Math.abs(web - Number(r.made_width_px));
    const what = `${r.made_file}: ${gap.toFixed(3)} px on ${web}`;
    assert.ok(gap < Math.max(0.1, 0.0005 * web), what);
    assert.ok(Math.abs(Number(r.gap_pct) - (gap / web) * 100) < 0.001, `${what}: the percent column`);
    assert.strictEqual(r.solid_pixels, "0", what);
  }
});
