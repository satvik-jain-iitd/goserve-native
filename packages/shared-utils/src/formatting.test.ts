import assert from "node:assert";
import test from "node:test";
import fs from "node:fs";
import path from "node:path";
import { RUPEE, rs, formatRupees, formatCurrencyINR, formatAmountINR } from "./formatting";

// Owner, 9 Dec 2026 (docs/parity/06-decisions.md, DEC-22): an amount is written "Rs 165". The rupee sign is not used.
const GAP = "\u00A0";   // a no-break space: a line never ends between "Rs" and the amount
const SIGN = "\u20B9";  // the rupee sign, written as a code so this file passes its own check

test("money: an amount is written with Rs and a no-break space", () => {
  assert.strictEqual(RUPEE, "Rs");
  assert.strictEqual(rs(165), `Rs${GAP}165`);
  assert.strictEqual(rs("5,000"), `Rs${GAP}5,000`);
});

test("money: formatRupees takes paise", () => {
  assert.strictEqual(formatRupees(16500), `Rs${GAP}165`);
  assert.strictEqual(formatRupees(149950), `Rs${GAP}1499.50`);
  assert.strictEqual(formatRupees(0), `Rs${GAP}0`);
});

test("money: formatCurrencyINR takes rupees and groups the Indian way", () => {
  assert.strictEqual(formatCurrencyINR(165), `Rs${GAP}165`);
  assert.strictEqual(formatCurrencyINR(1499.5), `Rs${GAP}1,500`);
  assert.strictEqual(formatCurrencyINR(1499.5, true), `Rs${GAP}1,499.50`);
  assert.strictEqual(formatCurrencyINR(125000), `Rs${GAP}1,25,000`);
  assert.strictEqual(formatCurrencyINR(NaN), `Rs${GAP}0`);
});

test("money: formatAmountINR is the number alone, for a bill row that carries no unit", () => {
  assert.strictEqual(formatAmountINR(300), "300");
  assert.strictEqual(formatAmountINR(1499.5, true), "1,499.50");
  assert.strictEqual(formatAmountINR(NaN), "0");
});

test("money: the rupee sign is nowhere in the product's source or tests", () => {
  const root = path.join(__dirname, "..", "..", "..");
  const found: string[] = [];
  const walk = (dir: string) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      if (e.name === "node_modules" || e.name.startsWith(".")) continue;
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (/\.(ts|tsx|js|jsx|json)$/.test(e.name)) {
        fs.readFileSync(p, "utf8").split("\n").forEach((line, i) => { if (line.includes(SIGN)) found.push(`${path.relative(root, p)}:${i + 1}`); });
      }
    }
  };
  for (const top of ["apps", "packages", "services"]) if (fs.existsSync(path.join(root, top))) walk(path.join(root, top));
  assert.deepStrictEqual(found, [], "write the amount with rs() or formatRupees() from @goserve/shared-utils");
});
