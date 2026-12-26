// T3 (section 16, staff push) & GoServe build/locked-design device_save_v1:
// customer sends { app, kind, address } with no version; staff apps add version: "2".
// kept(id, key) is called only when the server answer has both id and key.
import { test } from "node:test";
import assert from "node:assert/strict";
import { keepSessionIn, useServer, type KeyValue } from "./live";
import { forgetDevice, registerDevice } from "./livePush";

const mem = (): KeyValue => { const m = new Map<string, string>(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => { m.set(k, v); }, removeItem: (k) => { m.delete(k); } }; };
useServer("https://tmxyiz-test.example", "anon"); keepSessionIn(mem());
const sent: Array<[string, string]> = [];
let nextAnswer: { body: unknown; status?: number } = { body: { ok: true } };
globalThis.fetch = (async (url: string | URL, init?: RequestInit) => {
  sent.push([String(url), String(init?.body ?? "")]);
  return new Response(JSON.stringify(nextAnswer.body), { status: nextAnswer.status ?? 200, headers: { "content-type": "application/json" } });
}) as unknown as typeof fetch;
const phone = { platform: "android" as const, token: "tok-1" };

test("T3: the customer's device_save_v1 body has app, kind, address and no version", async () => {
  sent.length = 0;
  nextAnswer = { body: { ok: true } };
  assert.equal(await registerDevice(phone), true);
  assert.equal(await registerDevice(phone, "customer"), true);
  assert.deepEqual(sent, [
    ["https://tmxyiz-test.example/rest/v1/rpc/device_save_v1", '{"p":{"app":"customer","kind":"android","address":"tok-1"}}'],
    ["https://tmxyiz-test.example/rest/v1/rpc/device_save_v1", '{"p":{"app":"customer","kind":"android","address":"tok-1"}}'],
  ]);
});

test("T3: a staff app's device_save_v1 body also says which app and version 2", async () => {
  sent.length = 0;
  nextAnswer = { body: { ok: true } };
  for (const app of ["kitchen", "rider", "admin"] as const) await registerDevice(phone, app);
  assert.deepEqual(sent.map(([, b]) => JSON.parse(b)), [
    { p: { app: "kitchen", kind: "android", address: "tok-1", version: "2" } },
    { p: { app: "rider", kind: "android", address: "tok-1", version: "2" } },
    { p: { app: "admin", kind: "android", address: "tok-1", version: "2" } },
  ]);
});

test("device_save_v1: calls kept(id, key) only when answer is ok with both id and key", async () => {
  const got: Array<[number, string]> = [];
  nextAnswer = { body: { ok: true, id: 7, key: "k-7" } };
  assert.equal(await registerDevice(phone, "kitchen", (id, key) => got.push([id, key])), true);
  assert.deepEqual(got, [[7, "k-7"]]);

  nextAnswer = { body: { ok: true, id: 7 } };
  assert.equal(await registerDevice(phone, "kitchen", (id, key) => got.push([id, key])), true);
  nextAnswer = { body: { ok: true, key: "k-7" } };
  assert.equal(await registerDevice(phone, "kitchen", (id, key) => got.push([id, key])), true);
  assert.deepEqual(got, [[7, "k-7"]]);

  nextAnswer = { body: { ok: false, id: 8, key: "k-8" } };
  assert.equal(await registerDevice(phone, "kitchen", (id, key) => got.push([id, key])), false);
  nextAnswer = { body: { message: "down" }, status: 500 };
  assert.equal(await registerDevice(phone, "kitchen", (id, key) => got.push([id, key])), false);
  assert.deepEqual(got, [[7, "k-7"]]);
});

test("device_forget_v1: sends p_address and p_app (default customer), skips empty token, fails on error/refusal/timeout", async () => {
  sent.length = 0;
  assert.equal(await forgetDevice(null), true);
  assert.equal(sent.length, 0);

  nextAnswer = { body: { ok: true, left: 0 } };
  assert.equal(await forgetDevice("tok-1"), true);
  assert.equal(await forgetDevice("tok-1", 2000, "kitchen"), true);
  assert.equal(await forgetDevice("tok-1", 2000, "rider"), true);
  assert.deepEqual(sent, [
    ["https://tmxyiz-test.example/rest/v1/rpc/device_forget_v1", '{"p_address":"tok-1","p_app":"customer"}'],
    ["https://tmxyiz-test.example/rest/v1/rpc/device_forget_v1", '{"p_address":"tok-1","p_app":"kitchen"}'],
    ["https://tmxyiz-test.example/rest/v1/rpc/device_forget_v1", '{"p_address":"tok-1","p_app":"rider"}'],
  ]);

  nextAnswer = { body: { ok: false } };
  assert.equal(await forgetDevice("tok-1", 2000, "kitchen"), false);
  nextAnswer = { body: { message: "down" }, status: 500 };
  assert.equal(await forgetDevice("tok-1", 2000, "kitchen"), false);

  const prev = globalThis.fetch;
  globalThis.fetch = (() => new Promise(() => {})) as unknown as typeof fetch;
  try {
    assert.equal(await forgetDevice("tok-1", 20, "rider"), false);
  } finally {
    globalThis.fetch = prev;
  }
});
