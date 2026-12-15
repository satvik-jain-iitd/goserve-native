import { test } from "node:test";
import assert from "node:assert/strict";
import { codeWord, failLine, paceMinOf, refuse, ridePoints, Stop, tally } from "./dry-run";

// Offline only: the pure parts of the dry run. No test ever calls a server.
const jwt = (claims: object) => `x.${Buffer.from(JSON.stringify(claims)).toString("base64url")}.y`;
const TEST = "https://tmxyizabc.supabase.co";

test("the guard lets only the test server with its public key through", () => {
  assert.equal(refuse(TEST, jwt({ ref: "tmxyizabc", role: "anon" })), null);
});

test("the guard refuses any other server, production first", () => {
  assert.match(refuse("https://vpuumnabc.supabase.co", jwt({ ref: "vpuumnabc", role: "anon" })) ?? "", /not the test server/);
  assert.match(refuse("https://example.com", jwt({ ref: "example", role: "anon" })) ?? "", /not the test server/);
  assert.match(refuse("", "k") ?? "", /not set/);
});

test("the guard refuses a key that is not the anon key, or not for this server", () => {
  assert.match(refuse(TEST, jwt({ ref: "tmxyizabc", role: "service_role" })) ?? "", /not the public/);
  assert.match(refuse(TEST, jwt({ ref: "vpuumnabc", role: "anon" })) ?? "", /not for this server/);
  assert.match(refuse(TEST, "not-a-token") ?? "", /cannot be read/);
});

test("the printer never prints an id or an email", () => {
  const rows = [{ id: "eb06af37-2083-4baf-b039-98839074ed83", email: "someone@example.com", address: "12 Main Road" }];
  const out = [tally("orders placed", rows, 6), failLine("place", Object.assign(new Error("someone@example.com eb06af37"), { code: "Bad Code someone@example.com" })),
    failLine("place", new Error("order eb06af37-2083 for someone@example.com")), failLine("rate", { code: "not_served" }), failLine("x", new Stop("the rider was not given the order"))].join("\n");
  assert.equal(tally("orders placed", rows, 6), "orders placed: 1 of 6");
  assert.doesNotMatch(out, /@|eb06af37|Main Road/);
  assert.match(out, /not_served/);
  assert.equal(codeWord("someone@example.com"), "?");
  assert.equal(codeWord("too_many_tags"), "too_many_tags");
});

// DR-PACE: the pace and the rider's two stops on the way.
test("PACE_MIN: unset or 0 is no pace; a whole number is minutes; anything else is refused", () => {
  assert.equal(paceMinOf(undefined), 0);
  assert.equal(paceMinOf(""), 0);
  assert.equal(paceMinOf("0"), 0);
  assert.equal(paceMinOf("5"), 5);
  for (const bad of ["-1", "2.5", "5m", "abc", "61"]) assert.equal(paceMinOf(bad), null, bad);
});

test("the ride: halfway between the kitchen and the drop, then about 70 m past the drop pin", () => {
  const r = ridePoints({ lat: 12.9, lng: 77.6 }, { lat: 12.901, lng: 77.6 });
  assert.ok(Math.abs(r.half.lat - 12.9005) < 1e-9 && r.half.lng === 77.6, "halfway");
  assert.ok(Math.abs(r.near.lat - 12.9016) < 1e-9 && r.near.lng === 77.6);
  const m = (r.near.lat - 12.901) * 111_195;   // metres per degree of latitude
  assert.ok(m > 60 && m < 80, `${m} m`);
});
