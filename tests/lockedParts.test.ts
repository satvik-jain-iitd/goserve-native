// P-10: one guard over the new locked-design parts. It holds each part file as it lands, and keeps the staff apps off them.
// It does not hold a pressable's role or a typed colour's web line: each part's own test does.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.join(__dirname, "..");
const PARTS = ["Icons", "BusyBar", "Ask", "AskAnswer", "FoodPhoto", "Go", "Pair", "Field", "SearchBox", "CodeBoxes", "Reel", "Sheet", "FoldRow"];
const STAFF = ["kitchen", "rider", "admin-ops"];
const BANNED = ["fontWeight", "elevation", "SafeAreaView", "Palette", "aspectRatio", "android_ripple"];
const SRC = path.join(ROOT, "packages/ui-components/src");
const CAPPED = /maxFontSizeMultiplier=\{\s*(?:LETTER_CAP|1\.3)\s*\}/;

/** Each opening tag of `names`, `Animated.` ones too, to its closing `>` (braces and quotes skipped). `useRef<TextInput>` is not one. */
const tags = (src: string, names: string): string[] => [...src.matchAll(new RegExp(`(?<![\\w$])<(?:Animated\\.)?(?:${names})(?=[\\s/>])`, "g"))].map((m) => {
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

/** Every module string: what follows `from`, `import` or `require(`. */
const paths = (src: string): string[] => [...src.matchAll(/\b(?:from|import|require)\s*\(?\s*["']([^"']+)["']/g)].map((m) => m[1]);

export const partFaults = (raw: string): string[] => {
  const src = code(raw);
  return [
    ...BANNED.filter((w) => new RegExp(`\\b${w}\\b`).test(src)),
    ...(paths(src).some((p) => /\bapps\/|^@goserve\/app-/.test(p)) ? ["import from apps/"] : []),
    ...tags(src, "Text|TextInput").filter((t) => !CAPPED.test(t)).map((t) => `no letter cap: ${t.slice(0, 40)}`),
    ...tags(src, "Image").filter((t) => !t.includes("fadeDuration={0}")).map((t) => `image fades in: ${t.slice(0, 40)}`),
  ];
};

const PKG = `["']@goserve/ui-components["']`;

/** How a staff file reaches a new part: by name, as the whole package, or by a deep path. */
export const staffImports = (raw: string, names: string[] = partNames()): string[] => {
  const src = code(raw);
  const named = [
    ...src.matchAll(new RegExp(`(?:import|export)\\s+(?:type\\s+)?\\{([^}]*)\\}\\s*from\\s*${PKG}`, "g")),
    ...src.matchAll(new RegExp(`\\{([^}]*)\\}\\s*=\\s*require\\(\\s*${PKG}`, "g")),
  ].flatMap((m) => m[1].split(",").map((n) => n.trim().replace(/^type\s+/, "").split(/\s+as\s+|\s*:\s*/)[0])).filter((n) => names.includes(n));
  const whole = new RegExp(`\\*(?:\\s+as\\s+\\w+)?\\s+from\\s*${PKG}|[\\w$]\\s*=\\s*require\\(\\s*${PKG}`).test(src);
  const deep = paths(src).filter((p) => p.startsWith("@goserve/ui-components/") || new RegExp(`ui-components/src/(?:${PARTS.join("|")})(?:\\.tsx?)?$`).test(p));
  return [...named, ...(whole ? ["the whole package"] : []), ...deep];
};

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

/** Every name the part files give out: the staff apps may import none of them. */
const partNames = (): string[] => PARTS.map((p) => path.join(SRC, `${p}.tsx`)).filter((f) => fs.existsSync(f)).flatMap((f) => exported(fs.readFileSync(f, "utf8")));

/** A name a new part gives out that another file of the package gives out too. */
export const clashes = (files: Record<string, string>): string[] => {
  const from = new Map<string, string[]>();
  for (const [file, src] of Object.entries(files)) for (const n of new Set(exported(src))) from.set(n, [...(from.get(n) ?? []), file]);
  return [...from].filter(([, f]) => f.length > 1 && f.some((x) => PARTS.includes(x))).map(([n, f]) => `${n}: ${f.join(", ")}`);
};

test("no new part gives out a name the package already gives out", () => {
  assert.deepEqual(clashes({ InkSheet: "export const sheetLayout = 1;", Sheet: "export function sheetLayout() {}" }), ["sheetLayout: InkSheet, Sheet"]);
  const all = [...fs.readFileSync(path.join(SRC, "index.ts"), "utf8").matchAll(/export \* from "\.\/([A-Za-z]+)"/g)].map((m) => m[1]);
  const read = (name: string) => fs.readFileSync(path.join(SRC, fs.existsSync(path.join(SRC, `${name}.tsx`)) ? `${name}.tsx` : `${name}.ts`), "utf8");
  assert.deepEqual(clashes(Object.fromEntries(all.map((n) => [n, read(n)]))), []);
});

test("the guard catches each fault", () => {
  for (const word of BANNED) assert.deepEqual(partFaults(`const a = { ${word}: 1 };`), [word]);
  assert.deepEqual(partFaults('import x from "../../../apps/customer/src/x";'), ["import from apps/"]);
  assert.equal(partFaults("<Text style={s}>a</Text>").length, 1);
  assert.equal(partFaults('<TextInput onPress={() => a > b} value="x>y" />').length, 1);
  assert.deepEqual(partFaults("// no fontWeight here\n<Text style={s} maxFontSizeMultiplier={1.3}>a</Text>"), []);
  assert.deepEqual(staffImports('import {\n  InkButton, Sheet as S, type Field,\n} from "@goserve/ui-components";', ["Sheet", "Field"]), ["Sheet", "Field"]);
  assert.deepEqual(staffImports('import { InkButton } from "@goserve/ui-components";'), []);
});

test("the guard catches the faults the first one let through (P-10b)", () => {
  assert.equal(partFaults("<Animated.Text style={s}>a</Animated.Text>").length, 1);
  assert.deepEqual(partFaults("const first = useRef<TextInput>(null);"), []);
  assert.equal(partFaults("<Text maxFontSizeMultiplier={2}>a</Text>").length, 1);
  assert.equal(partFaults("<TextInput maxFontSizeMultiplier={0} />").length, 1);
  assert.deepEqual(partFaults("<Text maxFontSizeMultiplier={LETTER_CAP}>a</Text>"), []);
  for (const line of ['const x = require("../../../apps/customer/x");', 'import x from "@goserve/app-customer/src/x";', 'import "../../../apps/customer/x";'])
    assert.deepEqual(partFaults(line), ["import from apps/"], line);
  assert.equal(partFaults("<Image source={a} />").length, 1);
  assert.equal(partFaults("<Animated.Image source={a} />").length, 1);
  assert.deepEqual(partFaults("<Image source={a} fadeDuration={0} />"), []);
  assert.deepEqual(partFaults("const a = { android_ripple: 1 };"), ["android_ripple"]);

  const staff = (line: string) => staffImports(line, ["SheetFrame", "SheetTitle"]);
  assert.deepEqual(staff('const { SheetFrame: F } = require("@goserve/ui-components");'), ["SheetFrame"]);
  assert.deepEqual(staff('export { SheetTitle } from "@goserve/ui-components";'), ["SheetTitle"]);
  for (const line of ['import * as UI from "@goserve/ui-components";', 'export * from "@goserve/ui-components";', 'const UI = require("@goserve/ui-components");'])
    assert.deepEqual(staff(line), ["the whole package"], line);
  assert.deepEqual(staff('import x from "@goserve/ui-components/src/Sheet";'), ["@goserve/ui-components/src/Sheet"]);
  assert.deepEqual(staff('const x = require("../../../../packages/ui-components/src/Sheet");'), ["../../../../packages/ui-components/src/Sheet"]);
  assert.deepEqual(staff('import x from "../../../../packages/ui-components/src/InkSheet";'), []);
  // The staff list comes from the part files' own export lines.
  for (const name of ["SheetTitle", "YellowNote", "LETTER_CAP", "fieldLayout"])
    assert.deepEqual(staffImports(`import { ${name} } from "@goserve/ui-components";`), [name]);
});

test("each new part file keeps the rules", () => {
  const bad = PARTS.flatMap((p) => {
    const f = path.join(SRC, `${p}.tsx`);
    return fs.existsSync(f) ? partFaults(fs.readFileSync(f, "utf8")).map((why) => `${p}.tsx: ${why}`) : [];
  });
  assert.deepEqual(bad, []);
});

test("the staff apps import none of the new parts", () => {
  const bad = STAFF.flatMap((app) => files(path.join(ROOT, "apps", app)).flatMap((f) => staffImports(fs.readFileSync(f, "utf8")).map((n) => `${path.relative(ROOT, f)}: ${n}`)));
  assert.deepEqual(bad, []);
});
