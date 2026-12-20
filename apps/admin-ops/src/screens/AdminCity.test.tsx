import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

// react-native-web draws a Modal in a portal, which a static render cannot see. Show its children in place.
const modalPath = require.resolve("react-native-web/dist/cjs/exports/Modal");
require(modalPath);
require.cache[modalPath]!.exports = { __esModule: true, default: ({ children }: { children?: React.ReactNode }) => React.createElement(React.Fragment, null, children) };
const { AdminCity, cityTitle, cityBack } = require("./AdminCity") as typeof import("./AdminCity");
import * as city from "../lib/city";

const html = (view: import("./AdminCity").CityView = { kind: "list" }) => renderToStaticMarkup(React.createElement(AdminCity, { view }));
const GOOD = { name: "Danapur Hub", address: "Saguna More, Danapur", city: "Patna", phone: "9811000000", pins: "801503, 801503", opensAt: "10:00", closesAt: "22:00" };

test("City list: web's groups, counts and row lines", () => {
  city.resetCity();
  const h = html();
  for (const w of ["Kitchens", "1 open · 1 closed", "Patna · 800001 · chef", "Riders", "1 online · 1 off", "Raju Kumar", "Online", "Offline", "Admin · satvik.jain@iitdalumni.com", "Owner", "+ Add a kitchen", "+ Add a person"]) assert.ok(h.includes(w), w);
  for (const gone of ["Kitchen Hubs", "Fleet Riders", "ONLINE", "25.6120"]) assert.ok(!h.includes(gone), gone);
});

test("Kitchen rules: the web limits and words", () => {
  assert.deepEqual(city.parsePins("800001, 80001 800001 abc"), { pins: ["800001"], bad: ["80001", "abc"] });
  assert.equal(city.kitchenProblem({ ...GOOD, name: "A" }), "The kitchen name must be 2 to 60 characters.");
  assert.equal(city.kitchenProblem({ ...GOOD, phone: "1234567890" }), "The phone must be ten digits and start with 6, 7, 8 or 9.");
  assert.equal(city.kitchenProblem({ ...GOOD, pins: "8000" }), "Pin codes are six digits. Check: 8000");
  assert.equal(city.kitchenProblem({ ...GOOD, pins: "" }), "Give the kitchen at least one pin code.");
  assert.equal(city.kitchenProblem({ ...GOOD, closesAt: "10:00" }), "The opening time and the closing time must be different.");
  assert.equal(city.kitchenProblem(GOOD), null);
  assert.equal(city.riderProblem("", "9811000000"), "Type the rider's name.");
  assert.equal(city.riderProblem("Raju", "98110"), "Type a 10-digit mobile number.");
  assert.equal(city.kitchenLine({ city: null, pin_codes: [] }, [], 0), "No pin code yet");
});

test("Add a kitchen: saved, shown in the list, a repeat name is refused", () => {
  city.resetCity();
  assert.equal(city.addKitchen(GOOD), null);
  assert.equal(city.addKitchen(GOOD), "A kitchen with this name already exists.");
  const h = html();
  assert.ok(h.includes("Danapur Hub") && h.includes("Patna · 801503"));
  assert.ok(h.includes("1 open · 2 closed"));
  const form = html({ kind: "add" });
  for (const w of ["Kitchen name", "City", "Address", "Phone", "Pin codes", "Opens at", "Closes at", "Save kitchen", "Set the location"]) assert.ok(form.includes(w), w);
});

test("One kitchen: facts, staff, menu, and Remove turns it Off without deleting it", () => {
  city.resetCity();
  const on = html({ kind: "kitchen", id: "kitchen-1" });
  for (const w of ["Pin codes", "800001", "11:00 to 23:00", "Edit details", "Staff", "chef@goserve.in", "Menu", "Veg Thali", "Leaving GoServe", "Asks twice", "Remove this kitchen", "Call Central Hub #1"]) assert.ok(on.includes(w), w);
  assert.ok(!on.includes("Turn kitchen back on"));
  city.removeKitchen("kitchen-1", "satvik@goserve.in", "2026-12-01T10:00:00Z");
  const off = html({ kind: "kitchen", id: "kitchen-1" });
  for (const w of ["This kitchen is off.", "Turned off by satvik, 1 Dec", "Staff were taken off when this kitchen was turned off.", "Turn kitchen back on"]) assert.ok(off.includes(w), w);
  assert.ok(!off.includes("Remove this kitchen"));
  assert.ok(html().includes("Off"), "it stays in the city list");
  city.turnKitchenOn("kitchen-1");
  assert.equal(city.stateOf(city.readCity().kitchens[0]), "Closed");
});

