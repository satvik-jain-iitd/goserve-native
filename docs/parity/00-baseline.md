# Baseline

Everything in the ledger is measured against these. A change to any line here is logged in `07-log.md`.

## Commits

| What | Commit | Date | How it was read |
|---|---|---|---|
| Web reference: GoServe `origin/main` | `62d2cf4e73d738913f5cd27d453782ffecf3b65f` | 7 Dec 2026 | `git clone`, 9 Dec 2026 |
| Native start: goserve-native `origin/main` | `4db1bc55623f31be8f473d14894bfa98db6d8ffe` | 1 Dec 2026 | `git clone`, 9 Dec 2026 |
| Port base: the web commit the native screens were ported from | `ac13c7ab16b43ae69542c8d3cab35767f6763acb` | 1 Dec 2026 | Named in the native screens' header comments; fetched by hash |
| Web rule files: GoServe `documents` branch | `c360a2091018bb04ff06e4c36cf3dacba8227699` | read 9 Dec 2026 | `git fetch origin documents` |
| Web `dev` | `32ac6bdccc123b0240ce2ffb19154b1ee8461580` | 7 Dec 2026 | No difference from `main` in `app/src` |

Work branch in this repo: `parity/port`, cut from `4db1bc5`. `main` is not touched.

## The frame

| Item | Value | Source |
|---|---|---|
| Unit | 1 CSS px = 1 dp | |
| Main size | 412 × 915 | web `docs/screens.txt` |
| Second size | 390 × 844 | web boards |
| Small size | 360 × 780 | design rule M19 |
| Themes | Day (default) and Night | web `app/index.html`, key `gs-theme` |
| Clock | 27 Oct 2026, 09:00 local | web `app/tests/e2e/screensSteps.ts`, `NINE` |
| Data | The sample data of web's test set-up | web `app/tests/e2e/helpers.ts`, `setup()` |
| Web device profile | Playwright "Pixel 7", viewport set to the size above | web `app/playwright.config.ts` |

## Tools (this workspace, 9 Dec 2026)

Node 22.23.5, npm 10.9.9, Python 3.13.18, Playwright 1.64.0 with its Chromium headless shell (build 1248).

## What runs where

| Step | Cloud workspace | Needs something else |
|---|---|---|
| Read both repos at exact commits | Yes | |
| Web pictures and measured styles (tier E2) | Yes. Proved 9 Dec 2026. | |
| Native install, type check, unit tests (tier E3) | Yes. 283 of 283 tests pass at `4db1bc5`. | |
| Android pictures (tier E1) | No. The machine has no hardware virtualisation. | An emulator in CI, or a phone (DEC-09) |
| Android build | Not tested | |

## Web evidence set

`evidence/web/62d2cf4/`: see `evidence/web/README.md` for what is there and how it was made.
