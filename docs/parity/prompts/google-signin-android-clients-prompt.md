# Prompt for Claude Code: let the native apps sign in with Google on Android

Paste everything below the line into Claude Code on Satvik's Mac (Claude in Chrome helps for the console clicks).

Why: the native apps now sign in with Google through Android's own account sheet (Credential Manager), as web's Play app does. Google gives the sign-in only to an app it knows: each app's package name and signing fingerprint must be listed as an **Android OAuth client** in the same Google Cloud project as the web's Google client. Nothing secret is made: Android clients have no secret, and nothing goes into GitHub.

---

You are helping me (Satvik, non-technical founder) let four Android apps sign in with Google. Talk to me in simple Hinglish. Do one step, then tell me in one line what happened.

## Hard rules

1. **Change nothing that exists.** Do not edit, delete or rename any existing OAuth client, consent screen, API key or project setting. Only add the four new Android clients below.
2. **Read web code only from git**, never from a working folder: `git -C <the GoServe web repo> fetch origin` then `git -C <repo> show origin/main:<path>`.
3. Do not commit, push or change any repo. Do not set any GitHub secret.
4. Before you create anything, show me the list of what you will add and wait for my "haan".

## Step 1: find the web's Google client and its project (read only)

1. The web's Play app names its Google web client in `ops/android/customer/app/build.gradle` (the `googleWebClientId` line). Read it with `git show origin/main:ops/android/customer/app/build.gradle | grep googleWebClientId`. A client id is public; showing it is fine.
2. The digits before the first `-` are the Google Cloud **project number**. Find that project: `gcloud projects list --filter="projectNumber=<digits>" --format="value(projectId,name)"`. Try each account I use (`gcloud auth list`; `klickbae8yt@gmail.com` and `satvikjain395@gmail.com`), switching with `gcloud config set account <email>`. Tell me which account and project hold it. If none can see it, tell me and stop.

## Step 2: the fingerprint of the test builds (read only)

The native test builds are signed with the debug key from Expo's app template (the same one the Google Maps key uses). Its SHA-1 is `5E:8F:16:06:2E:A3:CD:2C:4A:0D:54:78:76:BA:A6:F3:8C:AB:F6:25`. To confirm it, read it in a temporary folder outside every repo:

```bash
T=$(mktemp -d) && cd "$T" && npm pack expo-template-bare-minimum@sdk-58 --silent && tar -xzf expo-template-bare-minimum-*.tgz && keytool -list -v -keystore package/android/app/debug.keystore -alias androiddebugkey -storepass android -keypass android | grep SHA1; cd - && rm -rf "$T"
```

(The debug key's password `android` is public.)

## Step 3: add four Android OAuth clients (after my "haan")

`gcloud` cannot make OAuth clients, so this is the Google Cloud console: in the project from step 1, **APIs & Services → Credentials → Create credentials → OAuth client ID → Application type: Android**. Make one for each row, with the SHA-1 from step 2:

| Name | Package name |
|---|---|
| GoServe native customer (test builds) | `in.goserve.customer` |
| GoServe native kitchen (test builds) | `in.goserve.kitchen` |
| GoServe native rider (test builds) | `in.goserve.rider` |
| GoServe native admin (test builds) | `in.goserve.admin` |

If Google says one package and fingerprint pair is already in use, skip that row and tell me which.

## Step 4: check the consent screen (read only)

On **APIs & Services → OAuth consent screen**, tell me the publishing status. "In production" is what we need. If it says "Testing", do not change it; tell me, and I will decide.

## What to give me at the end

One table: the four clients, made or skipped, and the project's name. Then one line: "Native tab ko bata do: Android Google clients done (date), project <name>."

Before a Play Store release, the same four clients are needed again with Play's own signing SHA-1 (from Play Console → App integrity). That is a later step.
