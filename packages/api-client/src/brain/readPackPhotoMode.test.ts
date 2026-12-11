import { test } from "node:test";
import assert from "node:assert/strict";
import { readPackPhotoMode } from "./readPackPhotoMode";

// A fake rpc only: no test ever sends an ask to the server.
const fake = (data: unknown, error: unknown = null) => {
  const seen: unknown[] = [];
  return { seen, c: { rpc: async (name: string, args: unknown) => { seen.push([name, args]); return { data, error }; } } as never };
};

test("the mode comes back", async () => {
  const f = fake({ ok: true, mode: "must" });
  assert.equal(await readPackPhotoMode("k-1", f.c), "must");
  assert.deepEqual(f.seen, [["get_pack_photo_mode_v1", { p_kitchen: "k-1" }]]);
});

test("an unknown word is null", async () => {
  assert.equal(await readPackPhotoMode("k-1", fake({ ok: true, mode: "auto" }).c), null);
  assert.equal(await readPackPhotoMode("k-1", fake({ ok: true, mode: null }).c), null);
});

test("no function gives null", async () => {
  assert.equal(await readPackPhotoMode("k-1", fake(null, { code: "PGRST202", message: "Could not find the function" }).c), null);
});

test("offline gives null, never a throw", async () => {
  assert.equal(await readPackPhotoMode("k-1", { rpc: async () => { throw new TypeError("offline"); } } as never), null);
});
