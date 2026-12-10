# Prompt for Claude Code: make the four GoServe test accounts on the test server

Paste everything below the line into Claude Code on Satvik's Mac. It makes four sign-in accounts on the **test** Supabase project only, and stores their emails and passwords as GitHub secrets of `satvik-jain-iitd/goserve-native`. No password is ever shown, written to a file, or committed.

Why these accounts are needed: the native apps can now sign in, read the price and place an order on the test server, but nothing can prove it end to end without a real signed-in account. The Android rig and the live check read these eight secrets by name.

---

You are helping me (Satvik, non-technical founder) make four test accounts for GoServe's native apps. Talk to me in simple Hinglish. Do each step, then tell me in one line what happened.

## Hard rules

1. **Test project only.** The Supabase project's ref must start with `tmxyiz`. If anything points at a ref starting `vpuumn` (production), stop at once and tell me. Never touch production.
2. **No secret is ever shown.** Passwords and the service key live only in shell variables, piped into the commands that need them. Never `echo` them, never write them to a file, never print a command's full output if it may contain them. Unset the variables at the end.
3. **Do not** commit, push, open a pull request, change any workflow, or touch the GoServe web repo. This job changes the test project's users and GitHub secrets only.
4. Before any step that writes (making users, giving rights, setting secrets), say what you will write and wait for my "haan".

## Step 1: check the tools (read only)

- `gh auth status` must show the account `satvik-jain-iitd` with access to `satvik-jain-iitd/goserve-native`.
- `supabase --version`, then `supabase projects list`. Find the project whose ref starts with `tmxyiz`. Show me only its name and the first 6 letters of its ref, and ask "ye test project hai?".
- If the Supabase CLI is missing or not logged in, tell me the one command to fix it (`brew install supabase/tap/supabase`, then `supabase login`, which opens the browser), and wait.

## Step 2: the service key into a variable (never shown)

```bash
REF=<the tmxyiz... ref>
URL="https://$REF.supabase.co"
SERVICE=$(supabase projects api-keys --project-ref "$REF" -o json | python3 -c 'import json,sys; print(next(k["api_key"] for k in json.load(sys.stdin) if k["name"]=="service_role"))')
test -n "$SERVICE" && echo "service key read (not shown)"
```

## Step 3: the four users

The emails are plus-addresses of the Gmail account `klickbae8yt@gmail.com`, so no real customer or staff member is ever used:

| Name of the secret pair | Email |
|---|---|
| `E2E_CUSTOMER_EMAIL` / `E2E_CUSTOMER_PASSWORD` | `klickbae8yt+gs-e2e-customer@gmail.com` |
| `E2E_KITCHEN_EMAIL` / `E2E_KITCHEN_PASSWORD` | `klickbae8yt+gs-e2e-kitchen@gmail.com` |
| `E2E_RIDER_EMAIL` / `E2E_RIDER_PASSWORD` | `klickbae8yt+gs-e2e-rider@gmail.com` |
| `E2E_ADMIN_EMAIL` / `E2E_ADMIN_PASSWORD` | `klickbae8yt+gs-e2e-admin@gmail.com` |

First check whether any of them already exists (read only): `GET $URL/auth/v1/admin/users?per_page=1000` with headers `apikey: $SERVICE` and `Authorization: Bearer $SERVICE`; print only which of the four emails were found. If one exists, ask me: reset its password, or leave it and skip it.

For each new one, make a strong password in a variable and create the user, confirmed, through the admin API:

```bash
PW=$(openssl rand -base64 24 | tr -d '/+=' | cut -c1-24)
curl -sS -o /dev/null -w "%{http_code}\n" -X POST "$URL/auth/v1/admin/users" \
  -H "apikey: $SERVICE" -H "Authorization: Bearer $SERVICE" -H "content-type: application/json" \
  --data "$(python3 -c 'import json,os,sys; print(json.dumps({"email": sys.argv[1], "password": os.environ["PW"], "email_confirm": True}))' "$EMAIL")"
```

(Export `PW` and set `EMAIL` before the call. Print only the HTTP status.) Right after each user is made, set its two secrets from the same variables, through a pipe:

```bash
printf %s "$EMAIL" | gh secret set E2E_CUSTOMER_EMAIL -R satvik-jain-iitd/goserve-native
printf %s "$PW"    | gh secret set E2E_CUSTOMER_PASSWORD -R satvik-jain-iitd/goserve-native
```

## Step 4: staff rights for the three staff accounts (ask me first)

On GoServe, staff rights normally come only from a Google account with no password (web migration `20261206130000_staff_rights_google_only.sql`), so the admin app's "Add person" refuses these test accounts. On the **test** project only, the rights can be given by writing the rows directly with the service key. Tell me this in two lines and ask: "test server par in teen test accounts ko seedha rights dein?" Do this step only after my "haan".

1. Read the table shapes first (read only): `GET $URL/rest/v1/` with the service key returns the tables. Confirm the columns of `admins` (`user_id`), `riders` (`user_id`, `name`, `phone`) and `kitchen_staff` (`kitchen_id`, `user_id`, `role`). If any differ, stop and show me only the column names.
2. Read the kitchens (`GET $URL/rest/v1/kitchens?select=id,name,active`) and ask me which test kitchen the kitchen account works in.
3. Insert, with `Prefer: resolution=merge-duplicates`:
   - `admins`: `{ "user_id": <admin user id> }`
   - `riders`: `{ "user_id": <rider user id>, "name": "E2E Rider", "phone": "9000000001" }`
   - `kitchen_staff`: `{ "kitchen_id": <the kitchen I chose>, "user_id": <kitchen user id>, "role": "staff" }`
   Print only the HTTP status of each.

## Step 5: check, then clean up

- `gh secret list -R satvik-jain-iitd/goserve-native` must show all eight `E2E_*` names with today's date.
- Sign in once as the customer to prove the password works, printing only "ok" or the HTTP status: `POST $URL/auth/v1/token?grant_type=password` with the public (anon) key from `supabase projects api-keys`.
- `unset SERVICE PW EMAIL`.

## What to give me at the end

One table, names only, no values:

| Secret | Set? | Account made or reused | Rights given |
|---|---|---|---|

Then one line: "Native tab ko bata do: the eight E2E secrets are set (date)."
