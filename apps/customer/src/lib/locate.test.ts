// The cause rules and the tap's read, held against web's own unit tests (app/tests/unit/locate.test.ts at 62d2cf4).
import test from "node:test";
import assert from "node:assert/strict";
import { currentPlace, locLine, locWhy, locWords, type LocShell, type Place } from "./addresses";

test("locWhy: web's causes, case by case", () => {
  assert.equal(locWhy({ code: 1, state: "denied" }), "denied");
  assert.equal(locWhy({ code: 2 }), "off");
  assert.equal(locWhy({ code: 3 }), "slow");
  assert.equal(locWhy(new Error("no_geolocation")), "none");   // story 1530: an error with no code is not called "off"
  assert.equal(locWhy(null), "none");
  assert.equal(locWhy({ code: 1, state: "denied" }, "denied"), "still");
  assert.equal(locWhy({ code: 1, state: "denied" }, "still"), "still");
  assert.equal(locWhy({ code: 1, state: "denied" }, "off"), "denied");
  assert.equal(locWhy({ code: 2 }, "denied"), "off");
  assert.equal(locWhy({ code: 1, state: "granted" }), "off");                       // allowed, so it is the phone's switch
  assert.equal(locWhy({ code: 1, state: "prompt", app: true }), "refused");         // a plain no to the phone's popup
  assert.equal(locWhy({ code: 1, state: "prompt" }), "either");
  assert.equal(locWhy({ code: 1, state: "unknown" }, "either"), "again");
  assert.equal(locWhy({ code: 2, switchOff: true }), "switchOff");
});

test("locLine and locWords: web's words", () => {
  assert.equal(locLine(locWhy({ code: 1, state: "denied" }), "search above"), "Location is blocked for GoServe. Allow location for GoServe in settings, or search above.");
  assert.deepEqual(locWords(locWhy({ code: 1, state: "denied" }, "denied"), "search above"), { title: "Still blocked for GoServe", sub: "Allow location for GoServe in settings, or search above." });
  assert.equal(locLine(locWhy({ code: 2 }), "search for your address"), "Your phone's location may be off. Turn it on, or search for your address.");
  assert.equal(locLine(locWhy({ code: 3 }), "search above"), "Your phone has not found you yet. Try again, or search above.");
  assert.equal(locLine("either", "search above"), "Location is off or not allowed. Turn on location and allow GoServe in settings, or search above.");
  assert.deepEqual(locWords("again", "search above"), { title: "Still no location for GoServe", sub: "Turn on location and allow GoServe in settings, or search above." });
  assert.equal(locLine("refused", "search for your address"), "You did not allow location. Allow it when your phone asks, or search for your address.");
  assert.equal(locLine("switchOff", "search for your address"), "Your phone's location is off. Turn it on, or search for your address.");
});

const HERE: Place = { lat: 25.61, lng: 85.14 };
const shell = (o: Partial<LocShell> & { states?: string[] } = {}): LocShell & { reads: number[]; asked: number } => {
  const states = [...(o.states ?? ["granted"])];
  const me = {
    inShell: true, reads: [] as number[], asked: 0,
    state: async () => (states.length > 1 ? states.shift()! : states[0]),
    ask: async () => { me.asked++; return states.length > 1 ? states.shift()! : states[0]; },
    on: async () => "on",
    read: async (ms: number) => { me.reads.push(ms); return HERE; },
    ...o,
  };
  return me;
};
const fails = async (p: Promise<unknown>) => { try { await p; } catch (e) { return e; } throw new Error("it did not fail"); };

test("currentPlace: allowed and on, one read of 10 s", async () => {
  const s = shell();
  assert.deepEqual(await currentPlace(s), HERE);
  assert.deepEqual([s.reads, s.asked], [[10_000], 0]);
});

test("currentPlace: not allowed yet, the phone asks; a no reads nothing and says what is true", async () => {
  const no = shell({ states: ["prompt", "prompt", "prompt"] });
  const e = await fails(currentPlace(no));
  assert.deepEqual(e, { code: 1, state: "prompt", app: true });
  assert.deepEqual([no.asked, no.reads, locWhy(e)], [1, [], "refused"]);
  const blocked = shell({ states: ["denied"] });
  assert.equal(locWhy(await fails(currentPlace(blocked))), "denied");
  const yes = shell({ states: ["prompt", "granted"] });
  assert.deepEqual(await currentPlace(yes), HERE);
});

test("currentPlace: allowed but the phone's switch is off, said for sure and no read", async () => {
  const s = shell({ on: async () => "off" });
  const e = await fails(currentPlace(s));
  assert.deepEqual([e, s.reads, locWhy(e)], [{ code: 2, switchOff: true }, [], "switchOff"]);
});

test("currentPlace: no fix in time reads once more for 5 s; a second miss is 'slow'", async () => {
  let n = 0;
  const s = shell({ read: async (ms: number) => { s.reads.push(ms); if (n++ === 0) throw { code: 3 }; return HERE; } });
  assert.deepEqual(await currentPlace(s), HERE);
  assert.deepEqual(s.reads, [10_000, 5_000]);
  const never = shell({ read: async (ms: number) => { never.reads.push(ms); throw { code: 3 }; } });
  assert.equal(locWhy(await fails(currentPlace(never))), "slow");
  assert.deepEqual(never.reads, [10_000, 5_000]);
});

test("currentPlace: a browser has no ask of its own; a no carries the site's state", async () => {
  const s = shell({ inShell: false, states: ["denied"], read: async () => { throw { code: 1 }; } });
  const e = await fails(currentPlace(s));
  assert.deepEqual([e, s.asked, locWhy(e)], [{ code: 1, state: "denied" }, 0, "denied"]);
});
