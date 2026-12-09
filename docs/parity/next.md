1. Staff states left open after M7: the health page, kitchen with alerts allowed, one state per admin settings block, the rider's door-code sheet, the ops screen with more than one order. Added when each screen is observed.
2. The rest of the map: 97 web parts and library files with no native file of the same name, 95 server calls, 21 stored values, 29 assets, 21 motions. Each gets a native address or a finding.
3. Foundations left: F3 shared parts (button, sheet, field, from web's `ui/`), F4 the app frame (Day and Night switch, bars, insets, Back), F5 parity mode, F6 the Android rig.
4. The Android rig is approved (DEC-09) and pushed; nothing is MATCHED until its first pictures are compared.
5. Read the first report of the Android rig: `git fetch origin parity/android-shots`, then `customer/latest/run.json`, `device.txt`, the pictures. Fix what the first run shows.
6. Decided 9 Dec 2026: iPhone is in scope now (DEC-08) and the five Kotlin abilities are built with their screens (DEC-20). Order: `docs/architecture/react-native-build-guide.md`, section 4. The app id is decided (DEC-05) and applied. Needed from the owner: run the secrets prompt (`prompts/github-secrets-setup-prompt.md`), and add the three missing Android apps and the four iPhone apps to the Firebase project.

## Now (10 Dec 2026, after the second screen)

1. Read the rig's report for `57df2cd`: is the app on screen (`customer/latest/run.json`: `app_on_screen`), is the picture 1236 x 2745, did Maestro's picture arrive. If the app shows, compare the Welcome picture with web's and close or correct FND-0124, FND-0125, FND-0129. If the emulator does not boot with `-skin`, go back to no skin and try a device profile.
2. Web capture at 3 pixels per CSS pixel (FND-0121): the private web copy is at `/home/claude/web-rig` in this workspace (`PARITY_RIG`), so a capture takes about a minute per few states. Without it, text widths cannot be judged.
3. Next screens, same method: `first-open-ask` and the rest of AreaScreen (it has the pin on `InkBadge`, DEC-25, and the rider lane), `no-kitchen`, then move `StaffLanding` onto `InkLanding`. Both still fetch the logo from a GitHub address (FND-0123).
4. The rig should take a Night picture too (the theme pin needs the saved-values store, foundation F4).
5. Web half of DEC-25: when the owner brings Claude Code's report (pull request and commit), pin web again, regenerate tokens, and switch `badgeMarkColor` to web's own value if it is the same.
