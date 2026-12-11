// 9-S19: the Where to open next part, the ranked list (QA's pick, owner delegated 12 Dec: rows like the admin lists).
import "../../../../test-setup";
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NEXT_KITCHEN_PARAMS, nextKitchenPick } from "@goserve/brain";
import { NEXT_KITCHEN_GOLDEN } from "../../../../packages/brain/src/golden/nextKitchen.golden";   // not in the brain index
import { NextKitchen, nextKitchenBandWords } from "./NextKitchen";

const picked = nextKitchenPick(NEXT_KITCHEN_GOLDEN.input, NEXT_KITCHEN_PARAMS);

test("ranked rows, best first", () => {
  const html = renderToStaticMarkup(<NextKitchen picked={picked} />);
  assert.ok(html.includes("Where to open next"));
  const k = html.indexOf(">Kankarbagh<"), d = html.indexOf(">Danapur<");
  assert.ok(k > 0 && d > k);
  assert.ok(html.includes("Score 19 · Rs 1,579 a point · less than 1 order a day"));
});

test("the band words use the morning page's rounding", () => {
  assert.equal(nextKitchenBandWords({ lo: 0.1, hi: 0.3 }), "less than 1 order a day");
  assert.equal(nextKitchenBandWords({ lo: 1.4, hi: 2.6 }), "about 1 to 3 orders a day");
});

test("a small pin shows no counts", () => {
  const html = renderToStaticMarkup(<NextKitchen picked={picked} />);
  assert.ok(html.includes(">800003<"));
  assert.ok(html.includes("fewer than 3"));
  assert.ok(html.includes("6 looked, 2 asked"));       // 800001: 4 looked-not-asked + 2 askers
  assert.equal(/800003[^]*?\d+ looked/.test(html.slice(html.indexOf(">800003<"), html.indexOf(">800003<") + 200)), false);
});

test("no places yet", () => {
  const html = renderToStaticMarkup(<NextKitchen picked={{ ranked: [], pins: [], noCentre: [] }} />);
  assert.ok(html.includes("No places yet"));
});

test("null is Not ready yet", () => {
  assert.ok(renderToStaticMarkup(<NextKitchen picked={null} />).includes("Not ready yet"));
});

test("no picked shows Loading", () => {
  const html = renderToStaticMarkup(<NextKitchen load={async () => NEXT_KITCHEN_GOLDEN.input} />);
  assert.ok(html.includes("Loading the places"));
});
