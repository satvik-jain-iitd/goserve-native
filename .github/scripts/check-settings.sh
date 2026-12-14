#!/usr/bin/env bash
# Says which settings this workflow can read, by name only, and whether the server they point at is the test server.
# A value is never printed and never written to a file. The names are those of docs/parity/16-secrets.md.
set -uo pipefail
OUT="$RUNNER_TEMP/shots"
mkdir -p "$OUT"
# E1a: EXPO_PUBLIC_E2E_SIGNIN=1 builds the rider app with a test-only email sign-in. Only the CI picture run's live build may
# have it; android-shots.yml says so with SHOTS_LIVE=1. Any other build with the flag set at all stops here (phone builds too).
if [ -n "${EXPO_PUBLIC_E2E_SIGNIN:-}" ] && [ "${SHOTS_LIVE:-}" != "1" ]; then
  echo "REFUSED: EXPO_PUBLIC_E2E_SIGNIN is set, but this is not the live picture run (SHOTS_LIVE=1). Test-only sign-in stays out of this build."
  exit 1
fi
python3 - "$OUT/settings.json" <<'PY'
import base64, json, os, subprocess, sys

names = ["EXPO_PUBLIC_SUPABASE_URL", "EXPO_PUBLIC_SUPABASE_ANON_KEY", "EXPO_PUBLIC_MAP_TILES", "EXPO_PUBLIC_VAPID_PUBLIC_KEY",
         "EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID", "GOOGLE_SERVICES_JSON_BASE64", "GOOGLE_MAPS_ANDROID_KEY",
         "E2E_CUSTOMER_EMAIL", "E2E_CUSTOMER_PASSWORD", "E2E_KITCHEN_EMAIL", "E2E_KITCHEN_PASSWORD",
         "E2E_RIDER_EMAIL", "E2E_RIDER_PASSWORD", "E2E_ADMIN_EMAIL", "E2E_ADMIN_PASSWORD"]
out = {"settings": {n: ("set" if os.environ.get(n) else "missing") for n in names}}

url, key = os.environ.get("EXPO_PUBLIC_SUPABASE_URL", ""), os.environ.get("EXPO_PUBLIC_SUPABASE_ANON_KEY", "")
ref = url.split("//")[-1].split(".")[0] if url else ""
# The test project's address starts with these letters; production's does not (docs/parity/16-secrets.md).
out["server"] = "missing" if not ref else "test" if ref.startswith("tmxyiz") else "NOT THE TEST SERVER"

# The public key is a token whose middle part names its project and its role. Only those two words are read.
try:
    part = key.split(".")[1]
    claims = json.loads(base64.urlsafe_b64decode(part + "=" * (-len(part) % 4)))
    out["key_is_for_this_server"] = "yes" if claims.get("ref") == ref else "no"
    role = claims.get("role", "")
    out["key_role"] = "anon (public, as it must be)" if role == "anon" else "DANGER: this is not the public key" if role else "cannot tell"
except Exception:
    out["key_is_for_this_server"] = "cannot tell" if key else "missing"
    out["key_role"] = "cannot tell" if key else "missing"

# One read-only call, to the test server only: does it accept the address and the key?
out["server_answers"] = "skipped"
if out["server"] == "test" and key and out["key_role"].startswith("anon"):
    try:
        code = subprocess.run(["curl", "-s", "-o", "/dev/null", "-m", "20", "-w", "%{http_code}", url.rstrip("/") + "/auth/v1/health",
                               "-H", "apikey: " + key], capture_output=True, text=True, timeout=30).stdout.strip()
        out["server_answers"] = "yes (HTTP 200)" if code == "200" else f"no (HTTP {code})"
    except Exception as e:
        out["server_answers"] = "no (" + type(e).__name__ + ")"

with open(sys.argv[1], "w") as f:
    json.dump(out, f, indent=2)
print(json.dumps({k: v for k, v in out.items() if k != "settings"}), "| set:", sum(v == "set" for v in out["settings"].values()), "of", len(names))
PY
exit 0
