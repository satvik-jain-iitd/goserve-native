import "../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import { startAlerts, wireAlertServer } from "./App";

test("rider wireAlertServer: calls configureAlertServer only when both url and anon key are present", () => {
  const calls: Array<[string, string]> = [];
  const rec = (u: string, k: string) => { calls.push([u, k]); return true; };

  assert.equal(wireAlertServer("", "", rec), false);
  assert.equal(wireAlertServer("https://example.supabase.co", "", rec), false);
  assert.equal(wireAlertServer("", "public-anon-placeholder", rec), false);
  assert.deepEqual(calls, []);

  assert.equal(wireAlertServer("https://example.supabase.co", "public-anon-placeholder", rec), true);
  assert.deepEqual(calls, [["https://example.supabase.co", "public-anon-placeholder"]]);
});

test("rider startAlerts: calls beatPhone once after configureAlertServer succeeds, skips when unconfigured", () => {
  const order: string[] = [];
  const cfg = () => { order.push("configure"); return true; };
  const beat = () => { order.push("beat"); return true; };

  assert.equal(startAlerts("", "", cfg, beat), false);
  assert.deepEqual(order, []);

  assert.equal(startAlerts("https://example.supabase.co", "public-anon-placeholder", cfg, beat), true);
  assert.deepEqual(order, ["configure", "beat"]);
});
