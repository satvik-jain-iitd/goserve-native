# Parity ledger: GoServe web → GoServe Native

This folder is the record of the native port. The web app (repo `satvik-jain-iitd/GoServe`, read only) is the drawing. The native app in this repo is the house. Every screen of the house is checked against the drawing, and every difference, fix and proof is written here.

**Start here:** `11-status.md` (the board), then `07-log.md` (what happened, newest last).

## The rules in six lines

1. Web is read only, and only at a named commit of `origin/main`.
2. Every web item has an ID and one row in `02-trace.csv`. "Not looked at" is a status.
3. One difference is one row in `03-findings.csv`, with both values and both addresses.
4. A finding closes only with a picture from Android. Until then the best status is `CODE-EQUAL`.
5. Nothing is deleted. A wrong row is superseded, with the reason.
6. `scripts/trace_check.py` must pass at the start and the end of every session.

The full rules are the two prompts in `prompts/`. The owner's architecture guide is `refs/architecture-guide.md`; how it is applied is `13-stack.md`.

## The files

| File | Holds | Made by |
|---|---|---|
| `00-baseline.md` | Pinned commits, sizes, clock, data, tools, what runs where | Hand |
| `01-inventory.csv` | Every web item with its ID | `scripts/inventory.py` |
| `02-trace.csv` | Web ID → native counterpart → status → findings | Script seeds it; then by hand and by script |
| `03-findings.csv` | One row per difference | Hand and script |
| `04-functions.csv` | The 25 native functions and their state | `scripts/functions.py` |
| `05-tokens.csv` | Each web token against native | `scripts/tokens.py` |
| `06-decisions.md` | Questions for the owner and his dated answers | Hand |
| `07-log.md` | One row per step (the format of web's `docs/process-trace.md`) | Hand |
| `08-requirements.md` | The owner's asks, numbered | Hand |
| `09-work.csv` | Work items | Hand |
| `10-verification.csv` | Checks on Android | Hand |
| `11-status.md` | The board | `scripts/status.py`. Never typed by hand. |
| `12-risks.md` | Risks | Hand |
| `13-stack.md` | The architecture guide, item by item | Hand |
| `14-shortcuts.csv` | Every `ponytail:` comment in native: what the builders left out, per app and per function | `scripts/codemap.py` |
| `15-upstream.csv` | Every web file that changed between the port base and the web reference | `scripts/codemap.py` |
| `16-secrets.md` | Every secret and setting the repo needs in GitHub: names only, never a value. Set by `prompts/github-secrets-setup-prompt.md` | Hand |
| `plans/` | One work order per screen | Hand |
| `screens/` | One report per screen | Hand |
| `evidence/` | Pictures and measured tables | Scripts |
| `scripts/` | The scripts | Hand |

## Running the scripts

They need Python 3 and a clone of the web repo. The three map scripts read the web commit from the first line of `01-inventory.csv`, read web only through git, and add each finding once: a second run changes nothing. `scripts/ledger.py` holds what they share.

```bash
WEB=/path/to/GoServe            # a clone of satvik-jain-iitd/GoServe
COMMIT=62d2cf4e73d738913f5cd27d453782ffecf3b65f

python3 docs/parity/scripts/inventory.py --web "$WEB" --commit "$COMMIT"   # 01-inventory.csv, seeds 02-trace.csv
python3 docs/parity/scripts/tokens.py    "$WEB"                            # 05-tokens.csv and evidence/web/<commit>/tokens.json (needs Python Playwright with Chromium)
python3 docs/parity/scripts/gen_ink.py                                    # packages/design-system/src/ink.ts, from tokens.json (foundation F2)
python3 docs/parity/scripts/fonts.py    "$WEB"                            # packages/design-system/assets/fonts, inkFonts.ts, evidence/fonts (foundation F1; needs fonttools, brotli, opencv)
python3 docs/parity/scripts/functions.py "$WEB"                            # 04-functions.csv
python3 docs/parity/scripts/codemap.py   "$WEB" ac13c7ab16b43ae69542c8d3cab35767f6763acb   # 14-shortcuts.csv, 15-upstream.csv (the second value is the port base)
python3 docs/parity/scripts/trace_check.py                                 # the link rules; exit 1 on a broken link
python3 docs/parity/scripts/status.py                                      # 11-status.md
```

Web pictures: `scripts/capture-web/run.sh` (needs Node and Playwright; see the file).
