# Prompt for Claude Code: the Google Maps key for GoServe Native (Android)

Give this whole file to Claude Code on Satvik's own computer. It does two jobs:

1. **Google Cloud, signed in as `klickbae8yt@gmail.com`:** a project with Maps SDK for Android turned on, and one API key that works only in the GoServe apps.
2. **GitHub, signed in as `satvik-jain-iitd`:** that key saved as the repo secret `GOOGLE_MAPS_ANDROID_KEY` on `satvik-jain-iitd/goserve-native`.

You can run it again at any time. It finds what is already done and does only the rest.

---

You are setting up the Google Maps key for the Android apps of GoServe Native. I am Satvik, the owner. I am not technical: tell me in plain words what you need from me and what you did.

## The one rule that cannot be broken

**The key itself is never shown.** It must not appear in the terminal, in your messages to me, in a file inside any git repo, in a commit or in a log. You may show its name, its id and its restrictions. None of these is the key.

How to keep the rule:
- Never run `gcloud services api-keys get-key-string` on its own. Run it only inside the one pipe in step 8, which sends the key straight into GitHub.
- When you create the key, send the command's output to `/dev/null`, because Google prints the new key there. Then find the key's id with `api-keys list`, which never prints the key.
- Do not put the key in a variable, `app.json`, `.env`, a script or any repo file. Do not `echo`, `tee` or `cat` it.
- If the key ever appears on screen by accident, tell me at once. Then delete that key (`gcloud services api-keys delete`) and make a new one.

## What it costs

Google's price list gives "Maps SDK" for Android and iPhone unlimited use at no charge. That holds for a plain map with no map ID, which is how our app draws it. Google still wants a billing account (a card) on the project before it turns the map on. Step 4 adds a budget of ₹1, so any charge at all would email me (owner's choice, 10 Dec 2026).

Do not add a map ID, Street View, Places or Directions to this key: those are billed.

## Steps

0. **Check the tools.**
   - `gcloud --version`. If it is missing, tell me the one install command for this computer (on a Mac: `brew install --cask google-cloud-sdk`) and wait.
   - `gh auth status`. It must be signed in as `satvik-jain-iitd` with the `repo` scope. If a scope is missing, give me the one command (`gh auth refresh -s repo`).
   - `keytool -help` (it comes with Java). If it is missing, tell me how to install Java and wait.
   - `node --version` (needed for step 6).
1. **Sign in to Google Cloud as `klickbae8yt@gmail.com` only.** Run `gcloud auth login klickbae8yt@gmail.com`. A browser opens and I sign in. Then `gcloud auth list` must show this account as active. Do not use any other Google account. If another one is active, switch with `gcloud config set account klickbae8yt@gmail.com`.
2. **Choose the project.** Run `gcloud projects list` and show me the names and ids. Ask me which one to use. If none fits, offer to create `goserve-native-maps`, adding a short suffix if that id is taken (`gcloud projects create <id> --name="GoServe Native maps"`). Change nothing in any other project. Call the chosen id `P` below.
3. **Billing.** Run `gcloud billing projects describe P`.
   - If billing is already on, go to step 4.
   - If not, run `gcloud billing accounts list`. If there is an open account, show me its name and ask "link it to P?". Link only after my yes: `gcloud billing projects link P --billing-account=<ACCOUNT_ID>`.
   - If there is no open account, stop and give me the clicks: open https://console.cloud.google.com/billing while signed in as klickbae8yt@gmail.com → Create account → country India → add the card. Wait until I say done, then link the account.
