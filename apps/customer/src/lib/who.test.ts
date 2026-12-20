// FND-0188 (S19): who is signed in is read at the start and again after each sign-in at the wall (web App.tsx 1088-1104
// reads it at each page load; 651-671 reads the saved rows when signedIn turns true). Then come the help number and the saved rows.
import test from "node:test";
import assert from "node:assert/strict";
import type { liveAuth } from "@goserve/api-client";
import type { SavedAddress } from "./addresses";
import { accountGoogle, accountName, readWho } from "./who";

const ROW: SavedAddress = { id: "a1", label: "Home", address: "C-4, Green Park Extension", pin: "110016", lat: 28.5677, lng: 77.2432, last_used_at: "2026-12-10T10:00:00Z" };
const PRIYA: liveAuth.Who = { signedIn: true, phone: "9876543210", name: "Priya Sharma", email: "priya@example.com" };
const GUEST: liveAuth.Who = { signedIn: false, phone: null, name: null, email: null };
const settle = () => new Promise((r) => setImmediate(r));

function rig(who: liveAuth.Who | null) {
  const got: string[] = [];
  const asked: string[] = [];
  const api = {
    signedIn: async () => who,
    supportPhone: async () => { asked.push("help"); return "1800111222"; },
    listAddresses: async () => { asked.push("rows"); return [ROW]; },
  };
  const apply = {
    signedIn: (v: boolean) => got.push(`signedIn ${v}`),
    who: (w: liveAuth.Who) => got.push(`who ${w.phone} ${w.name} ${w.email}`),
    supportPhone: (p: string | null) => got.push(`help ${p}`),
    saved: (list: SavedAddress[]) => got.push(`rows ${list.map((r) => r.id).join(",")}`),
  };
  return { api, apply, got, asked };
}

test("a signed-in customer at the start gets who, then the help number and the saved rows", async () => {
  const r = rig(PRIYA);
  readWho(r.api, r.apply, false);
  await settle();
  assert.deepEqual(r.got, ["signedIn true", "who 9876543210 Priya Sharma priya@example.com", "help 1800111222", "rows a1"]);
});

test("a guest at the start is told no, and nothing more is read", async () => {
  const r = rig(GUEST);
  readWho(r.api, r.apply, false);
  await settle();
  assert.deepEqual(r.got, ["signedIn false", "who null null null"]);
  assert.deepEqual(r.asked, []);
});

test("after a sign-in at the wall the read runs again and fills the phone, name, help number and saved rows", async () => {
  const r = rig(PRIYA);
  readWho(r.api, r.apply, true);
  await settle();
  assert.deepEqual(r.got, ["signedIn true", "who 9876543210 Priya Sharma priya@example.com", "help 1800111222", "rows a1"]);
});

test("after a sign-in a failed read changes nothing: the customer is not sent back to the wall", async () => {
  const r = rig(GUEST);   // signedIn() gives a guest when the read fails (client.ts signedIn catch)
  readWho(r.api, r.apply, true);
  await settle();
  assert.deepEqual(r.got, []);
  assert.deepEqual(r.asked, []);
});

test("a read stopped before it ends changes nothing", async () => {
  const r = rig(PRIYA);
  readWho(r.api, r.apply, false)();
  await settle();
  assert.deepEqual(r.got, []);
});

test("the stand-in (no live login) reads nothing", async () => {
  const r = rig(null);
  readWho(r.api, r.apply, false);
  await settle();
  assert.deepEqual(r.got, []);
});

test("S22b accountName (web lib/auth.ts 6-7, d7bd130): the Google name, else the email; a guest, or a phone sign-in with neither, has none", () => {
  assert.equal(accountName({ signedIn: true, name: "Asha Verma", email: "a@example.com" }), "Asha Verma");
  assert.equal(accountName({ signedIn: true, name: null, email: "a@example.com" }), "a@example.com");
  assert.equal(accountName({ signedIn: true, name: "", email: "" }), null);
  assert.equal(accountName({ signedIn: false, name: "Asha Verma", email: "a@example.com" }), null);
});

test("S22c accountGoogle: a live build signs in with Google like the wall; a mock build opens the code sheet; a failure says why, a closed sheet says nothing", async () => {
  let calls = 0;
  const said = (r: { ok: true } | { ok: false; message: string | null }) => async () => { calls++; return r; };
  assert.deepEqual(await accountGoogle(false, said({ ok: true })), { kind: "sheet" });
  assert.equal(calls, 0);                                               // a mock build never asks Google
  assert.deepEqual(await accountGoogle(true, said({ ok: true })), { kind: "done" });
  assert.deepEqual(await accountGoogle(true, said({ ok: false, message: null })), { kind: "none" });
  assert.deepEqual(await accountGoogle(true, said({ ok: false, message: "Could not sign in with Google. Try again." })), { kind: "error", line: "Could not sign in with Google. Try again." });
  assert.equal(calls, 3);
});

// CR-0002 (web 4142eb3b): a saved sign-in and no server is not an answer about the login.
test("an unreachable server with a saved sign-in: the no-internet screen, the sign-in kept; after a sign-in it changes nothing", async () => {
  const OFF: liveAuth.Who = { ...GUEST, offline: true };
  const got: string[] = [];
  const r = rig(OFF);
  readWho(r.api, { ...r.apply, offline: () => got.push("offline") }, false);
  await settle();
  assert.deepEqual([r.got, got, r.asked], [[], ["offline"], []], "not signed out, nothing more read");
  const again = rig(OFF);
  const got2: string[] = [];
  readWho(again.api, { ...again.apply, offline: () => got2.push("offline") }, true);
  await settle();
  assert.deepEqual([again.got, got2], [[], []]);
});
