// CR-0080: the two films of the opening as plain functions of time. From web b91fcdf lib/opening.ts and its test
// tests/unit/opening-takeover.test.ts. Every number below marked "web" was read from web's own code at that commit.
import test from "node:test";
import assert from "node:assert/strict";
import { COLOURS, CUES, SKIP_MS, clockAt, fadesNow, frame, logoAt, mix, takeOver, type Film, type Goal, type Style } from "./opening";

const FILMS: Film[] = ["box", "pin"];
const stage = { w: 412, h: 915, night: false }, goal: Goal = { card: { x: 20, y: 109, w: 372, h: 600, r: 10 }, top: 128 };   // web's test sizes
const at = (film: Film, t: number, night = false) => frame(film, t, { ...stage, night }, goal);
const steps = (from: number, to: number) => Array.from({ length: Math.round((to - from) * 50) + 1 }, (_, i) => Math.min(to, from + i / 50));
const near = (got: Style, want: Record<string, number>) => { for (const [k, v] of Object.entries(want)) assert.ok(Math.abs(Number(got[k]) - v) < 0.001, `${k}: ${String(got[k])}, want ${v}`); };
const one = (got: Style, key: "transform" | "filter", i = 0) => (got[key] as Record<string, string | number>[])[i] as Style;

test("the cues and colours of the two films are web's numbers", () => {
  assert.deepEqual(CUES, {
    box: { inn: [0, 0.6], let: [1.6, 1.9], pin: [1.85, 2.4], lid: [2.35, 2.87], tilt: [2.8, 3.2], open: [3.12, 4.05], back: [3.62, 4.12], settle: [4.05, 4.65], words: [4.62, 5], end: 5, food: [0, 1], fill: [0, 1] },
    pin: { inn: [0, 0.4], let: [1, 1.2], pin: [1.15, 1.55], food: [1.5, 1.72], fill: [1.7, 2.08], open: [2.05, 2.55], words: [2.45, 2.7], end: 2.7, lid: [0, 1], tilt: [0, 1], back: [0, 1], settle: [0, 1] },
  });
  assert.deepEqual(COLOURS, {
    day: { page: "#ffffff", top: "#45654e", pin: "#45654e", mark: "#ffffff", wall: "#33503d", wall2: "#3b5944", front: "#37553f" },
    night: { page: "#0b1220", top: "#1c2740", pin: "#c8d888", mark: "#0b1220", wall: "#141d31", wall2: "#182238", front: "#a3b463" },
  });
  assert.equal(mix("#000000", "#ffffff", 0.5), "rgb(128,128,128)");
});

test("the logo's size and place are web's", () => {
  const logo = logoAt(stage), k = (412 * 0.619) / 1477;
  near({ ...logo, head: 0 }, { x: (412 - 412 * 0.619) / 2, y: 436, w: 412 * 0.619, h: 246 * k });
  near(logo.head, { x: logo.x + 1396.5 * k, y: 436 + 87 * k, r: 79.5 * k });
  assert.equal(logoAt({ w: 600, h: 915, night: false }).w, 300);   // at most 300 wide
});

test("first open 5.0 s, every later open 2.7 s; only the words fade in at the end", () => {
  assert.equal(CUES.box.end, 5);
  assert.equal(CUES.pin.end, 2.7);
  for (const film of FILMS) {
    const { words, end } = CUES[film];
    assert.equal(words[1], end);
    assert.equal(at(film, words[0]).film.opacity, 1);
    assert.equal(at(film, end).film.opacity, 0);
  }
});

test("the logo stands still for 1.0 s on the first open and 0.6 s on every later one", () => {
  for (const [film, least, logoGone] of [["box", 1.0, 1.9], ["pin", 0.6, 1.2]] as const) {
    const { inn, let: leave } = CUES[film];
    assert.ok(leave[0] - inn[1] >= least - 1e-9, `${film}: ${leave[0] - inn[1]} s`);
    assert.equal(leave[1], logoGone);
    const first = at(film, inn[1]);
    for (const t of steps(inn[1], leave[0])) assert.deepEqual(at(film, t), first, `${film} moves at ${t}`);
    assert.equal(first.letters.opacity, 1);
    assert.equal(first.logoPin.opacity, 1);
    assert.equal(first.film.opacity, 1);
  }
});

test("the film takes over a logo that already stands, with no jump in its strength", () => {
  for (const film of FILMS) {
    for (const s of [0, 0.1, 0.38, 0.5, 0.8, 0.95]) near(at(film, takeOver(film, 200, s)).letters, { opacity: s });
    assert.equal(takeOver(film, 50, 1), CUES[film].inn[1]);
    near({ t: takeOver(film, 800, 1) }, { t: 0.8 });
    assert.equal(takeOver(film, 9000, 1), CUES[film].let[0]);
  }
});

test("the clock waits on the still logo until the next screen is ready", () => {
  for (const film of FILMS) {
    const hold = CUES[film].let[0];
    assert.equal(clockAt(film, 0.2, null), 0.2);
    assert.equal(clockAt(film, 9, null), hold);
    assert.equal(clockAt(film, 0.5, 0.3), 0.5);   // ready early: the film runs on
    near({ t: clockAt(film, 4, 3) }, { t: 4 - (3 - hold) });   // ready late: it goes on from the still logo
  }
});

