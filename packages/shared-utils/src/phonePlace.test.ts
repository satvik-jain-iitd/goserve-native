// R4b (group R): a token read for a forget waits at most 2 s, then goes on with no token; a read for saving a row keeps no
// limit (a first token may need the network). The one place is deviceToken in phonePlace.ts; every caller says which read it is.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { deviceToken, orNullAfter } from "./phonePlace";

const src = (p: string) => readFileSync(join(__dirname, "../../..", p), "utf8");

test("R4b: a read that never answers gives null at the limit, not before", async () => {
  const t0 = Date.now();
  const hung = new Promise<string>((r) => setTimeout(() => r("hung"), 500));   // a limit that never fires fails here, not by a stuck run
  assert.equal(await Promise.race([orNullAfter(new Promise<string>(() => {}), 40), hung]), null);
  const took = Date.now() - t0;
  assert.ok(took >= 35 && took < 1000, String(took));
});

test("R4b: a quick read gives its answer at once; a read that fails gives null at once", async () => {
  let t0 = Date.now();
  assert.deepEqual(await orNullAfter(Promise.resolve({ token: "t1" }), 5000), { token: "t1" });
  assert.ok(Date.now() - t0 < 1000);
  t0 = Date.now();
  assert.equal(await orNullAfter(Promise.reject(new Error("no push service")), 5000), null);
  assert.ok(Date.now() - t0 < 1000);
});

test("R4b: deviceToken puts the 2 s limit on a forget read only; off a phone both reads give null, as before", async () => {
  const s = src("packages/shared-utils/src/phonePlace.ts");
  const fn = s.slice(s.indexOf("export function deviceToken("), s.indexOf("async function readToken("));
  assert.match(fn, /return why === "forget" \? orNullAfter\(readToken\(\), 2000\) : readToken\(\);/);
  assert.equal(await deviceToken(), null);
  assert.equal(await deviceToken("forget"), null);
});

test("R4b: every token read for a forget says so; every read for a save keeps no limit", () => {
  const reads: [string, number, number][] = [   // file, forget reads, save reads
    ["apps/kitchen/src/screens/KitchenGate.tsx", 1, 1],
    ["apps/kitchen/src/App.tsx", 0, 1],
    ["apps/rider/src/screens/RiderGate.tsx", 1, 0],
    ["apps/rider/src/lib/dutyPlace.ts", 0, 1],
    // the alerts switch waits for the token: forgetDevice(null) is true, so a read that gave up would show "off" while the row stays
    ["apps/customer/src/App.tsx", 2, 2],
  ];
  for (const [file, forget, save] of reads) {
    const s = src(file);
    assert.equal(s.split('deviceToken("forget")').length - 1, forget, `${file} forget`);
    assert.equal(s.split("deviceToken()").length - 1, save, `${file} save`);
  }
  assert.ok(src("apps/customer/src/App.tsx").includes("if (apiClient.live && !(await livePush.forgetDevice(pushToken ?? (await deviceToken())?.token ?? null))) { setAlertsError("), "the switch's read has no limit");
});
