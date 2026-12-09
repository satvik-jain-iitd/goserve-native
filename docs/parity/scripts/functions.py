#!/usr/bin/env python3
"""The function map: the 25 native functions (CAP rows), how web and the Play app do each, and what native has today.

  python3 docs/parity/scripts/functions.py <path to a clone of the web repo>

Each row carries a measurement, not a memory: the number of matching lines in web at the pinned commit, and in native
at HEAD, per app. The words in `web_how`, `native_how` and `target` are written by hand and must agree with the numbers
beside them. Writes 04-functions.csv, sets the CAP rows of 02-trace.csv and one finding per function that is not done.

States
  WEBVIEW          done inside a web view (against REQ-02)
  MOCK             a local stand-in; no real service behind it
  WEB-ONLY         the code works only when native is drawn in a browser
  PARTIAL          some apps or some cases have it
  MISSING          nothing
  UNOBSERVED       code exists in every app that needs it; the behaviour has not been compared on a phone
  PENDING-OWNER    waits on a decision
"""
import os, subprocess, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ledger import REPO, Ledger, git, web_commit, write_csv  # noqa: E402

SHELL = "ops/android/customer/app/src/main"
APPS = ("customer", "kitchen", "rider", "admin-ops")

# id, web_how, web pattern, shell (what the Play app adds), native_how, native pattern, target, state, severity, decision
ROWS = [
 ("render", "The browser draws the page (DOM and CSS)", None, "One Android WebView around the web app (LauncherActivity.java)",
  "React Native views, except one web view for the map", r"react-native-webview|<WebView",
  "Native views only; the web view package leaves the build", "WEBVIEW", "S1", ""),
 ("map", "Leaflet, tiles from a setting", r"leaflet", "",
  "Leaflet inside a web view (LeafletMap.native.tsx, leafletHtml.ts), customer app only", r"leaflet|Leaflet",
  "A native map view. Same tiles or another engine: DEC-06", "WEBVIEW", "S1", "DEC-06"),
 ("place-search", "Edge functions place-search and geocode (Ola Maps, then the pin table), with credit lines", r"place-search|geocode", "",
  "A public Nominatim address in lib/geo.ts; no geocoder for a point (lib/addresses.ts)", r"nominatim|searchPlaces|geocode",
  "The same two functions and the same credit lines", "MOCK", "S1", ""),
 ("location", "Browser geolocation and its permission state", r"navigator\.geolocation|permissions\.query",
  "Android's own location ask, one at a time (LocationAsk.java, PendingAsk.java); FINE and COARSE in the manifest",
  "Customer: one location read with expo-location. Rider: browser geolocation only, so nothing on a phone", r"expo-location|getCurrentPositionAsync|requestForegroundPermissions|geolocation",
  "Customer: permission and one fix. Rider: a location service that keeps running (guide, Kotlin module; DEC-20)", "PARTIAL", "S1", "DEC-20"),
 ("push", "Web push in the browser", r"PushManager|pushManager|Notification\.|serviceWorker",
  "FCM (GoServeFCMService.java) and one live order card with five steps and a call button (OrderNotificationHelper.java, OrderStage.java); POST_NOTIFICATIONS",
  "Nothing", r"expo-notifications|firebase|messaging\(\)|notifee",
  "FCM, a notification channel, the same order card", "MISSING", "S1", ""),
 ("auth", "Supabase sign-in: Google, phone code, email switch", r"signInWithOAuth|signInWithOtp|signInWithIdToken|verifyOtp",
  "Android's Google account sheet, with four named failure causes (GoogleAnswer.java)",
  "Buttons only; a sample customer; staff doors are mocks", r"@supabase|supabase|GoogleSignin|google-signin\b.*from",
  "Native Google sign-in and a Supabase session kept safely", "MOCK", "S1", ""),
 ("data", "Supabase: database functions, edge functions, tables, two storage buckets", r"\.rpc\(|functions\.invoke|/functions/v1/", "",
  "packages/api-client: mock data in memory", r"mockData|mock",
  "The same calls, through TanStack Query (guide)", "MOCK", "S1", ""),
 ("realtime", "Supabase channels", r"\.channel\(|postgres_changes|broadcast", "",
  "A local bus inside the app (packages/api-client/src/realtimeBus.ts)", r"realtimeBus",
  "Supabase channels, scoped, with a refetch when the app comes back (guide)", "MOCK", "S1", ""),
 ("storage", "localStorage and sessionStorage, 21 named keys", r"localStorage|sessionStorage", "",
  "Memory only: every saved value is lost when the app closes", r"AsyncStorage|react-native-mmkv|MMKV|SecureStore",
  "Saved values that survive a restart, same meaning per key (guide: MMKV)", "MISSING", "S1", ""),
 ("network", "navigator.onLine, online and offline events, an offline screen", r"navigator\.onLine|\"online\"|\"offline\"",
  "A 'No internet' page for a network failure of the page (ShellRules.java)",
  "Reads navigator.onLine, which exists only in a browser", r"netinfo|NetInfo|navigator\.onLine",
  "A network state listener on the phone", "WEB-ONLY", "S1", ""),
 ("back", "A history chain: sheet, then screen, then leave", r"history\.(pushState|back|replaceState)|popstate", "The WebView's back goes through the page's history",
  "One handler, in the rider's payment sheet", r"BackHandler",
  "Android Back button and gesture in the same order, in every sheet and screen (guide: BackHandler in sheets)", "PARTIAL", "S1", ""),
 ("keyboard", "Sheets follow the visual viewport", r"visualViewport", "",
  "Keyboard handling in two customer files", r"KeyboardAvoidingView|keyboard-controller|Keyboard\.",
  "Nothing hidden behind the keyboard, in every screen with a field (guide: react-native-keyboard-controller)", "PARTIAL", "S2", ""),
 ("insets", "env(safe-area-inset-*)", r"safe-area-inset", "",
  "react-native-safe-area-context, used in all four apps", r"useSafeAreaInsets|SafeAreaProvider|SafeAreaView",
  "Status bar and gesture bar insets equal to web's in the Play app; edge to edge (guide)", "UNOBSERVED", "", ""),
 ("theme", "Day by default; Night pinned in storage (gs-theme); every token switches", r"gs-theme|data-theme|dataset\.theme", "",
  "No switch. The customer's Look control only remembers the pick; kitchen and the admin gate are fixed to Night colours", r"Palette\.night|useColorScheme|Appearance\.",
  "The same rule in all four apps, with status and navigation bar colours per theme", "MISSING", "S1", "DEC-04"),
 ("call", "tel: links", r"tel:", "Links that leave the site open in the phone's other apps (ShellRules.java)",
  "Linking.openURL with tel:", r"Linking\.openURL|tel:",
  "The dialler opens with the number", "UNOBSERVED", "", ""),
 ("share", "The share sheet: a link in admin, and a picture made from the founder's note", r"navigator\.share|canShare", "",
  "Share.share with text in two files; no picture is made", r"Share\.share|expo-sharing|view-shot|captureRef",
  "Native share; the founder's note shared as a picture", "PARTIAL", "S2", ""),
 ("clipboard", "navigator.clipboard", r"navigator\.clipboard", "", "Nothing", r"Clipboard|expo-clipboard",
  "Copy to the clipboard", "MISSING", "S2", ""),
 ("haptics", "One vibration pattern on an alert", r"navigator\.vibrate|vibrate\(", "", "Nothing", r"Vibration|expo-haptics|Haptics",
  "The same vibration", "MISSING", "S3", ""),
 ("files", "File inputs in admin: a dish photo, a payment QR", r"type=\"file\"|type: \"file\"", "", "Nothing", r"image-picker|ImagePicker|document-picker",
  "An image picker and an upload to the same bucket", "MISSING", "S1", ""),
 ("analytics", "PostHog", r"posthog", "", "Nothing", r"posthog|PostHog",
  "The same events", "MISSING", "S2", ""),
 ("links", "Verified links for the site (assetlinks.json)", None, "An intent filter with autoVerify for /customer/ (AndroidManifest.xml)",
  "No intent filter and no scheme in any app.json", r"intentFilters|expo-linking|getInitialURL",
  "Android app links that open the right screen", "MISSING", "S2", ""),
 ("legal", "/privacy/ and /terms/ are web pages", r"/privacy/|/terms/", "",
  "The two links are drawn and do nothing", r"onPrivacy|onTerms",
  "Native screens, or the phone's browser: DEC-07", "PENDING-OWNER", "S2", "DEC-07"),
 ("updates", "A service worker update flow", r"registerSW|updateSW|needRefresh|controllerchange", "A Play Store update",
  "Nothing", r"expo-updates|Updates\.",
  "Store updates for native changes, over-the-air for the rest (guide: EAS Update and EAS Build)", "MISSING", "S3", ""),
 ("text-size", "Follows the browser's and the phone's font size", None, "",
  "React Native's default: text grows with the phone's setting, with no upper limit", r"maxFontSizeMultiplier|allowFontScaling",
  "The same answer as the Play app to Android's font size. The guide caps it at 1.3: DEC-19", "PENDING-OWNER", "S2", "DEC-19"),
 ("reduced-motion", "prefers-reduced-motion rules", r"prefers-reduced-motion", "",
  "Nothing reads Android's 'remove animations' setting", r"isReduceMotionEnabled|reduceMotion|ReduceMotion",
  "Motions stop or shorten as on web", "MISSING", "S3", ""),
]


