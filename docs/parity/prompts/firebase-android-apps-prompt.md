# Prompt for Claude Code: connect the native apps to GoServe's existing Firebase (push alerts)

Paste everything below the line into Claude Code on Satvik's Mac. It reuses the Firebase project web already uses for push (`goserve-1b31a`), adds the three staff apps to it, and stores one Android Firebase file as the GitHub secret `GOOGLE_SERVICES_JSON_BASE64` of `satvik-jain-iitd/goserve-native`. Nothing is committed and no file content is shown.

Why: web's Play app already gets push through this project (`in.goserve.customer`), and the server already sends through it (`supabase/functions/_shared/fcm.ts`). The native customer app has the same Android id, so it can use the same project. The kitchen, rider and admin apps are not in it yet. Once the secret is set, the native builds include Firebase and the phone's push token works with web's own server.

---

You are helping me (Satvik, non-technical founder) connect GoServe's native Android apps to our existing Firebase project. Talk to me in simple Hinglish. Do each step, then tell me in one line what happened.

## Hard rules

1. **Only the project `goserve-1b31a`.** Do not create a new Firebase project. Do not change, delete or re-register the existing `in.goserve.customer` app, the Cloud Messaging settings, the service accounts or any key.
2. **Nothing is shown and nothing is committed.** The Firebase file holds a public Firebase key: still never print its content, never write it inside a git folder, never commit it. Work in a temporary folder made with `mktemp -d` and delete it at the end.
3. **Do not** touch the GoServe web repo, its Play app, Supabase, or any workflow. This job adds three apps in Firebase and sets one GitHub secret.
4. Before each step that writes (adding an app, setting the secret), say what you will write and wait for my "haan".

## Step 1: check the tools (read only)

- `gh auth status` must show `satvik-jain-iitd` with access to `satvik-jain-iitd/goserve-native`.
- `firebase --version`. If missing: `npm install -g firebase-tools`. Then `firebase login` (it opens the browser; I sign in with the Google account that owns GoServe's Firebase).
- `firebase projects:list`: find `goserve-1b31a`. Show me only its name and id, and ask "ye wahi project hai jisme web ka push chalta hai?".

## Step 2: what is already there (read only)

```bash
firebase apps:list ANDROID --project goserve-1b31a
```

Show me a table of the Android apps: display name and package name only. We need these four package names:

| App | Package name |
|---|---|
| Customer | `in.goserve.customer` (should already be there, from web's Play app) |
| Kitchen | `in.goserve.kitchen` |
| Rider | `in.goserve.rider` |
| Admin | `in.goserve.admin` |

## Step 3: add the missing ones (after my "haan")

For each package name that is missing, one command (only the missing ones):

```bash
firebase apps:create ANDROID "GoServe Kitchen" --package-name in.goserve.kitchen --project goserve-1b31a
firebase apps:create ANDROID "GoServe Rider" --package-name in.goserve.rider --project goserve-1b31a
firebase apps:create ANDROID "GoServe Admin" --package-name in.goserve.admin --project goserve-1b31a
```

Then run `firebase apps:list ANDROID --project goserve-1b31a` again and show me the table.

## Step 4: one file for all four, into the secret (after my "haan")

```bash
T=$(mktemp -d)
# one config per app id (the ids come from apps:list; never print the files)
for ID in <the four Android app ids>; do
  firebase apps:sdkconfig ANDROID "$ID" --project goserve-1b31a -o "$T/$ID.json" >/dev/null
done
# merge: one project_info, every client once (by package name)
python3 - "$T" <<'PY'
import json, os, sys
d = sys.argv[1]; out = None; seen = {}
for f in sorted(os.listdir(d)):
    if not f.endswith(".json"): continue
    j = json.load(open(os.path.join(d, f)))
    out = out or {k: v for k, v in j.items() if k != "client"}
    for c in j.get("client", []):
        seen[c["client_info"]["android_client_info"]["package_name"]] = c
out["client"] = list(seen.values())
json.dump(out, open(os.path.join(d, "google-services.json"), "w"))
print("project:", out["project_info"]["project_id"], "| apps:", ", ".join(sorted(seen)))
PY
```

The printed line must say project `goserve-1b31a` and list all four package names. If not, stop and tell me. Then:

```bash
base64 < "$T/google-services.json" | tr -d '\n' | gh secret set GOOGLE_SERVICES_JSON_BASE64 --repo satvik-jain-iitd/goserve-native
rm -rf "$T"; unset T ID
gh secret list --repo satvik-jain-iitd/goserve-native | grep GOOGLE_SERVICES_JSON_BASE64
```

## Step 5: report (in Hinglish, short)

```
Firebase project: goserve-1b31a
Android apps: customer <already|added>, kitchen <...>, rider <...>, admin <...>
Secret GOOGLE_SERVICES_JSON_BASE64: set at <time>
Temp folder deleted: yes
Not done (later, needs the Apple account): iPhone apps and the APNs key in Firebase
```

Tell me: "Native tab ko bolo: Firebase secret set ho gaya." and stop.
