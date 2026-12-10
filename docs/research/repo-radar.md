# Repo radar

| Date | Need | Run | Result | Decision |
|---|---|---|---|---|
| 2026-12-01 | A real map with a pin that moves, on OpenStreetMap, that opens in Expo Go | `scout.py --need "react native expo map with draggable pin using openstreetmap leaflet, works in Expo Go"` | "no repos found" | Reuse what web already has: Leaflet 1.9.4 (web `origin/main` ac13c7ab). The page runs in `react-native-webview` on a phone and in a frame on the web build. No own map code. |
| 2026-12-10 | Open decision models (System 1) to run on our own server for the AI plan | Deep research on the two repos the owner named (kev, laya) plus alternatives; no scout run | Laya (many-language) fits a CPU; Kev does not; a plain tuned classifier is the fallback | Nothing built. See `decision-models-2026-12-10.md` and EXP-01, EXP-02 in `experiments.md` |
