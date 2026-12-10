1. Staff states left open after M7: the health page, kitchen with alerts allowed, one state per admin settings block, the rider's door-code sheet, the ops screen with more than one order. Added when each screen is observed.
2. The rest of the map: 97 web parts and library files with no native file of the same name, 95 server calls, 21 stored values, 29 assets, 21 motions. Each gets a native address or a finding.
3. Foundations left: F3 shared parts (button, sheet, field, from web's `ui/`), F4 the app frame (Day and Night switch, bars, insets, Back), F5 parity mode, F6 the Android rig.
4. The Android rig is approved (DEC-09) and pushed; nothing is MATCHED until its first pictures are compared.
5. Read the first report of the Android rig: `git fetch origin parity/android-shots`, then `customer/latest/run.json`, `device.txt`, the pictures. Fix what the first run shows.
6. Decided 9 Dec 2026: iPhone is in scope now (DEC-08; **paused 10 Dec 2026 by DEC-27: Android first, iPhone after its launch and users**) and the five Kotlin abilities are built with their screens (DEC-20). Order: `docs/architecture/react-native-build-guide.md`, section 4. The app id is decided (DEC-05) and applied. Needed from the owner: run the secrets prompt (`prompts/github-secrets-setup-prompt.md`), and add the three missing Android apps and the four iPhone apps to the Firebase project.

## Now (10 Dec 2026, after the third screen and the first Android picture)

1. The rig works (VER-0001). Read each new report: `git fetch origin parity/android-shots`, then `customer/latest/run.json` (`app_on_screen`, `screen`), `app-state.txt` (`bars:`), the pictures. Compare with web's `...@3x.png` of the same state.
2. Welcome on Android (WRK-0013): rebuild the thali from web's own drawing and motion (FND-0131); check that the logo is there on the first frame (FND-0132).
3. Let the rig reach screens behind sign-in: parity mode (foundation F5) that opens a named state with fixed data and motion still; then Night pictures (needs the saved-values store, foundation F4).
4. Next screens, same method (measure phone-true, test first, pixel hint, rig): `no-kitchen`, then `StaffLanding` onto `InkLanding` (it still fetches the logo, FND-0123), then `welcome-phone` (the two ways and the 214 start line).
5. Web's Android app on Android 15 and newer (FND-0130): does its page go under the status bar? Run web's own app on an API 35 or 36 emulator, or ask the owner to look at a phone.
6. Web half of DEC-25: the owner gave the prompt to Claude Code on 10 Dec. When its report comes (pull request and commit), pin web again, regenerate tokens, capture again, and switch `badgeMarkColor` to web's own value if it is the same.
7. The private web copy for captures is at `/home/claude/web-rig` in this workspace (`PARITY_RIG`); a capture of a few states takes about a minute. If the workspace is new, the first run builds it again.
