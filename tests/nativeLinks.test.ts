// Guard for a crash found on the Android rig (10 Dec 2026): the customer app closed on its first frame with
// "Can't find ViewManager 'RNCSafeAreaProvider'". The code used react-native-safe-area-context, but the package was
// listed only at the top of the repo, not in the app. Expo puts a native package into an app's Android and iPhone
// build only when the app (or a package it depends on) lists it. A browser test cannot see this; this test can.
//
// For each of the four apps: every package with native code that the app's code reaches must be in the list Expo's
// own autolinking gives for that app, on Android and on iPhone. Every config plugin the app names must be listed too.
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.join(__dirname, "..");
const APPS = ["customer", "kitchen", "rider", "admin-ops"];
const AUTOLINK = path.join(ROOT, "node_modules", "expo-modules-autolinking", "bin", "expo-modules-autolinking.js");

const pkgName = (spec: string) => (spec.startsWith("@") ? spec.split("/").slice(0, 2).join("/") : spec.split("/")[0]);

/** The packages a folder's own code imports (tests and build folders left out). */
const importsOf = (dir: string): Set<string> => {
  const out = new Set<string>();
  const walk = (d: string) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (e.isDirectory()) { if (!["node_modules", "android", "ios", ".expo", "dist"].includes(e.name)) walk(path.join(d, e.name)); continue; }
      if (!/\.(ts|tsx|js|jsx)$/.test(e.name) || /\.test\./.test(e.name)) continue;
      const src = fs.readFileSync(path.join(d, e.name), "utf8");
      for (const m of src.matchAll(/(?:from\s+|require\(\s*|import\s+)["']([^"'.][^"']*)["']/g)) out.add(pkgName(m[1]));
    }
  };
  walk(dir);
  return out;
};

const hasNativeCode = (name: string) => {
  const d = path.join(ROOT, "node_modules", name);
  return fs.existsSync(d) && (fs.existsSync(path.join(d, "android")) || fs.existsSync(path.join(d, "ios")) || fs.existsSync(path.join(d, "expo-module.config.json")));
};

/** Everything the app's code reaches: its own imports and those of the shared packages it uses, to any depth. */
const reachedBy = (app: string): Set<string> => {
  const used = importsOf(path.join(ROOT, "apps", app));
  const seen = new Set<string>();
  const todo = [...used].filter((n) => n.startsWith("@goserve/"));
  while (todo.length) {
    const n = todo.pop()!;
    const dir = path.join(ROOT, "packages", n.slice("@goserve/".length));
    if (seen.has(n) || !fs.existsSync(dir)) continue;
    seen.add(n);
    for (const i of importsOf(dir)) { used.add(i); if (i.startsWith("@goserve/")) todo.push(i); }
  }
  return used;
};

/** What Expo's autolinking will put into this app's build on this platform. */
const linked = (app: string, platform: "android" | "ios"): Set<string> => {
  const run = (...args: string[]) => JSON.parse(execFileSync(process.execPath, [AUTOLINK, ...args, "--platform", platform, "--json"], { cwd: path.join(ROOT, "apps", app), encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }));
  const rn = Object.keys(run("react-native-config").dependencies ?? {});
  const resolved = run("resolve");
  const expo = (Array.isArray(resolved) ? resolved : resolved.modules ?? []).map((m: { packageName: string }) => m.packageName);
  return new Set([...rn, ...expo]);
};

for (const app of APPS) {
  test(`native links: every native package the ${app} app uses is in its Android and iPhone build`, () => {
    const needs = [...reachedBy(app)].filter((n) => n !== "react-native" && hasNativeCode(n)).sort();
    assert.ok(needs.includes("react-native-safe-area-context"), "the check itself must see the package that crashed the app");
    for (const platform of ["android", "ios"] as const) {
      const has = linked(app, platform);
      const missing = needs.filter((n) => !has.has(n));
      assert.deepEqual(missing, [], `${app} on ${platform}: used in code but not in the build. Add to apps/${app}/package.json: ${missing.join(", ")}`);
    }
  });

  test(`native links: every config plugin the ${app} app names is one of its own packages`, () => {
    const dir = path.join(ROOT, "apps", app);
    const deps = Object.keys(JSON.parse(fs.readFileSync(path.join(dir, "package.json"), "utf8")).dependencies ?? {});
    const plugins: unknown[] = JSON.parse(fs.readFileSync(path.join(dir, "app.json"), "utf8")).expo.plugins ?? [];
    const names = plugins.map((p) => pkgName(String(Array.isArray(p) ? p[0] : p))).filter((n) => !n.startsWith("."));
    assert.deepEqual(names.filter((n) => !deps.includes(n)), [], `${app}: a plugin in app.json is not in apps/${app}/package.json`);
  });
}
