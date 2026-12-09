// Guard for a fault found on the Android rig (10 Dec 2026, commit 1844a09): an Image styled with a percent width and
// aspectRatio drew the logo at the picture's own size, about 250 high. A browser drew it right, so only Android showed it.
// An Image's box is given in numbers; aspectRatio is left to Views, where Android and a browser agree.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.join(__dirname, "..");
const files = (dir: string): string[] => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? (["node_modules", "android", "ios"].includes(e.name) ? [] : files(path.join(dir, e.name))) : /\.tsx$/.test(e.name) && !/\.test\./.test(e.name) ? [path.join(dir, e.name)] : []);

test("android styles: no Image takes its height from aspectRatio", () => {
  const bad: string[] = [];
  for (const base of ["apps", "packages"]) for (const f of files(path.join(ROOT, base))) {
    const src = fs.readFileSync(f, "utf8");
    // an <Image ... style={{ ... aspectRatio ... }} /> written in place
    for (const m of src.matchAll(/<(?:Animated\.)?Image\b[^>]*?aspectRatio/gs)) bad.push(`${path.relative(ROOT, f)}: ${m[0].slice(0, 60).replace(/\s+/g, " ")}`);
  }
  assert.deepEqual(bad, []);
});
