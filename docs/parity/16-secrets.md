# Secrets and settings register

**Names only. No value is ever written in this file, in git, in a chat or in a log.**

This is the one list of every secret and setting the GoServe Native repo needs in GitHub, now and later. A new need is added here first; then the set-up prompt (`prompts/github-secrets-setup-prompt.md`) is run again and sets whatever is new.

- Repo: `satvik-jain-iitd/goserve-native`. Kind `secret` goes to Settings → Secrets and variables → Actions → Secrets. Kind `variable` goes to Variables.
- Stage `test` values come from the test projects. Stage `prod` values are set only when Satvik says so in that session.
- A file is stored as one line of base64, so its name ends in `_BASE64`.
- A name that starts with `EXPO_PUBLIC_` is built into the app and can be read by anyone who has the app. Only values that are public by nature may carry that prefix.

## A. Needed now (stage: test)

| Name | Kind | What it is | Where the value is | Used by |
|---|---|---|---|---|
| `EXPO_PUBLIC_SUPABASE_URL` | secret | Address of the test Supabase project | Web repo, `app/.env*`, key `VITE_SUPABASE_URL`; or Supabase dashboard → Project Settings → API | All four apps; CI |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | secret | The test project's public (anon) key | Web repo, `app/.env*`, key `VITE_SUPABASE_ANON_KEY`; or the same dashboard page | All four apps; CI |
| `GOOGLE_SERVICES_JSON_BASE64` | secret | Firebase's Android file. It must list all four app ids: `in.goserve.customer`, `in.goserve.kitchen`, `in.goserve.rider`, `in.goserve.admin` | Firebase console → Project settings → Your apps → download `google-services.json`. The web repo's copy (`ops/android/customer/app/google-services.json`) lists only the customer app today | Android builds; push |
| `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` | secret | The Google sign-in "web client" id that Supabase accepts | Google Cloud console → Credentials; the same id is in Supabase → Authentication → Providers → Google | Customer app sign-in |
| `GOOGLE_MAPS_ANDROID_KEY` | secret | Google Maps key for the Android pin map (DEC-06). Restricted to Maps SDK for Android and to `in.goserve.customer` and `in.goserve.admin` with the test builds' SHA-1. Set 10 Dec 2026 (project `goserve-512412`, key "GoServe Android maps"). Not `EXPO_PUBLIC_`: it goes into the Android manifest at build time | `prompts/google-maps-key-setup-prompt.md` (Claude Code makes it in Google Cloud) | Customer and admin apps on Android; CI prebuild and build |
| `EXPO_PUBLIC_MAP_TILES` | secret | The map tiles address web uses | Web repo, `app/.env*`, key `VITE_MAP_TILES` | Pin map |
| `EXPO_PUBLIC_VAPID_PUBLIC_KEY` | secret | Web push public key (kept so native and web read one list; native push itself uses Firebase) | Web repo, `app/.env*`, key `VITE_VAPID_PUBLIC_KEY` | Not used by native yet |
| `E2E_CUSTOMER_EMAIL`, `E2E_CUSTOMER_PASSWORD` | secret | A test customer account on the test server | Made for testing; never a real person's account | Emulator flows |
| `E2E_KITCHEN_EMAIL`, `E2E_KITCHEN_PASSWORD` | secret | A test kitchen staff account | Same | Emulator flows |
| `E2E_RIDER_EMAIL`, `E2E_RIDER_PASSWORD` | secret | A test rider account | Same | Emulator flows |
| `E2E_ADMIN_EMAIL`, `E2E_ADMIN_PASSWORD` | secret | A test admin account | Same | Emulator flows |

The four accounts are made by `prompts/e2e-test-accounts-setup-prompt.md` (10 Dec 2026): plus-addresses of the owner's Gmail on the test project only, passwords made and piped straight into the secrets, staff rights written as rows on the test project after his yes.

## B. Needed for the first iPhone build

| Name | Kind | What it is | Where the value is | Used by |
|---|---|---|---|---|
| `EXPO_TOKEN` | secret | Access token for Expo's build service | expo.dev → Account settings → Access tokens | Cloud builds for iPhone and Android |
| `GOOGLE_SERVICE_INFO_PLIST_CUSTOMER_BASE64` | secret | Firebase's iPhone file for `in.goserve.customer` | Firebase console → add an iOS app with that bundle id → download `GoogleService-Info.plist` | iPhone build; push |
| `GOOGLE_SERVICE_INFO_PLIST_KITCHEN_BASE64` | secret | The same for `in.goserve.kitchen` | Same | iPhone build |
| `GOOGLE_SERVICE_INFO_PLIST_RIDER_BASE64` | secret | The same for `in.goserve.rider` | Same | iPhone build |
| `GOOGLE_SERVICE_INFO_PLIST_ADMIN_BASE64` | secret | The same for `in.goserve.admin` | Same | iPhone build |
| `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID` | secret | The Google sign-in id for iPhone | Google Cloud console → Credentials | Customer app sign-in on iPhone |
| `APPLE_TEAM_ID` | variable | The Apple developer team id | developer.apple.com → Membership | iPhone build |

## C. Needed for a store release (stage: prod; only on Satvik's word)

