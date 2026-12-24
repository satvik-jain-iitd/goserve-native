// P-10: one guard over the new locked-design parts. It holds each part file as it lands, and keeps the staff apps off them.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.join(__dirname, "..");
const PARTS = ["Icons", "BusyBar", "Ask", "AskAnswer", "FoodPhoto", "Go", "Pair", "Field", "SearchBox", "CodeBoxes", "Reel", "Sheet", "FoldRow"];
const NAMES = ["Ask", "FoodPhoto", "Go", "Pair", "BusyBar", "Field", "SearchBox", "CodeBoxes", "Reel", "Sheet", "SheetFrame", "Icon", "GoogleMark", "Rider", "FoldRow"];
const STAFF = ["kitchen", "rider", "admin-ops"];
const BANNED = ["fontWeight", "elevation", "SafeAreaView", "Palette", "aspectRatio"];

/** Each `<Text` and `<TextInput` opening tag, to its closing `>` (braces and quotes skipped). */
const tags = (src: string): string[] => [...src.matchAll(/<(?:Text|TextInput)(?=[\s/>])/g)].map((m) => {
  let depth = 0;
  let quote = "";
  let i = m.index! + m[0].length;
  for (; i < src.length; i++) {
    const c = src[i];
    if (quote) { if (c === quote) quote = ""; }
    else if (c === '"' || c === "'" || c === "`") quote = c;
    else if (c === "{") depth++;
    else if (c === "}") depth--;
    else if (c === ">" && !depth) break;
  }
  return src.slice(m.index, i + 1);
});

const code = (src: string) => src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");

export const partFaults = (raw: string): string[] => {
  const src = code(raw);
  return [
    ...BANNED.filter((w) => new RegExp(`\\b${w}\\b`).test(src)),
    ...(/from\s+["'][^"']*\bapps\//.test(src) ? ["import from apps/"] : []),
    ...tags(src).filter((t) => !t.includes("maxFontSizeMultiplier")).map((t) => `no letter cap: ${t.slice(0, 40)}`),
  ];
};

export const staffImports = (raw: string): string[] =>
  [...code(raw).matchAll(/import\s+(?:type\s+)?\{([^}]*)\}\s*from\s*["']@goserve\/ui-components["']/g)]
    .flatMap((m) => m[1].split(",").map((n) => n.trim().replace(/^type\s+/, "").split(/\s+as\s+/)[0]))
    .filter((n) => NAMES.includes(n));

const files = (dir: string): string[] => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? (["node_modules", "android", "ios"].includes(e.name) ? [] : files(path.join(dir, e.name))) : /\.tsx?$/.test(e.name) ? [path.join(dir, e.name)] : []);

/** The names a file gives out. */
export const exported = (raw: string): string[] => {
  const src = code(raw);
  return [
    ...[...src.matchAll(/export\s+(?:declare\s+)?(?:async\s+)?(?:const|function|class|type|interface|enum)\s+([A-Za-z0-9_]+)/g)].map((m) => m[1]),
    ...[...src.matchAll(/export\s+(?:type\s+)?\{([^}]*)\}/g)].flatMap((m) => m[1].split(",").map((n) => n.trim().split(/\s+as\s+/).pop()!).filter(Boolean)),
  ];
};

/** A name a new part gives out that another file of the package gives out too. */
export const clashes = (files: Record<string, string>): string[] => {
  const from = new Map<string, string[]>();
  for (const [file, src] of Object.entries(files)) for (const n of new Set(exported(src))) from.set(n, [...(from.get(n) ?? []), file]);
  return [...from].filter(([, f]) => f.length > 1 && f.some((x) => PARTS.includes(x))).map(([n, f]) => `${n}: ${f.join(", ")}`);
};

test("no new part gives out a name the package already gives out", () => {
  assert.deepEqual(clashes({ InkSheet: "export const sheetLayout = 1;", Sheet: "export function sheetLayout() {}" }), ["sheetLayout: InkSheet, Sheet"]);
  const src = path.join(ROOT, "packages/ui-components/src");
  const all = [...fs.readFileSync(path.join(src, "index.ts"), "utf8").matchAll(/export \* from "\.\/([A-Za-z]+)"/g)].map((m) => m[1]);
  const read = (name: string) => fs.readFileSync(path.join(src, fs.existsSync(path.join(src, `${name}.tsx`)) ? `${name}.tsx` : `${name}.ts`), "utf8");
  assert.deepEqual(clashes(Object.fromEntries(all.map((n) => [n, read(n)]))), []);
});

test("the guard catches each fault", () => {
  for (const word of BANNED) assert.deepEqual(partFaults(`const a = { ${word}: 1 };`), [word]);
  assert.deepEqual(partFaults('import x from "../../../apps/customer/src/x";'), ["import from apps/"]);
  assert.equal(partFaults("<Text style={s}>a</Text>").length, 1);
  assert.equal(partFaults('<TextInput onPress={() => a > b} value="x>y" />').length, 1);
  assert.deepEqual(partFaults("// no fontWeight here\n<Text style={s} maxFontSizeMultiplier={1.3}>a</Text>"), []);
  assert.deepEqual(staffImports('import {\n  InkButton, Sheet as S, type Field,\n} from "@goserve/ui-components";'), ["Sheet", "Field"]);
  assert.deepEqual(staffImports('import { InkButton } from "@goserve/ui-components";'), []);
});

test("each new part file keeps the rules", () => {
  const bad = PARTS.flatMap((p) => {
    const f = path.join(ROOT, "packages/ui-components/src", `${p}.tsx`);
    return fs.existsSync(f) ? partFaults(fs.readFileSync(f, "utf8")).map((why) => `${p}.tsx: ${why}`) : [];
  });
  assert.deepEqual(bad, []);
});

test("the staff apps import none of the new parts", () => {
  const bad = STAFF.flatMap((app) => files(path.join(ROOT, "apps", app)).flatMap((f) => staffImports(fs.readFileSync(f, "utf8")).map((n) => `${path.relative(ROOT, f)}: ${n}`)));
  assert.deepEqual(bad, []);
});
