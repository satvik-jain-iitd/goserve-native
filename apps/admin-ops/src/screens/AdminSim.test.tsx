import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AdminSim, memorySim, countsLine, groupLine, tickLine } from "./AdminSim";

test("AdminSim: web words, two groups and Start over", () => {
  const html = renderToStaticMarkup(React.createElement(AdminSim, { initial: { ok: true, enabled: false, kitchens: 10, kitchens_real: 2, riders: 40, riders_real: 3, riders_online: 28, dishes: 120 } }));
  for (const w of ["Synthetic only. Real kitchens, riders and orders never change.", "10 kitchens · 40 riders (28 online) · 120 dishes", "City moves every minute", "Demo mode", "Tick now", "Kitchens", "10 synthetic · 2 real", "Kitchen scenario", "Turns away 5% · sold out 3% · slow 10%", "Seed the kitchens", "Riders", "40 synthetic · 3 real", "Rider scenario", "4 per kitchen · 70% online · drops out 2%", "Seed the riders", "Start over", "Reset the city"]) assert.ok(html.includes(w), w);
});

test("AdminSim: never places an order", () => {
  const html = renderToStaticMarkup(React.createElement(AdminSim, { initial: { ok: true } }));
  for (const gone of ["Fire", "Synthetic Order", "Rajma"]) assert.ok(!html.includes(gone), gone);
});

test("memorySim: seed, tick, reset keep counts and touch nothing else", async () => {
  const call = memorySim();
  assert.equal((await call("status", {})).kitchens, 0);
  assert.equal((await call("tick", {})).skipped, true, "the city is off");
  const k = await call("seed_kitchens", {});
  assert.deepEqual([k.kitchens, k.dishes], [10, 120]);
  const r = await call("seed_riders", { riders_per_kitchen: 4, online_pct: 70 });
  assert.deepEqual([r.riders, r.riders_online], [40, 28]);
  assert.equal((await call("enable", {})).enabled, true);
  assert.equal((await call("tick", {})).riders_moved, 28);
  assert.equal((await call("knobs", { demo: true })).knobs?.demo, true);
  const gone = await call("reset", {});
  assert.deepEqual([gone.kitchens, gone.riders, gone.dishes], [10, 40, 120]);
  assert.equal((await call("status", {})).riders, 0);
});

test("AdminSim lines", () => {
  assert.equal(countsLine({ ok: true }), "0 kitchens · 0 riders (0 online) · 0 dishes");
  assert.equal(groupLine(undefined, undefined), "0 synthetic · 0 real");
  assert.equal(tickLine({ ok: true, skipped: true }), "Tick: the city is off, nothing moved.");
  assert.equal(tickLine({ ok: true, riders_moved: 3, kitchens_flipped: 1, dishes_flipped: 2, riders_flipped: 1 }), "Tick: 3 riders moved, 1 kitchen flipped, 2 dishes flipped, 1 rider flipped.");
});