test("Add a person: a new person is an invite; a rider needs a name and a number", () => {
  city.resetCity();
  const at = "2026-12-01T10:00:00Z";
  assert.equal(city.addPerson("cook2@x.in", "kitchen", null, undefined, at).error, "Pick a role, and a kitchen for kitchen staff.");
  assert.equal(city.addPerson("r@x.in", "rider", null, { name: "", phone: "" }, at).error, "Type the rider's name.");
  assert.deepEqual(city.addPerson("Cook2@x.in", "kitchen", "kitchen-1", undefined, at), { error: null, invited: true });
  const k = html({ kind: "kitchen", id: "kitchen-1" });
  assert.ok(k.includes("1 · 1 invited") && k.includes("cook2@x.in") && k.includes("not signed in yet"));
  const form = html({ kind: "addperson" });
  for (const w of ["Email", "Role", "Kitchen staff", "Rider", "Admin", "Not now", "Add person"]) assert.ok(form.includes(w), w);
  assert.ok(form.indexOf(">Not now<") < form.indexOf(">Add person<"), "forward on the right");
});

test("People: the owner cannot be removed; a rider with no name is marked", () => {
  city.resetCity();
  const s0 = city.readCity();
  assert.equal(city.removePerson(s0.people[0]), "The owner account cannot be removed.");
  assert.equal(city.removePerson(s0.people.find((p) => p.user_id === "rider-2")!), null);
  assert.ok(!html().includes("Amit Sharma"));
  city.readCity().riders[0].name = null;
  assert.ok(html().includes("Name and number missing"));
  assert.equal(city.setRiderDetails("rider-1", "Raju Kumar", "98110 99887"), null);
  assert.equal(city.readCity().riders[0].phone, "9811099887");
});

test("Inner views: the title and where Back goes", () => {
  city.resetCity();
  assert.equal(cityTitle({ kind: "kitchen", id: "kitchen-2" }), "Kankarbagh Hub #2");
  assert.equal(cityTitle({ kind: "addperson" }), "Add a person");
  assert.deepEqual(cityBack({ kind: "adddish", id: "kitchen-1" }), { kind: "kitchen", id: "kitchen-1" });
  assert.deepEqual(cityBack({ kind: "add" }), { kind: "list" });
  assert.ok(html({ kind: "adddish", id: "kitchen-1" }).includes("Add dish"));
});

// ---- 6-S28: the dish editor reads and saves the cost ----
const { menuCostsOf, saveCostThen } = require("./AdminCity") as typeof import("./AdminCity");
const COSTS = [
  { dishId: "d-dal", costPaise: 3800, fromDay: "2026-12-01", savedAt: "2026-12-01T06:00:00Z" },
  { dishId: "d-dal", costPaise: 4200, fromDay: "2026-12-05", savedAt: "2026-12-05T06:00:00Z" },
];

test("6-S28: the menu gets today's cost of each dish", () => {
  assert.deepEqual(menuCostsOf(COSTS, ["d-dal", "d-rice"], "2026-12-03"), { "d-dal": 3800, "d-rice": null });
});

test("6-S28: a saved cost starts today and is read again", async () => {
  const saved: unknown[] = [];
  let reads = 0, rows: unknown = null, line: string | null = "old";
  await saveCostThen("d-dal", 4200, "2026-12-05", async (c) => (saved.push(c), true), async () => (reads++, COSTS), (r) => (rows = r), (l) => (line = l));
  assert.deepEqual(saved, [{ dishId: "d-dal", costPaise: 4200, fromDay: "2026-12-05" }]);
  assert.equal(reads, 1, "the costs are read again");
  assert.deepEqual([rows, line], [COSTS, null]);
  for (const answer of [null, { error: "The cost must be more than 0." }]) {
    let shown: string | null = null;
    await saveCostThen("d-dal", 4200, "2026-12-05", async () => answer, async () => COSTS, () => {}, (l) => (shown = l));
    assert.equal(shown, answer ? "The cost must be more than 0." : "Could not save the cost. Try again.");
  }
});

test("6-S28: no table, no field", () => {
  assert.equal(menuCostsOf(null, ["d-dal"], "2026-12-03"), undefined);
});

