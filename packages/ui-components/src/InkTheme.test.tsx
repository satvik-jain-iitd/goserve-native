import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { inkColor } from "@goserve/design-system";
import { DEFAULT_THEME, InkThemeProvider, THEME_KEY, barColor, parseTheme, readPin, resolveTheme, useInk, writePin, type ThemeStore } from "./InkTheme";

// Day and Night follow web's rule (app/src/lib/theme.ts at 62d2cf4): Day by default at any hour, Night only when a
// person pins it, the pin kept under web's own key.
const memory = (start: Record<string, string> = {}): ThemeStore & { data: Record<string, string> } => {
  const data = { ...start };
  return { data, getItem: (k) => (k in data ? data[k] : null), setItem: (k, v) => { data[k] = v; }, removeItem: (k) => { delete data[k]; } };
};
const broken: ThemeStore = { getItem: () => { throw new Error("blocked"); }, setItem: () => { throw new Error("blocked"); }, removeItem: () => { throw new Error("blocked"); } };
const Probe = () => { const { theme, pin, tokens } = useInk(); return React.createElement("i", null, `${theme}|${pin}|${tokens.color.mdPrimary}|${tokens.color.cream}|${tokens.size.gutter}`); };
const show = (store?: ThemeStore | null) => renderToStaticMarkup(React.createElement(InkThemeProvider, { store }, React.createElement(Probe)));

test("theme: web's key and web's default", () => {
  assert.equal(THEME_KEY, "gs-theme");
  assert.equal(DEFAULT_THEME, "day");
  assert.equal(parseTheme("night"), "night");
  assert.equal(parseTheme("dark"), null);
  assert.equal(parseTheme(null), null);
  assert.equal(resolveTheme(null), "day");
  assert.equal(resolveTheme("night"), "night");
});

test("theme: the pin is read from the store, and a blocked store means no pin", () => {
  assert.equal(readPin(memory({ "gs-theme": "night" })), "night");
  assert.equal(readPin(memory({ "gs-theme": "sepia" })), null);
  assert.equal(readPin(memory()), null);
  assert.equal(readPin(broken), null);
  assert.equal(readPin(null), null);
});

test("theme: pinning writes web's key, and unpinning removes it", () => {
  const s = memory();
  writePin(s, "night");
  assert.deepEqual(s.data, { "gs-theme": "night" });
  writePin(s, null);
  assert.deepEqual(s.data, {});
  assert.doesNotThrow(() => writePin(broken, "night"), "a blocked store keeps the pin for this visit only");
});

test("theme: with no pin every screen gets Day's tokens", () => {
  assert.equal(show(), `<i>day|null|${inkColor.day.mdPrimary}|${inkColor.day.cream}|20</i>`);
  assert.equal(show(memory()), show());
  assert.equal(show(broken), show());
});

test("theme: with Night pinned every screen gets Night's tokens", () => {
  assert.equal(show(memory({ "gs-theme": "night" })), `<i>night|night|${inkColor.night.mdPrimary}|${inkColor.night.cream}|20</i>`);
  assert.notEqual(inkColor.night.mdPrimary, inkColor.day.mdPrimary);
});

test("theme: the phone's bars take the page colour, as web's theme-color does", () => {
  assert.equal(barColor("day"), "#e4e6d9");
  assert.equal(barColor("night"), "#0b1220");
});

test("theme: outside a provider a screen still gets Day", () => {
  assert.equal(renderToStaticMarkup(React.createElement(Probe)), `<i>day|null|${inkColor.day.mdPrimary}|${inkColor.day.cream}|20</i>`);
});
