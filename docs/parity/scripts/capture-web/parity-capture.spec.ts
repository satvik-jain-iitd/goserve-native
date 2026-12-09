// Web truth for the parity ledger (tier E2).
// run.sh copies this file into a scratch copy of the web repo at the pinned commit and runs it there with web's own
// Playwright config, web's own set-up steps and web's own frozen clock. The web repo itself is never changed.
// For every state that has a set-up step it writes, per theme and size:
//   <state>/web-<width>-<theme>.png            the picture, at CSS scale (1 px = 1 dp)
//   <state>/web-<width>-<theme>.anchors.json   every visible text, control, picture and surface, with its box and computed style
// PARITY_SCALE=3 takes the same state as a phone draws it (finding FND-0121). Two things change:
//   - the picture is 3 pixels per CSS pixel (1236 x 2745 for 412 x 915), the size of the Android rig's pictures;
//   - Chromium is started with --font-render-hinting=none. With web's own config, on Linux, every letter's width is
//     fitted to a whole pixel ("Your thali is at the door", 14 px: 152 wide). A phone does not do that: Android draws
//     letters at their true widths (140.77, measured here with hinting off; the font file says 141.97 before kerning).
// Its files are named ...@3x.png and ...@3x.anchors.json, with boxes to a hundredth of a CSS pixel.
// PARITY_PICTURES=0 writes anchors only.
import { test, expect } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { NINE, STEPS, screens } from "./screensSteps";
import { STAFF, STAFF_STEPS } from "./zz-staffSteps";

const OUT = process.env.PARITY_OUT ?? "parity-out";
const SIZES = (process.env.PARITY_SIZES ?? "412x915").split(",").map((s) => s.split("x").map(Number) as [number, number]);
const THEMES = (process.env.PARITY_THEMES ?? "day,night").split(",");
const ONLY = (process.env.PARITY_ONLY ?? "").split(",").filter(Boolean);
const SCALE = Number(process.env.PARITY_SCALE ?? "1") || 1;
const PICTURES = (process.env.PARITY_PICTURES ?? "1") !== "0";
const TAG = SCALE > 1 ? `@${SCALE}x` : "";
if (SCALE > 1) test.use({ deviceScaleFactor: SCALE, launchOptions: { args: ["--font-render-hinting=none"] } });
const PATH: Record<string, string> = Object.fromEntries(screens.map((s) => [s.name, s.path]));
// The port's own states for the staff apps (REQ-13). A name web already has keeps web's step.
const PORT_PATH: Record<string, string> = Object.fromEntries(STAFF.filter((s) => !(s.name in STEPS)).map((s) => [s.name, s.path]));
const ALL = { ...STAFF_STEPS, ...STEPS };