4. **Budget alert, so a charge can never be a surprise.**
   - Turn on the budgets service: `gcloud services enable billingbudgets.googleapis.com --project P`.
   - Read the account's currency: `gcloud billing accounts describe <ACCOUNT_ID> --format='value(currencyCode)'`.
   - Create the budget (amount 1 in INR, or the smallest unit of the account's own currency): `gcloud billing budgets create --billing-account=<ACCOUNT_ID> --display-name="GoServe maps guard" --budget-amount=1INR --threshold-rule=percent=0.5 --threshold-rule=percent=0.9 --threshold-rule=percent=1.0 --filter-projects=projects/P`.
   - If the project already has other spend, a ₹1 budget on the whole project would email me at once: then filter it to the Maps SDK for Android service only, or ask me.
   - A budget only emails; it never stops the map.
   - If this fails, give me the clicks (Billing → Budgets & alerts → Create budget) and carry on. A failed budget must not stop the key.
4b. **Keep it free (owner's ask, 10 Dec 2026). Do this right after step 5, once the map is on.** Only the plain map is free without limit; inside the same SDK, Street View and maps loaded with a map ID are billed.
   - In P's quotas for Maps SDK for Android, set the daily limit of Dynamic Street View, and of any limit that counts only maps loaded with a map ID, to 0. Do not cap the plain map loads. Use `gcloud beta quotas preferences create` (or `gcloud alpha services quota update`); if neither works, give me the clicks: Console → APIs & Services → Maps SDK for Android → Quotas & system limits.
   - Keep the key on Maps SDK for Android only (step 7). Do not turn on any other Maps API for it, and do not make a map ID.
   - Do not set up anything that switches billing off by itself: it would stop every paid service in P and leave the map blank.
5. **Turn on the map:** `gcloud services enable maps-android-backend.googleapis.com apikeys.googleapis.com --project P`.
6. **Read the apps' fingerprint.** The test builds in GitHub are signed with the debug key from Expo's app template. Read its SHA-1 in a temporary folder outside every repo:
   ```
   T=$(mktemp -d) && cd "$T" && npm pack expo-template-bare-minimum@sdk-58 --silent && tar -xzf expo-template-bare-minimum-*.tgz && keytool -list -v -keystore package/android/app/debug.keystore -alias androiddebugkey -storepass android -keypass android | grep 'SHA1:'
   ```
   The SHA-1 and the `android` password are public; showing them is fine. If the `sdk-58` tag is missing, run `npm view expo-template-bare-minimum dist-tags` and use the tag for SDK 58. Delete the temporary folder afterwards.
7. **Make the key,** restricted to Maps SDK for Android and to the two apps that show a map:
   ```
   gcloud services api-keys create --project P --display-name="GoServe Android maps" \
     --api-target=service=maps-android-backend.googleapis.com \
     --allowed-application=sha1_fingerprint=<SHA1>,package_name=in.goserve.customer \
     --allowed-application=sha1_fingerprint=<SHA1>,package_name=in.goserve.admin \
     > /dev/null 2>&1 && echo created
   ```
   Then find its id, which prints no key: `gcloud services api-keys list --project P --filter='displayName="GoServe Android maps"' --format='value(uid)'`. If a key with this name already exists, do not make a second one: check its restrictions in step 9 and use it.
8. **Put the key into GitHub, in one pipe:**
   ```
   gcloud services api-keys get-key-string <KEY_ID> --project P --format='value(keyString)' | gh secret set GOOGLE_MAPS_ANDROID_KEY --repo satvik-jain-iitd/goserve-native
   ```
   Then `gh secret list --repo satvik-jain-iitd/goserve-native` must show `GOOGLE_MAPS_ANDROID_KEY` with today's date.
9. **Check the restrictions:** `gcloud services api-keys describe <KEY_ID> --project P --format='yaml(displayName,restrictions)'`. It must list only `maps-android-backend.googleapis.com` and the two package names with the SHA-1.
10. **Change nothing else.** Do not commit, push, open a pull request, or change a workflow, `app.json` or any code. Do not touch the GoServe web repo or its PWA/TWA app. This job changes Google Cloud and one GitHub secret only.

## What to give me at the end

One table:

| Item | Result |
|---|---|
| Google account used | |
| Project id | |
| Billing linked | yes / no (what I must do) |
| Budget alert | yes, ₹1 (or what was set) / no (the clicks) |
| Street View and map-ID quotas | 0 / not set (the clicks) |
| Maps SDK for Android | on / off |
| Key name and id (not the key) | |
| Restrictions | the API; the two apps; the SHA-1 |
| GitHub secret `GOOGLE_MAPS_ANDROID_KEY` | set on date / not set (why) |

Then, in plain words:
1. Anything I must still do, as exact clicks.
2. Whether the key was shown on screen at any point.
3. The line to send back to the other Claude session: "Maps key set on <date>: project <id>, key <name> restricted to Maps SDK for Android, in.goserve.customer and in.goserve.admin with SHA-1 <sha1>; secret GOOGLE_MAPS_ANDROID_KEY set."

Later, when the apps go to the Play Store, Google Play signs them with its own key. That key's SHA-1 (Play Console → the app → Test and release → App integrity) must then be added to this key's allowed apps. Remind me of that.

If anything is unclear or a command fails, stop and ask me. Do not guess, and do not make a placeholder key.
