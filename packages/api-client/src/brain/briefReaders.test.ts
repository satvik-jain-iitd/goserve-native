import { test } from "node:test";
import assert from "node:assert/strict";
import { BRIEF_READERS, readBriefDay } from "./briefReaders";

// A recording fake: from(t) and rpc(n) give a chain that keeps every call and answers "no table". No server is touched.
const recorder = () => {
  const tables: string[] = [], selects: [string, string][] = [], calls: string[] = [];
  const chain = (t: string): object => {
    const q: object = new Proxy({}, {
      get: (_, k) => k === "then"
        ? (ok: (r: unknown) => unknown) => Promise.resolve({ data: null, error: { code: "PGRST205", message: "Could not find the table" } }).then(ok)
        : (...a: unknown[]) => { if (k === "select") selects.push([t, String(a[0])]); calls.push(`${t}.${String(k)}(${a.map((x) => JSON.stringify(x)).join(",")})`); return q; },
    });
    return q;
  };
  const c = { from: (t: string) => (tables.push(t), chain(t)), rpc: (n: string) => (tables.push(`rpc:${n}`), chain(n)) } as never;
  return { c, tables, selects, calls };
};

test("the notebook reader asks one India day", async () => {
  const r = recorder();
  await BRIEF_READERS.notebook("2026-12-10", r.c);
  assert.ok(r.calls.includes('orders.gte("created_at","2026-12-10T00:00:00+05:30")'), r.calls.join("\n"));
  assert.ok(r.calls.includes('orders.lt("created_at","2026-12-11T00:00:00+05:30")'));
});

test("no extra line yet", async () => {
  assert.deepEqual(await BRIEF_READERS.extraCameIn("2026-12-10"), []);
});

test("no personal column is asked", async () => {
  const r = recorder();
  const out = await readBriefDay("2026-12-10", r.c);
  assert.equal(out.day, "2026-12-10");
  assert.ok(r.selects.length > 0);
  for (const [t, cols] of r.selects) {
    if (t === "kitchens" && cols === "id, name") continue;
    assert.doesNotMatch(cols, /name|phone|address|lat|lng/, `${t}: ${cols}`);
  }
});

test("rider_pings is never asked", async () => {
  const r = recorder();
  await readBriefDay("2026-12-10", r.c);
  assert.ok(!r.tables.includes("rider_pings"));
});