function measure(scale: number) {
  const round = (n: number) => (scale > 1 ? Math.round(n * 100) / 100 : Math.round(n * 2) / 2);
  const out: unknown[] = [];
  const vw = window.innerWidth, vh = window.innerHeight;
  const own = (el: Element) => Array.from(el.childNodes).filter((n) => n.nodeType === 3).map((n) => n.textContent ?? "").join("").replace(/\s+/g, " ").trim();
  for (const el of Array.from(document.querySelectorAll("body *"))) {
    if (el.closest(".leaflet-pane, .leaflet-control-container")) continue;
    const tag = el.tagName.toLowerCase();
    if (tag === "script" || tag === "style" || (el.closest("svg") && tag !== "svg")) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) continue;
    const s = getComputedStyle(el);
    if (s.visibility === "hidden" || s.display === "none" || Number(s.opacity) === 0) continue;
    const text = own(el);
    const control = ["button", "a", "input", "textarea", "select", "img", "svg", "label"].includes(tag);
    const border = ["Top", "Right", "Bottom", "Left"].map((k) => parseFloat(s.getPropertyValue(`border-${k.toLowerCase()}-width`)));
    const surface = s.backgroundColor !== "rgba(0, 0, 0, 0)" || border.some((b) => b > 0) || s.boxShadow !== "none" || s.backgroundImage !== "none";
    if (!text && !control && !surface) continue;
    const a: Record<string, unknown> = {
      tag, cls: (el.getAttribute("class") ?? "").trim() || undefined,
      text: text ? text.slice(0, 120) : undefined,
      name: el.getAttribute("aria-label") ?? el.getAttribute("alt") ?? el.getAttribute("placeholder") ?? undefined,
      testid: el.getAttribute("data-testid") ?? undefined,
      box: [round(r.x), round(r.y), round(r.width), round(r.height)],
      onScreen: r.bottom > 0 && r.top < vh && r.right > 0 && r.left < vw ? undefined : false,
    };
    if (text || ["button", "a", "input", "textarea", "select", "label"].includes(tag)) {
      a.font = { family: s.fontFamily.split(",")[0].replace(/["']/g, "").trim(), weight: s.fontWeight, size: s.fontSize, line: s.lineHeight, spacing: s.letterSpacing === "normal" ? undefined : s.letterSpacing, transform: s.textTransform === "none" ? undefined : s.textTransform, align: s.textAlign === "start" ? undefined : s.textAlign, decoration: s.textDecorationLine === "none" ? undefined : s.textDecorationLine };
      a.color = s.color;
    }
    if (s.backgroundColor !== "rgba(0, 0, 0, 0)") a.bg = s.backgroundColor;
    if (s.backgroundImage !== "none") a.bgImage = s.backgroundImage.slice(0, 160);
    if (border.some((b) => b > 0)) a.border = { width: border, style: s.borderTopStyle === "none" ? s.borderBottomStyle : s.borderTopStyle, color: [s.borderTopColor, s.borderRightColor, s.borderBottomColor, s.borderLeftColor].filter((c, i, all) => all.indexOf(c) === i) };
    const radius = [s.borderTopLeftRadius, s.borderTopRightRadius, s.borderBottomRightRadius, s.borderBottomLeftRadius];
    if (radius.some((x) => x !== "0px")) a.radius = radius.every((x) => x === radius[0]) ? radius[0] : radius;
    if (s.boxShadow !== "none") a.shadow = s.boxShadow;
    if (s.opacity !== "1") a.opacity = s.opacity;
    if (s.filter !== "none") a.filter = s.filter;
    if (s.backdropFilter && s.backdropFilter !== "none") a.backdrop = s.backdropFilter;
    if (el.scrollHeight > el.clientHeight + 1 && /(auto|scroll)/.test(s.overflowY)) a.scroll = [el.scrollHeight, el.clientHeight];
    out.push(a);
  }
  const moving = document.getAnimations().map((x) => {
    const t = (x.effect as KeyframeEffect | null)?.getComputedTiming?.();
    const target = (x.effect as KeyframeEffect | null)?.target as Element | null;
    return { name: (x as CSSAnimation).animationName ?? (x as CSSTransition).transitionProperty ?? "", on: target ? `${target.tagName.toLowerCase()}.${(target.getAttribute("class") ?? "").split(" ")[0]}` : "", duration: t?.duration, delay: t?.delay, iterations: t?.iterations, easing: (x.effect as KeyframeEffect | null)?.getTiming?.().easing };
  });
  return { theme: document.documentElement.getAttribute("data-theme"), viewport: [vw, vh], scale: window.devicePixelRatio, title: document.title, url: location.pathname, anchors: out, animations: moving };
}

const names = Object.keys(ALL).filter((n) => !ONLY.length || ONLY.includes(n));
for (const name of names) {
  for (const theme of THEMES) {
    for (const [w, h] of SIZES) {
      test(`parity ${name} ${theme} ${w}x${h}`, async ({ page, context }) => {
        await page.clock.install({ time: NINE });
        await page.setViewportSize({ width: w, height: h });
        if (theme === "night") await context.addInitScript(() => { try { window.localStorage.setItem("gs-theme", "night"); } catch { /* a page with no storage keeps Day */ } });
        await ALL[name](context, page, PATH[name] ?? PORT_PATH[name] ?? "/customer/");
        await page.evaluate(() => document.fonts.ready);
        // The same rule as web's own picture test: shoot until two shots in a row are equal. A screen whose buttons wait for its
        // motion (story 1524) shows them only after the motion has ended, so one early shot would miss them.
        const how = { animations: "disabled", scale: SCALE > 1 ? "device" : "css" } as const;
        let shot = await page.screenshot(how);
        let shots = 1;
        for (; shots < 12; shots++) {
          await page.waitForTimeout(250);
          const next = await page.screenshot(how);
          const same = next.equals(shot);
          shot = next;
          if (same) break;
        }
        const data = await page.evaluate(measure, SCALE);
        expect(data.theme, `${name}: the page did not take the ${theme} theme`).toBe(theme);
        const dir = `${OUT}/${name}`;
        mkdirSync(dir, { recursive: true });
        if (PICTURES) writeFileSync(`${dir}/web-${w}-${theme}${TAG}.png`, shot);
        writeFileSync(`${dir}/web-${w}-${theme}${TAG}.anchors.json`, JSON.stringify({ state: name, listed: name in PATH, list: name in PORT_PATH ? "port" : "web", size: [w, h], shotsUntilStill: shots + 1, ...data }));
      });
    }
  }
}
