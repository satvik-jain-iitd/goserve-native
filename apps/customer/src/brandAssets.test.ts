import assert from "node:assert";
import test from "node:test";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

// The logo is web's own file, byte for byte (app/public/brand at web 62d2cf4, story 1949: GoServe as one word with the
// pin after it, 1477 x 246). An older lockup (1716 x 246, the pin between "Go" and "Serve") was in the app until 10 Dec 2026.
const md5 = (f: string) => crypto.createHash("md5").update(fs.readFileSync(path.join(__dirname, "..", "assets", "brand", f))).digest("hex");

test("brand: the two logo files are web's own", () => {
  assert.strictEqual(md5("lockup-day.png"), "ce03852ab7c8cab113002ef4244c2e18");
  assert.strictEqual(md5("lockup-night.png"), "f9ac8a2835595af9b3cb3deac8b60612");
});
