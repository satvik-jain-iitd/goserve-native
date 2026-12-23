// T3 (section 16, staff push): the phone row says which app it is, so the server can ring a closed staff app.
// For the customer the body is the same bytes as before; a staff app adds "app".
import { test } from "node:test";
import assert from "node:assert/strict";
import { keepSessionIn, useFetch, useServer, type KeyValue } from "./live";
import { registerDevice } from "./livePush";

const mem = (): KeyValue => { const m = new Map<string, string>(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => { m.set(k, v); }, removeItem: (k) => { m.delete(k); } }; };
useServer("https://tmxyiz-test.example", "anon"); keepSessionIn(mem());
const sent: Array<[string, string]> = [];
useFetch((async (url: string, init: RequestInit) => { sent.push([url, String(init.body)]); return new Response(JSON.stringify({ ok: true }), { status: 200 }); }) as unknown as typeof fetch);
const phone = { platform: "android" as const, token: "tok-1" };

test("T3: the customer's body is the same bytes as before, with no app key", async () => {
  sent.length = 0;
  assert.equal(await registerDevice(phone), true);
  assert.equal(await registerDevice(phone, "customer"), true);
  assert.deepEqual(sent, [
    ["https://tmxyiz-test.example/functions/v1/push/register", '{"platform":"android","token":"tok-1"}'],
    ["https://tmxyiz-test.example/functions/v1/push/register", '{"platform":"android","token":"tok-1"}'],
  ]);
});

test("T3: a staff app's body also says which app", async () => {
  sent.length = 0;
  for (const app of ["kitchen", "rider", "admin"] as const) await registerDevice(phone, app);
  assert.deepEqual(sent.map(([, b]) => JSON.parse(b)), [
    { platform: "android", token: "tok-1", app: "kitchen" },
    { platform: "android", token: "tok-1", app: "rider" },
    { platform: "android", token: "tok-1", app: "admin" },
  ]);
});