test("a tap goes straight on, once the next screen is ready", () => {
  assert.equal(SKIP_MS, 200);
  for (const film of FILMS) {
    assert.equal(fadesNow(film, 0.1, true, true, false), true);
    assert.equal(fadesNow(film, 0.1, false, true, false), false);
    assert.equal(fadesNow(film, 9, true, false, false), false);   // no tap, motion allowed: the film plays
  }
});

test("reduce motion: the logo, then a cross-fade; nothing grows or turns before it", () => {
  for (const film of FILMS) {
    const hold = CUES[film].let[0];
    for (const readyAt of [0.1, hold, 3, 10]) {
      const fadeAt = steps(0, 12).find((since) => fadesNow(film, since, since >= readyAt, false, true));
      assert.equal(fadeAt, Math.max(hold, readyAt), `${film} ready at ${readyAt}`);
      for (const since of steps(0, fadeAt!)) assert.ok(clockAt(film, since, since >= readyAt ? readyAt : null) <= hold);
    }
    for (const t of steps(0, hold)) {   // every picture the clock can show: the logo only
      const f = at(film, t);
      assert.equal(f.pin.display, "none");
      assert.equal(f.top.display, "none");
      if (film === "box") assert.equal(f.scene.display, "none"); else assert.equal(f.photo.opacity, 0);
    }
  }
});

const STYLE_KEYS = ["opacity", "display", "left", "top", "bottom", "width", "height", "borderRadius", "borderWidth", "borderColor", "boxSizing", "transform", "filter", "borderTopLeftRadius", "borderTopRightRadius", "borderBottomLeftRadius", "borderBottomRightRadius"];
const PATH_KEYS = ["fill", "d"], NOT_STYLES = ["translateZ", "originX", "originY", "radiusX", "radiusY"];

test("numbers and lists, no CSS text; only style keys, the path's two, and the five that are not styles", () => {
  for (const film of FILMS) for (const night of [false, true]) for (const t of steps(0, CUES[film].end)) {
    for (const [name, style] of Object.entries(at(film, t, night))) for (const [k, v] of Object.entries(style)) {
      const where = `${film} ${t} ${name}.${k}: ${JSON.stringify(v)}`;
      assert.ok([...STYLE_KEYS, ...PATH_KEYS, ...NOT_STYLES].includes(k), where);
      if (k === "display") assert.ok(v === "flex" || v === "none", where);
      else if (k === "transform" || k === "filter") assert.ok(Array.isArray(v) && v.every((o) => Object.values(o).every((x) => (typeof x === "number" ? Number.isFinite(x) : x.endsWith("deg")))), where);
      else if (typeof v === "number") assert.ok(Number.isFinite(v), where);
      else assert.ok(["fill", "borderColor", "d", "boxSizing"].includes(k), where);   // the only words: colours, a path, the box model
    }
  }
});

test("box film: web's numbers on the way", () => {
  const a = at("box", 2.1);
  near(a.pin, { left: 240.3366, top: 406.9029, width: 73.1954, height: 105.2184 });
  assert.equal(a.pin.display, "flex");
  assert.equal(a.tail.d, "M67.500 42L4 149 -67.500 42z");
  near(a.shadow, { left: 123.12, top: 454.68, width: 165.76, height: 91.76, opacity: 0 });
  assert.equal(at("box", 2.5).tail.d, "M67.500 42L4 80.3461538461539 -67.500 42z");
  const b = at("box", 3);
  near(b.box, { left: 72, top: 328, width: 268, height: 236 });
  near({ x: parseFloat(String(one(b.box, "transform").rotateX)) }, { x: 23 });
  near(b.wallBack, { height: 32 });
  near(b.wallLeft, { width: 32, top: 3.6, bottom: 7.2 });
  near(b.wallFront, { height: 32, borderBottomLeftRadius: 9, borderBottomRightRadius: 9 });
  near(b.floor, { translateZ: -16, borderRadius: 9, opacity: 0 });
  near(b.lidMark, { width: 173.0818, height: 173.0818 });
  near(b.shadow, { opacity: 0.13 });
  near(b.scene, { originX: 206, originY: 446 });
  const c = at("box", 3.5);
  near({ x: parseFloat(String(one(c.lid, "transform").rotateX)) }, { x: 64.5115 });
  near(one(c.lidOut, "filter"), { brightness: 0.8014 });
  near(c.floorDark, { opacity: 0.2416 });
  near(c.floor, { opacity: 1 });
  const d = at("box", 3.8);
  near(d.steam1, { left: 188, top: 420.6789, opacity: 0.4214 });
  near(one(d.steam1, "transform", 0), { translateX: -1.3679 });
  near(one(d.steam1, "transform", 1), { scale: 0.9231 });
  near(one(d.lidIn, "filter"), { brightness: 0.9328 });
  const e = at("box", 4.3);
  near(e.top, { left: 51.1667, top: 130.0486, width: 309.6667, height: 204.75, borderTopLeftRadius: 6.3958, borderTopRightRadius: 6.3958, borderBottomLeftRadius: 12.1829, borderBottomRightRadius: 12.1829 });
  near(e.box, { left: 56.9537, top: 329.3009, width: 298.0926, height: 341.3241 });
});