| Name | Kind | What it is | Where the value is | Used by |
|---|---|---|---|---|
| `EXPO_PUBLIC_SUPABASE_URL_PROD`, `EXPO_PUBLIC_SUPABASE_ANON_KEY_PROD` | secret | The production server's address and public key | Production Supabase dashboard | Release builds |
| `GOOGLE_SERVICES_JSON_PROD_BASE64` | secret | Firebase's Android file for production, if production has its own Firebase project | Firebase console | Release builds |
| `ANDROID_UPLOAD_KEYSTORE_BASE64`, `ANDROID_UPLOAD_KEYSTORE_PASSWORD`, `ANDROID_UPLOAD_KEY_ALIAS`, `ANDROID_UPLOAD_KEY_PASSWORD` | secret | The signing key of the app that is on Google Play. Needed only if release builds are signed in GitHub; if Expo's build service holds the key, leave these unset | Satvik's own key file and passwords | Play Store update of `in.goserve.customer` |
| `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON_BASE64` | secret | Lets a workflow upload a build to Google Play | Play Console → Setup → API access | Automated upload |
| `ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_API_KEY_P8_BASE64` | secret | App Store Connect API key. Needed only if uploads are automated from GitHub | App Store Connect → Users and Access → Integrations | Automated upload |

## D. Only if the tool is adopted

| Name | Kind | What it is | Decision it waits on |
|---|---|---|---|
| `EXPO_PUBLIC_RAZORPAY_KEY_ID`, `EXPO_PUBLIC_RAZORPAY_KEY_ID_PROD` | secret | The payment gateway's public key id | DEC-21 (web is cash at the door) |
| `MAPS_API_KEY_ANDROID`, `MAPS_API_KEY_IOS` | secret | A key for the native map, if the chosen map needs one | DEC-06 |
| `EXPO_PUBLIC_POSTHOG_KEY`, `EXPO_PUBLIC_POSTHOG_HOST` | secret | Analytics, as web has | When analytics is built |
| `MAESTRO_CLOUD_API_KEY` | secret | Only if flows run on Maestro's cloud | Not planned |

## E. Never in this repo

These belong to the server, not to an app. An app that holds one of them gives every user full access.

| What | Why it stays out |
|---|---|
| Supabase `service_role` key, database password, Supabase access token | They bypass every data rule. They live in the server's own settings |
| Firebase admin key (service account) for sending push | Push is sent by the server |
| Payment gateway secret, SMS gateway key, Ola Maps key | Used by server functions only |

One exception, only when asked for by name in a session: `SUPABASE_SERVICE_ROLE_KEY_TEST`, for a workflow that resets test data on the **test** project. Never the production one.

## Which server is which

Read from the web repo at `62d2cf4` (`.github/workflows/backend.yml`, `scripts/set_google_auth.py`, `app/tests/integration/*.test.ts`); a project's name is part of its public address, so it is not a secret:

| Stage | The Supabase address starts with | Web's own name for it |
|---|---|---|
| test | `tmxyiz` | `goserve-dev`, `DEV_PROJECT` |
| prod | `vpuumn` | `PROD_REF` |

Web's integration tests run only when the address contains the test letters ("never against production"). Native follows the same rule: any workflow or test that talks to a server first checks that the address starts with `tmxyiz`, and stops if it does not.

## State

The set-up prompt reports which names are set. Paste its table here, with the date. Until then nothing is confirmed as set.

| Date | Reported by | Set |
|---|---|---|
| 9 Dec 2026 | Claude Code on Satvik's computer | None yet. Five Group A values were found in the dev site's public code and in web's Android shell, and wait for his yes: the two Supabase values (test project, `tmxyiz`), the map tiles address, the web push public key, the Google web client id. |
| 9 Dec 2026, later | Claude Code on Satvik's computer, as `satvik-jain-iitd` | **Set:** `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY` (test project), `EXPO_PUBLIC_MAP_TILES`, `EXPO_PUBLIC_VAPID_PUBLIC_KEY`, `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`. **Not set:** `GOOGLE_SERVICES_JSON_BASE64` (three Android apps must be added in Firebase first), the eight `E2E_*`, Groups B, C, D. The temporary folder was deleted; no value was shown. Whether the values work is read from the rig: `customer/latest/settings.json` on `parity/android-shots`. |
| 9 Dec 2026, 18:43 UTC | The Android rig, run 48372252112 (`customer/latest/settings.json` on `parity/android-shots`) | **Proved to work:** the workflow reads all five. The address is the test server; the key is the public one and belongs to that server; the test server answered one read-only call with HTTP 200. Nine names are missing, as expected. |
| 10 Dec 2026 | Claude Code on Satvik's computer (test-accounts prompt) | **Set:** the eight `E2E_*` (four new accounts on the test project `goserve-dev`, `tmxyiz`). Rights written on the test project only: admin; rider "E2E Rider"; kitchen staff at Thali Ghar CP. Prod not touched; no password shown. A stray admin row with a zero id was added during its check and removed at once (its report). Proved by the live check: all four sign in, the customer reads its orders (run 48511189905). |
| 10 Dec 2026, 09:35 UTC | Claude Code on Satvik's computer (Firebase prompt) | **Set:** `GOOGLE_SERVICES_JSON_BASE64`. Web's Firebase project `goserve-1b31a`; `in.goserve.customer` was already there (web's Play app) and was not touched; `in.goserve.kitchen`, `in.goserve.rider`, `in.goserve.admin` added. Its check line (project and the four package names) passed before the secret was written; the temporary folder was deleted; nothing shown. First build to read it: run 48505504321 (`ca7daff`). iPhone apps and the APNs key wait (DEC-27). |