def count(repo, commit, pattern, paths):
    """Lines that match, and a 'file:lines' list, in the tree of one commit."""
    r = subprocess.run(["git", "-C", repo, "grep", "-I", "-c", "-E", pattern, commit, "--", *paths, ":!*.test.*"], capture_output=True, text=True)
    hits = []
    for line in r.stdout.splitlines():
        ref, n = line.rsplit(":", 1)
        hits.append((ref.split(":", 1)[1], int(n)))
    return hits


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    web, commit = sys.argv[1], web_commit()
    head = git(REPO, "rev-parse", "--short", "HEAD").strip()
    shell_files = set(git(web, "ls-tree", "-r", "--name-only", commit, "--", "ops/android").split())
    out, led = [], Ledger()
    for cid, web_how, web_pat, shell, nat_how, nat_pat, target, state, sev, dec in ROWS:
        wh = count(web, commit, web_pat, ["app/src"]) if web_pat else []
        nh = count(REPO, "HEAD", nat_pat, ["apps", "packages"]) if nat_pat else []
        per = {a: sum(n for f, n in nh if f.startswith(f"apps/{a}/")) for a in APPS}
        per["packages"] = sum(n for f, n in nh if f.startswith("packages/"))
        for name in [w.strip("()., ") for w in shell.split() if w.endswith((".java", ".java)", ".java);", ".java,", ".xml)", ".java),"))]:
            name = name.rstrip(");,")
            if not any(p.endswith("/" + name) for p in shell_files):
                sys.exit(f"CAP-{cid}: the shell file {name} is not in the web repo at {commit[:7]}")
        row = dict(
            id=f"CAP-{cid}", web_how=web_how, web_lines=sum(n for _, n in wh), web_files=len(wh),
            web_top="; ".join(f"{f}:{n}" for f, n in sorted(wh, key=lambda x: -x[1])[:3]),
            play_app=shell, native_how=nat_how, native_lines=sum(n for _, n in nh),
            native_by_app=", ".join(f"{a} {n}" for a, n in per.items() if n),
            native_top="; ".join(f"{f}:{n}" for f, n in sorted(nh, key=lambda x: -x[1])[:3]),
            target=target, state=state, severity=sev, decision=dec, finding="", note="")
        status = {"UNOBSERVED": "UNOBSERVED", "MISSING": "MISSING", "PENDING-OWNER": "PENDING-OWNER"}.get(state, "DIFFERS")
        fids = []
        if state != "UNOBSERVED":
            fid = led.finding(row["id"], "function", expected=target + (f". The Play app: {shell}" if shell else ""),
                              web_ref=(row["web_top"] or "app/src") + f" @ {commit[:7]}" + (f"; {SHELL}" if shell else ""),
                              observed=nat_how + f" ({row['native_lines']} matching lines: {row['native_by_app'] or 'none'})",
                              native_ref=row["native_top"] or "apps/, packages/ (no match)",
                              difference=f"{state}. Web: {web_how}. Native: {nat_how}.", severity=sev, cause="CAPABILITY",
                              tier="E3", evidence=f"04-functions.csv ({row['id']}); searched at web {commit[:7]} and native {head}", level="L5", decision=dec,
                              note="A count of matching lines shows where code is, not that it works. Behaviour on a phone is not checked.")
            fids, row["finding"] = [fid], fid
        led.trace_set(row["id"], status=status, findings=fids, native_ref=row["native_top"], decision=dec or None,
                      evidence=f"E3: 04-functions.csv ({row['id']})", note=f"state {state}")
        out.append(row)
    cols = ["id", "web_how", "web_lines", "web_files", "web_top", "play_app", "native_how", "native_lines", "native_by_app", "native_top",
            "target", "state", "severity", "decision", "finding", "note"]
    write_csv("04-functions.csv", cols, out, f"web commit {commit}; native read at {head}; line counts leave out test files")
    led.save()
    from collections import Counter
    print(f"{len(out)} functions: " + ", ".join(f"{k} {v}" for k, v in Counter(r['state'] for r in out).most_common()) + f"; findings added {led.new}")


if __name__ == "__main__":
    main()