// 11-S23b: the menu check at the end of a kitchen's menu, live builds only.
const { menuCheckRowsOf, menuCheckReadOf, MenuCheckPart, MENU_CHECK_FAILED } = require("./AdminCity") as typeof import("./AdminCity");
const { apiClient } = require("@goserve/api-client") as typeof import("@goserve/api-client");
const KITCHEN = { id: "k-9", name: "Danapur Hub", city: "Patna", address: null, phone: null, pin_codes: [], opens_at: "10:00", closes_at: "22:00", open: true, active: true, loc: null };
const DISHES = [{ id: "d-dal", name: "Dal Tadka", price_paise: 9000 }, { id: "d-rice", name: "Jeera Rice", price_paise: 6000 }];
const LOADED = { rows: [
  { dishId: "d-dal", name: "Dal Tadka", plates: 40, kind: "star" as const, keptPerPlate: 6000, score: 4.5, ratings: 9, say: "keep" as const, verdict: "fell" as const },
  { dishId: "d-rice", name: "Jeera Rice", plates: 3, kind: "too_few" as const, keptPerPlate: null, score: null, ratings: 0, say: "wait" as const, verdict: null },
] };

test("11-S23b: one call per kitchen, with its id, hours and dishes; rows carry the price words", async () => {
  const asks: unknown[] = [];
  const rows = await menuCheckRowsOf(KITCHEN, DISHES, "2026-12-16T06:00:00Z", async (q) => (asks.push(q), LOADED));
  assert.deepEqual(asks, [{ now: "2026-12-16T06:00:00Z", kitchenId: "k-9", opensAt: "10:00", closesAt: "22:00",
    menu: [{ dishId: "d-dal", name: "Dal Tadka", pricePaise: 9000 }, { dishId: "d-rice", name: "Jeera Rice", pricePaise: 6000 }] }]);
  assert.equal(rows?.[0].price, "Before and after: fell");
  assert.equal(rows?.[1].price, undefined);
  assert.deepEqual(rows?.map((r) => [r.dishId, r.name, r.kind, r.plates, r.say]), [["d-dal", "Dal Tadka", "star", 40, "keep"], ["d-rice", "Jeera Rice", "too_few", 3, "wait"]]);
});

test("11-S23b: a null answer or a throw is null, never an empty list", async () => {
  assert.equal(await menuCheckRowsOf(KITCHEN, DISHES, "2026-12-16T06:00:00Z", async () => null), null);
  assert.equal(await menuCheckRowsOf(KITCHEN, DISHES, "2026-12-16T06:00:00Z", async () => { throw new Error("down"); }), null);
});

test("11-S23b: the rows reach MenuCheckList; null shows the error line; loading shows nothing", async () => {
  const rows = await menuCheckRowsOf(KITCHEN, DISHES, "2026-12-16T06:00:00Z", async () => LOADED);
  const shown = renderToStaticMarkup(React.createElement(MenuCheckPart, { rows }));
  assert.ok(shown.includes(">Dal Tadka<") && shown.includes(">Fine as it is <") && shown.includes(">Before and after: fell<"), shown);
  const failed = renderToStaticMarkup(React.createElement(MenuCheckPart, { rows: null }));
  assert.equal(MENU_CHECK_FAILED, "Could not load the menu check.");
  assert.ok(failed.includes(`>${MENU_CHECK_FAILED}<`) && failed.includes('role="alert"'), failed);
  assert.ok(!failed.includes("No menu check yet"));
  assert.equal(renderToStaticMarkup(React.createElement(MenuCheckPart, { rows: undefined })), "");
});

test("11-S23b: only a live build (or a test that gives one) reads the menu check", () => {
  const given = async () => null;
  assert.equal(menuCheckReadOf(false, undefined), null);
  assert.equal(menuCheckReadOf(false, given), given);
  assert.equal(typeof menuCheckReadOf(true, undefined), "function");
  assert.equal(apiClient.live, false, "tests run as a picture build");
  const k = city.readCity().kitchens[0];
  const page = html({ kind: "kitchen", id: k.id });
  assert.ok(!page.includes("menu-check") && !page.includes(MENU_CHECK_FAILED), "no menu check part in a picture build");
});

test("N-11 (CR-0024): the city list, a kitchen, the add forms and the edit sheet each sit in a scroll cue", () => {
  const pages: [string, string][] = [[html(), "city-cue"], [html({ kind: "kitchen", id: "kitchen-1" }), "kitchen-cue"], [html({ kind: "add" }), "add-kitchen-cue"], [html({ kind: "addperson" }), "add-person-cue"],
    [renderToStaticMarkup(React.createElement(AdminCity, { view: { kind: "kitchen", id: "kitchen-1" }, start: { editing: true } })), "edit-cue"]];
  for (const [h, id] of pages) { assert.match(h, new RegExp(`data-testid="${id}"`), id); assert.doesNotMatch(h, /See below/); }
});