test("pin film: web's numbers on the way, Day and Night", () => {
  const a = at("pin", 1.3);
  near(a.pin, { left: 269.0417, top: 420.1915, width: 53.2142, height: 76.4954 });
  near(a.photo, { left: 243.5231, width: 104.2516, borderRadius: 52.1258, opacity: 0 });
  near(a.ring, { borderWidth: 5.0264 });
  near(a.top, { height: 975, radiusX: 206, radiusY: 110 });
  const b = at("pin", 1.6);
  near(b.mark, { opacity: 0.5712 });
  near(b.photo, { opacity: 0.4288 });
  near(at("pin", 1.9).pin, { width: 441.922 });
  near(at("pin", 1.9).photo, { width: 216.7805 });
  const c = at("pin", 2.3);
  near(c.top, { height: 551.5, radiusX: 144.6429, radiusY: 73.4486 });
  near(c.photo, { left: 38, top: 195, width: 336, height: 450, borderRadius: 77.2528 });
  near(one(c.photoImg, "transform"), { scale: 1.06 });
  const d = at("pin", 2.5);
  near(d.film, { opacity: 0.512 });
  near(d.ring, { left: 17.6308, width: 366.6856 });
  assert.equal(d.ring.boxSizing, "content-box");   // web's ring: the border is outside its width
  assert.equal(a.pinShape.fill, "#45654e");
  assert.equal(a.ring.borderColor, "#ffffff");
  assert.equal(at("pin", 1.75, true).pinShape.fill, "rgb(140,154,111)");
  assert.equal(at("pin", 1.75, true).ring.borderColor, "rgb(118,107,57)");
  assert.equal(at("pin", 1.9, true).pinShape.fill, "rgb(28,39,64)");
  assert.equal(at("pin", 1.9, true).ring.borderColor, "rgb(255,222,89)");
});

test("both films end exactly on the screen under them", () => {
  const box = at("box", CUES.box.end);
  near(box.box, { left: 20, top: 109, width: 372, height: 600 });
  near(box.top, { left: 0, top: 0, width: 412, height: 128, borderTopLeftRadius: 0, borderTopRightRadius: 0, borderBottomLeftRadius: 20, borderBottomRightRadius: 20 });
  near(box.lid, { opacity: 0 });
  assert.equal(box.wallBack.display, "none");
  const pin = at("pin", CUES.pin.end);
  near(pin.photo, { left: 20, top: 109, width: 372, height: 600, borderRadius: 10, opacity: 1 });
  near(pin.top, { left: 0, top: 0, width: 412, height: 128, radiusX: 20, radiusY: 20 });
  assert.equal(pin.top.display, "flex");
  assert.equal(pin.pin.display, "none");
  near(pin.ring, { opacity: 0 });
});

// W1-07b (review findings 1 to 4): a part that must be seen is seen, each hand-over is on time, and three curves are web's.
test("the parts of the box film and the pin film are shown when web shows them", () => {
  const box = at("box", 3);
  assert.deepEqual([box.scene.display, box.wallBack.display, box.lid.opacity, box.pin.display], ["flex", "flex", 1, "none"]);
  assert.equal(at("box", 4.3).top.display, "flex");
  assert.equal(at("pin", 1.9).top.display, "none");
});

test("the letters leave on a sine, and the logo's pin hands over to the moving pin with no gap and no double", () => {
  for (const film of FILMS) {
    const { let: leave, pin } = CUES[film];
    near(at(film, (leave[0] + leave[1]) / 2).letters, { opacity: 0.5 });
    near(at(film, leave[1]).letters, { opacity: 0 });
    const before = at(film, pin[0] - 0.01), on = at(film, pin[0]);
    assert.deepEqual([before.logoPin.opacity, on.logoPin.opacity, before.pin.display, on.pin.display], [1, 0, "none", "flex"], film);
  }
});

test("the box's tilt and the lid's growth follow web's curves", () => {
  near({ x: parseFloat(String(one(at("box", 2.9).box, "transform").rotateX)) }, { x: 6.7365 });
  near(at("box", 2.75).box, { width: 215.2322, height: 197.3036 });
});

test("Night values of the box film, and the pin film's ring and photo on the way", () => {
  near(at("box", 3, true).shadow, { opacity: 0.3 });
  near(one(at("box", 3.8, true).lidIn, "filter"), { brightness: 1.1176 });
  near(at("box", 3.8, true).steam0, { left: 136, top: 400.2789, opacity: 0.5491 });
  near(at("box", 3.8, true).steam2, { left: 240, top: 441.0789, opacity: 0.2346 });
  near(at("pin", 2.3).ring, { opacity: 0 });
  near(at("pin", 1.3).photo, { top: 394.3402 });
});
