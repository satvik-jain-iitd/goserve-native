# Prompt for Claude Code: set every GitHub secret GoServe Native needs

Give this whole file to Claude Code on Satvik's own computer, where the GitHub CLI (`gh`) is signed in as him. It can be run again at any time: it sets what is new and leaves the rest alone.

---

You are setting GitHub Actions secrets and variables for the repo `satvik-jain-iitd/goserve-native`, using the GitHub CLI. I am Satvik, the owner. I am not technical: tell me in plain words what you need from me and what you did.

## The one rule that cannot be broken

**A secret value is never shown.** Not in the terminal output, not in your messages to me, not in a file inside any git repo, not in a commit, not in a log. You may show names, lengths and "set / not set". If you ever see a value on screen by accident, tell me at once which one, so I can replace it.

How to keep the rule:
- Do not `cat`, `echo`, `print` or `grep` a line that holds a value. To look for a key in a file, print the key names only, for example `cut -d= -f1 .env`.
- Pass a value to `gh` through a pipe or a file, never as text in the command line:
  - a text value from an env file: `grep -m1 '^VITE_SUPABASE_URL=' app/.env | cut -d= -f2- | tr -d '\r\n"' | gh secret set EXPO_PUBLIC_SUPABASE_URL --repo satvik-jain-iitd/goserve-native`
  - a file: `base64 < google-services.json | tr -d '\n' | gh secret set GOOGLE_SERVICES_JSON_BASE64 --repo satvik-jain-iitd/goserve-native`
- When I must type a value myself, ask me to paste it into a new file outside every repo (for example `~/goserve-secrets-tmp/NAME.txt`), read it from there with a pipe, then delete the file. Do not ask me to paste a value into this chat.
- Delete every temporary file you made, and say that you did.

## What to set

The list is in the repo, and it is the only list: `docs/parity/16-secrets.md` on branch `parity/port`. Read it first (`git fetch origin parity/port` and `git show origin/parity/port:docs/parity/16-secrets.md`). It gives every name, whether it is a secret or a variable, what it is, where the value is found, and when it is needed.

- Group A: set all of it now.
- Group B: set what I already have. For the rest, tell me the exact clicks to get it.
- Group C is production. Do not set any of it unless I say "set production" in this session.
- Group D: set a name only if I say that tool is in use.
- Group E: never set these here. If you find such a value on my computer, leave it where it is and do not read it.

If the list in the repo and this prompt disagree, the list wins.

## Steps

1. **Check the tools.** Run `gh auth status`. The account must be able to manage `satvik-jain-iitd/goserve-native`; if a scope is missing, tell me the one command to run (`gh auth refresh -s repo`). Run `gh secret list --repo satvik-jain-iitd/goserve-native` and `gh variable list --repo satvik-jain-iitd/goserve-native`: these show names and dates only. Keep the result as "before".
2. **Find the values that are already on this computer,** without showing them. Look in my clone of the web repo `satvik-jain-iitd/GoServe` (ask me where it is if you cannot find it): the env files under `app/` (print key names only), and `ops/android/customer/app/google-services.json`. Read only; change nothing in that repo.
3. **Check the Firebase file before using it.** Print only the app ids it lists (the `package_name` fields). It must list `in.goserve.customer`, `in.goserve.kitchen`, `in.goserve.rider` and `in.goserve.admin`. If some are missing, stop for that one secret and tell me the clicks: Firebase console → Project settings → Your apps → Add app → Android → the missing id → download the new `google-services.json`. Then use the new file.
4. **Make sure the values are test values.** Before setting the Supabase address, show me only its host name's first 6 letters and ask "is this the test project?". Set it only after my yes. Never set a production value into a name without `_PROD`.
5. **Set each secret and variable** with `gh secret set` or `gh variable set`, one at a time, through a pipe. After each one, confirm with `gh secret list` that the name is there with today's date.
6. **For the four test accounts** (`E2E_*`): if I do not have them, tell me how to make them on the test server, or ask me whether you should skip them for now. Never use a real customer's or staff member's account.
7. **Do not** commit, push, open a pull request, change a workflow or touch any other repo. This job changes GitHub settings only.
8. **Clean up.** Delete the temporary files. Clear nothing else.

## What to give me at the end

One table, names only:

| Name | Group | Kind | State | Note |
|---|---|---|---|---|

State is one of: `set today`, `was already set`, `not set: I need this from you`, `not set: production, not asked`, `not set: tool not in use`, `never set here`.

Then, in plain words:
1. What I must do next, as exact clicks, for every `I need this from you` row.
2. Whether any value was shown on screen by accident.
3. The line to send back to the other Claude session: "Secrets set on <date>: <the names that are set>".

If anything is unclear or a command fails, stop and ask me. Do not guess a value, and do not make up a placeholder: an empty secret is better than a wrong one.
