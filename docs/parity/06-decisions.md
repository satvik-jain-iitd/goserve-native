# Decisions

Questions that are the owner's to answer, and his dated answers. A row is never deleted. The trace check reads the IDs and the `Status` column of the first table.

Status words: `OPEN`, `ANSWERED`, `ASSUMED` (taken from his words, not a direct answer; he can reverse it).

| ID | Question | Suggested | Until he answers | Status | His answer, dated |
|---|---|---|---|---|---|
| DEC-01 | The menu: `RULES.md` (19 Nov) says keep a two-column grid with moving category chips. Web today is a one-column list. Is the old rule retired? | Retire it | Web | OPEN | |
| DEC-02 | The Google button: `RULES.md` says Google blue. Web is green with a white round G chip. | Web | Web | OPEN | |
| DEC-03 | Layout rules invented in native (main button at the bottom with the other choice above it; hero centre at 249 px; an SLA badge in the header). Retired? | Retire them | Web | OPEN | |
| DEC-04 | The staff apps: dark kitchen app and different app names in native. Web is Day first, with web's names. | Web | Web | OPEN | |
| DEC-05 | The app id: keep `in.goserve.customer`, so the native app updates the app already on Google Play? | Keep it | No release build | OPEN | |
| DEC-06 | The map: same tiles as web for a matching look, or a native map engine with its own look? | Ask on the pin screen | Not built | OPEN | |
| DEC-07 | Privacy and Terms: native screens, or the phone's browser? | Ask on the You screen | Not linked | OPEN | |
| DEC-08 | Is iPhone in scope now, or Android only? | Android first | Android only | ANSWERED | 9 Dec 2026: "Yes iphone is in scope now". Every foundation and screen is built for Android and iPhone together. Checked the same day: `expo prebuild --platform ios` generates the iPhone project of the customer app, with the 14 fonts in it. A real iPhone build needs an Apple developer account and a cloud or Mac build, which are his to connect. |
| DEC-09 | Which phone or emulator is the reference, and how are Android pictures taken (CI emulator, or his own phone)? | CI emulator | Nothing can be `MATCHED` | ANSWERED | 9 Dec 2026: "haan lagao na bro", to the suggestion of an Android emulator in GitHub Actions that pushes its pictures to a results branch. Reference device: the CI emulator, Android 14, set to 412 x 915 dp. His own phone is for the final yes on a screen. Workflow: `.github/workflows/android-shots.yml`; results: branch `parity/android-shots`. |
| DEC-10 | Web keeps changing. Freeze one web commit as the reference for the whole port, or follow web week by week? | Follow, through the upstream watch | Pinned at `62d2cf4` | OPEN | |
| DEC-11 | Web's own known flaws: copy them as they are, or build the corrected version? | Copy as is | Copy as is, logged as `WEB-DEBT` | OPEN | |
| DEC-12 | The board-first process of the design rules (M4): for this port, does the live web screen count as the approved board? | Yes | Yes | OPEN | |
| DEC-13 | A design review of the web screens is running in another chat. Should native copy web as it is today, or the reviewed design as each screen is decided? | Web as it is today | Web as it is today | OPEN | |
| DEC-14 | Where is the ledger saved, and may this work push? | A branch in goserve-native | | ANSWERED | 9 Dec 2026: "keep pushing your changes regularly into the goserve native repository, at regular intervals, after completing every small milestone". Taken as: push to branch `parity/port`; `main` is not touched; merging stays with him or the reviewer. |
| DEC-15 | Who builds? | One builder, named | | ANSWERED | 9 Dec 2026: "Execute building the native app now", said to this session. This session builds. Before each push it fetches, so that another writer is seen. |
| DEC-16 | A plan with no open decision inside: build right after showing it, or wait for his yes each time? | Build right after showing it | | ASSUMED | 9 Dec 2026: "execute building now ... keep me informed". Taken as: build, and report each milestone. |
| DEC-17 | Findings: kept in the ledger, with one GitHub issue per screen? Or one GitHub issue per finding, as rule M45 says? | The ledger, one issue per screen | The ledger only | OPEN | |
| DEC-18 | A screen whose look is proved, but one function waits on a key or an account: may the next screen start? | Yes, parked on the board | No | OPEN | |
| DEC-19 | The guide and web differ in what a user sees: (a) the guide asks for an Android ripple on every press, web shrinks the button to 0.97 and darkens it; (b) the guide caps the phone's font size setting at 1.3, web's answer to that setting is not measured yet. Which wins where they differ? | What is seen follows web; how it is built follows the guide | Web | OPEN | |
| DEC-20 | The guide lists abilities web does not have: a rider GPS service that survives battery savers, loud screen-waking alerts for kitchen and rider, a floating rider bubble, a thermal receipt printer, reading the SMS code without typing; and on iPhone, Live Activities. When are they built? | With the screen each belongs to, after that screen matches web | Not built | ANSWERED | 9 Dec 2026: "yes I need 5 extra kotlin abilities with their screens now". The rider GPS service, the loud alert for kitchen and rider, the rider bubble, the receipt printer and the SMS code are built with the screens they belong to, as modules in `modules/`. Limits found by research apply (`docs/architecture/react-native-build-guide.md`, rows A10, A11, I4, I5): the full-screen alert is not given by default, and the bubble and SMS reading have no iPhone form. |
| DEC-21 | The guide names Razorpay and UPI checkout. Web today is cash at the door, with the gateway switched off. | Follow web | Follow web | OPEN | |
| DEC-22 | How is an amount written in native: with the rupee sign, as web does, or with "Rs"? | Asked by no one: the owner said it himself, after the web captures showed the sign is drawn by each machine's own fallback font | The sign, as web | ANSWERED | 9 Dec 2026: "Rs se replace krdo rupaya ka sign banane ki need nhin hai". Native writes `Rs 165`: "Rs", a no-break space, the amount. Web still writes the sign and is not changed (REQ-10), so every amount differs from web by his choice: its letters, and its width (two characters wider). In a comparison an amount is checked for place, font, size and colour, not for its letters. The space after "Rs" is the agent's choice; "Rs165" or "Rs." is a change in one place (`rs()` in `packages/shared-utils/src/formatting.ts`). |
| DEC-23 | Web has a demo console at the site's root address: all roles on one page, a split view, an Autopilot bar (`DemoBar`). Is it ported? | No: he asked for the four apps | Not ported; `SCR-O-DemoBar` is `N-A` | ASSUMED | 9 Dec 2026: "customer app, kitchen app, rider app, admin app sab kuchh ban jaana chahiye". The demo console is none of the four. Say so if it is wanted. |
| DEC-24 | How do keys reach the build? He offered to paste them in chat (9 Dec 2026). | Repo secrets in GitHub, added by him. Nothing secret in chat or in git. The app needs only the values that ship inside every app anyway: the test Supabase address and its public key, and the Firebase app file. The server-side keys (Supabase service role, Firebase admin, signing key, payment secret) are never needed by the app and are never shared | Mock data and no push | ASSUMED | 9 Dec 2026: "if you need the keys I can give you the keys anytime". Taken as yes to providing them; the way is the suggested one. Names: `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`, `GOOGLE_SERVICES_JSON_BASE64`. The Firebase file must be made for the app id, so DEC-05 comes first. |

## Gate answers

| Gate | His answer, dated |
|---|---|
| P0: his yes on both prompts | 9 Dec 2026: he attached both prompts and said "Execute building the native app now". Taken as yes. |

## Accepted screens

None yet.
