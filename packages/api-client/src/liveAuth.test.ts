import { test } from "node:test";
import assert from "node:assert/strict";
import { keepSessionIn, useServer, type KeyValue } from "./live";
import { claimDevice, emailState, emailWayOn, GUEST_KEY, leaveDevice, OWNER_KEY, otpWayOn, readMobileReady, sendCode, useFetch, wasSignedIn } from "./liveAuth";

const mem = (init: Record<string, string> = {}): KeyValue & { m: Map<string, string> } => {
  const m = new Map(Object.entries(init));
  return { m, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => { m.set(k, v); }, removeItem: (k) => { m.delete(k); } };
};
const answer = (status: number, body: unknown) => (async () => new Response(typeof body === "string" ? body : JSON.stringify(body), { status })) as typeof fetch;

test("the phone's holder (web deviceOwner): a new account clears the last one's place and draft; a guest never takes a real owner's phone", () => {
  const s = mem({ "gs-place": "x", "gs-draft": "y", "gs-theme": "dark" });
  assert.equal(claimDevice({ id: "u1", guest: false }, s), false);   // the first owner: nothing to clear
  assert.equal(s.getItem(OWNER_KEY), "u1");
  assert.equal(wasSignedIn(s), true);
  assert.equal(claimDevice({ id: "g9", guest: true }, s), false);   // a lost login: the owner's things wait
  assert.equal(s.getItem("gs-place"), "x");
  assert.equal(claimDevice({ id: "u2", guest: false }, s), true);   // another person signs in
  assert.equal(s.getItem("gs-place"), null);
  assert.equal(s.getItem("gs-theme"), "dark");                       // the phone's own settings stay
  s.setItem("gs-draft", "z"); leaveDevice(s);
  assert.equal(s.getItem("gs-draft"), null);
  assert.equal(s.getItem(OWNER_KEY), "u2");                          // story 1996: the owner mark stays
});

test("a guest finishing their own sign-in keeps the area and draft (story 1139)", () => {
  const s = mem({ [OWNER_KEY]: "g1", [GUEST_KEY]: "1", "gs-place": "x" });
  assert.equal(claimDevice({ id: "u1", guest: false }, s, true), false);
  assert.equal(s.getItem("gs-place"), "x");
  assert.equal(s.getItem(GUEST_KEY), null);
});

test("the sign-in ways: the setting wins, else the last read, else off", () => {
  assert.equal(otpWayOn(true, mem()), true);
  assert.equal(otpWayOn(null, mem({ "gs-otp-last": "1" })), true);
  assert.equal(otpWayOn(null, mem()), false);
  assert.equal(emailWayOn(false, mem({ "gs-email-last": "1" })), false);
  assert.equal(emailWayOn(null, mem({ "gs-email-last": "1" })), true);
});

test("the otp function: the server's words on a refusal, ours only for a lost network or an answer outside the contract", async () => {
  useServer("https://tmxyiz-test.example", "anon"); keepSessionIn(mem());
  const seen: { url: string; auth: string }[] = [];
  useFetch((async (url: string, init: RequestInit) => { seen.push({ url, auth: (init.headers as Record<string, string>).authorization }); return new Response(JSON.stringify({ ok: false, error: "too_many_sends", message: "Wait a minute." }), { status: 429 }); }) as unknown as typeof fetch);
  assert.deepEqual(await sendCode("9876543210"), { ok: false, error: "too_many_sends", message: "Wait a minute." });
  assert.equal(seen[0].url, "https://tmxyiz-test.example/functions/v1/otp/send");
  assert.equal(seen[0].auth, "Bearer anon");   // no login on the phone yet: the public key (the app makes a guest login when it opens)
  useFetch(answer(500, { ok: false, error: "otp_unavailable" }));
  assert.equal((await sendCode("9876543210") as { message: string }).message, "Codes are down for a moment. Try again in a minute.");
  useFetch(answer(502, "<html>"));
  assert.equal((await sendCode("9876543210") as { error: string }).error, "network");
  useFetch((async () => { throw new TypeError("offline"); }) as typeof fetch);
  assert.equal((await emailState("a@b.co") as { error: string }).error, "network");
  useFetch(answer(200, { ok: true, state: "password" }));
  assert.deepEqual(await emailState("a@b.co"), { ok: true, state: "password" });
  useFetch(answer(200, { ready: false }));
  assert.equal(await readMobileReady(), false);
  useFetch(answer(200, {}));
  assert.equal(await readMobileReady(), null);
});

test("Google in the app (web W6): the sheet's answer becomes the true line, with the way out where the mobile way is shown", async () => {
  const { googleSignIn } = await import("./liveAuth");
  assert.deepEqual(await googleSignIn("link", async () => "cancelled"), { ok: false, message: null });
  assert.deepEqual(await googleSignIn("link", async () => "noaccount", true), { ok: false, message: "There is no Google account on this phone. Continue with your mobile number instead." });
  assert.deepEqual(await googleSignIn("signin", async () => "noservices"), { ok: false, message: "Google sign-in does not work on this phone." });
  // N-16 (owner note 1, 20 Dec): the line names every other way the welcome shows
  const none = "There is no Google account on this phone.";
  assert.deepEqual(await googleSignIn("link", async () => "noaccount", { mobile: true, email: true }), { ok: false, message: `${none} Continue with your mobile number or email instead.` });
  assert.deepEqual(await googleSignIn("link", async () => "noaccount", { mobile: true, email: false }), { ok: false, message: `${none} Continue with your mobile number instead.` });
  assert.deepEqual(await googleSignIn("link", async () => "noaccount", { mobile: false, email: true }), { ok: false, message: `${none} Continue with your email instead.` });
  assert.deepEqual(await googleSignIn("link", async () => "noaccount", { mobile: false, email: false }), { ok: false, message: none });
  assert.deepEqual(await googleSignIn("signin", async () => null), { ok: false, message: "Google sign-in does not work on this phone." });
  assert.deepEqual(await googleSignIn("link", async () => "token-only"), { ok: false, message: "Could not sign in with Google. Try again." });
  assert.deepEqual(await googleSignIn("link", async () => "a b c"), { ok: false, message: "Could not sign in with Google. Try again." });
  // one at a time: a second tap while the sheet is open hears the same answer
  let asked = 0;
  const slow = () => new Promise<string>((r) => { asked++; setTimeout(() => r("cancelled"), 20); });
  const [a, b] = await Promise.all([googleSignIn("link", slow), googleSignIn("link", slow)]);
  assert.equal(asked, 1);
  assert.deepEqual(a, b);
});

test("CR-0002 (web 4142eb3b): a server not reached with a real user's sign-in on the phone is offline, never signed out", () => {
  const { AuthRetryableFetchError } = require("@supabase/supabase-js");
  const { offlineWho, unreachable } = require("./liveAuth");
  const net = new AuthRetryableFetchError("Failed to fetch", 0);
  const held = mem({ [OWNER_KEY]: "u1" }), guest = mem({ [OWNER_KEY]: "g1", [GUEST_KEY]: "1" });
  assert.ok(unreachable(net) && unreachable({ unreachable: true }) && !unreachable(new Error("bad jwt")));
  assert.equal(offlineWho(net, held).offline, true);
  assert.equal(offlineWho(net, guest).offline, undefined, "a phone with no sign-in to lose opens on the welcome");
  assert.equal(offlineWho(new Error("bad jwt"), held).offline, undefined);
  assert.equal(offlineWho(net, held).signedIn, false);
});
