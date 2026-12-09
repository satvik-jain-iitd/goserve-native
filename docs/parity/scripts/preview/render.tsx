// A quick look at one native screen, drawn by react-native-web in a browser (proof tier E4: a hint, never a match).
// It exists so that a gross layout mistake is seen in seconds, before the Android rig answers in twenty minutes.
//   npx tsx docs/parity/scripts/preview/render.tsx <module path> <export name> <theme: day|night> <out.html>
import "../../../../test-setup";
import Module from "node:module";
import path from "node:path";
import fs from "node:fs";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

// test-setup answers every picture with a stand-in. Here a picture is its real file, so that it shows.
// A page drawn once, with no script running, shows a picture only when the web renderer already counts it as loaded.
// And web's pictures have no status bar or gesture bar, so the preview has no insets either.
const before = Module.prototype.require;
const loaded = () => before.call(module, "react-native-web/dist/cjs/modules/ImageLoader").ImageUriCache;
Module.prototype.require = function (this: any, request: string) {
  if (/\.(png|jpe?g|svg|webp)$/.test(request)) {
    const uri = "file://" + path.resolve(path.dirname(this.filename), request);
    try { loaded().add(uri); } catch { /* the picture then stays blank in the preview */ }
    return { uri };
  }
  const got = before.apply(this, arguments as any);
  if (request === "react-native-safe-area-context") return { ...got, useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) };
  return got;
} as any;

const [, , modPath, exportName, theme = "day", out = "preview.html", propsJson = "{}"] = process.argv;
// A state's own props as JSON; the word "fn" stands for a callback (React copies props, so a Proxy cannot make them up).
const EXTRA: Record<string, unknown> = Object.fromEntries(Object.entries(JSON.parse(propsJson) as Record<string, unknown>).map(([k, v]) => [k, v === "fn" ? () => {} : v]));
const root = path.resolve(__dirname, "../../../..");
const { AppRegistry } = require("react-native");
const { InkThemeProvider, InkMotionProvider } = require("@goserve/ui-components");
const Screen = require(path.resolve(root, modPath))[exportName];
const store = { getItem: () => (theme === "night" ? "night" : null), setItem: () => {}, removeItem: () => {} };
AppRegistry.registerComponent("Preview", () => () => React.createElement(InkThemeProvider, { store }, React.createElement(InkMotionProvider, { still: true }, React.createElement(Screen, new Proxy(EXTRA, { get: (t, k) => (typeof k === "string" && k in t ? t[k] : typeof k === "string" && /^on[A-Z]/.test(k) ? () => {} : undefined) })))));
const { element, getStyleElement } = AppRegistry.getApplication("Preview");
const body = renderToStaticMarkup(element);
const css = renderToStaticMarkup(getStyleElement());
const fontsDir = path.join(root, "packages/design-system/assets/fonts");
const faces = fs.readdirSync(fontsDir).filter((f) => f.endsWith(".ttf")).map((f) => `@font-face{font-family:"${f.slice(0, -4)}";src:url("file://${path.join(fontsDir, f)}")}`).join("\n");
fs.writeFileSync(out, `<!doctype html><html><head><meta charset="utf-8"><style>${faces}\nhtml,body,#root{height:100%;margin:0}#root{display:flex}</style>${css}</head><body><div id="root">${body}</div></body></html>`);
console.log("wrote", out);
