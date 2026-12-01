# GoServe Native — Agent Collaboration Protocol

Refer to [CLAUDE.md](file:///Users/satvikjain/Documents/goserve-native/CLAUDE.md) and [GEMINI.md](file:///Users/satvikjain/Documents/goserve-native/GEMINI.md) for full project commands and rules.

## Hard Operating Rules
1. **Canonical Git Reference Verification:** Always verify `origin/main` commit before citing reference repos. Use `git show origin/main:<path>`.
   **Always, with no exception (owner, 1 Dec 2026):** never open files inside `platform_backend` (a shortcut to the owner's local GoServe folder). Run `git -C platform_backend fetch origin`, then `git -C platform_backend show origin/main:<path>`.
2. **Stop & Audit on Pushback:** When owner flags "wrong flow", never double down. Audit git branches and remotes first.
3. **QA Verification Gate:** SIT, E2E, and PIV must pass before reporting completion to owner.
4. **Strict Microscopic Story Sizing (XS / S Only):** Every story given to `goservenative-dev` must be atomic (1 file/component + 1 unit test, XS/S size). Never overload the low-effort fast developer model.
5. **Dynamic Web Parity & Radical Honesty:** The web app evolves concurrently in dev/prod. QA will run incremental Playwright re-audits on new pushes and re-order stories transparently without hiding gaps or drift.
