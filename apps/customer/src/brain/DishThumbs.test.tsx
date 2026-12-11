// 11-S17: a thumbs up or down for each dish in the rating card (QA's pick, 12 Dec: one row per dish, two 44 px icon
// buttons at the right, a pressed state, skippable).
import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { DishThumbs, sendThumb, thumbTap } from "./DishThumbs";
import { RateCardFrom } from "./RateCardLive";

const dishes = [{ id: "thali", name: "Veg Thali" }, { id: "raita", name: "Raita" }];
const draw = (picks: Record<string, boolean>) => renderToStaticMarkup(<DishThumbs dishes={dishes} picks={picks} onPick={() => {}} />);
const pressed = (html: string) => (html.match(/aria-selected="true"/g) ?? []).length;

test("two rows, none picked: each dish with a thumbs up and a thumbs down", () => {
  const html = draw({});
  for (const w of [">Veg Thali<", ">Raita<"]) assert.ok(html.includes(w), w);
  for (const d of dishes) for (const w of ["Good", "Not good"]) assert.ok(html.includes(`aria-label="${d.name}: ${w}"`), `${d.name} ${w}`);
  assert.equal(pressed(html), 0);
});

test("a picked thumb shows pressed; the same thumb again unpicks it", () => {
  const html = draw({ raita: false });
  assert.equal(pressed(html), 1);
  assert.match(html, /aria-label="Raita: Not good"[^>]*aria-selected="true"|aria-selected="true"[^>]*aria-label="Raita: Not good"/);
  assert.equal(thumbTap({ raita: false }, "raita", false), null);
  assert.equal(thumbTap({ raita: false }, "raita", true), true);
  assert.equal(thumbTap({}, "thali", true), true);
});

test("only picked dishes are sent: a down on Raita sends one line for Raita", async () => {
  const sent: unknown[][] = [];
  const save = async (...a: unknown[]) => { sent.push(a); return true as const; };
  await sendThumb("o-1", "raita", false, save);
  await sendThumb("o-1", "thali", null, save);   // an unpick sends nothing
  assert.deepEqual(sent, [["o-1", [{ dishId: "raita", liked: false }]]]);
});

test("null from the save is quiet: no throw, and the card shows no error line", async () => {
  await sendThumb("o-1", "raita", false, async () => null);
  await sendThumb("o-1", "raita", false, async () => { throw new Error("down"); });
  const start = { food: 4, rider: null, hasRider: false, foodTags: [], riderTags: [], loadFailed: false };
  const html = renderToStaticMarkup(<RateCardFrom orderId="o-1" start={start} dishes={dishes} />);
  assert.ok(html.includes(">Raita<"));
  assert.doesNotMatch(html, /Could not save|Not saved/);
});

test("the card: no dishes passed, no dish rows; dish rows come after the stars", () => {
  const start = { food: null, rider: null, hasRider: true, foodTags: [], riderTags: [], loadFailed: false };
  assert.doesNotMatch(renderToStaticMarkup(<RateCardFrom orderId="o-1" start={start} />), /Veg Thali/);
  const html = renderToStaticMarkup(<RateCardFrom orderId="o-1" start={start} dishes={dishes} />);
  assert.ok(html.indexOf(">Veg Thali<") > html.lastIndexOf("5 of 5"));
  assert.equal(renderToStaticMarkup(<RateCardFrom orderId="o-1" start={start} dishes={[]} />), renderToStaticMarkup(<RateCardFrom orderId="o-1" start={start} />));
});
