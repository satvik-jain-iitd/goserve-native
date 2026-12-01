# React Native UI libraries (research, 1 Dec 2026)

Question: which libraries can cut custom component work in goserve-native?

| Claim | Evidence | Tier | Confidence | What it changes |
|---|---|---|---|---|
| ShipQuick has no React Native component library | `origin/dev` 16d3ec2: `docs/COMPONENT_LIBRARY.md`, ADR-012. Native = Compose M3 + SwiftUI. Web = Astryx (React DOM). React Native is not an option there | A | 0.95 | goserve-native sits outside ShipQuick rule 38 |
| Astryx (web) cannot run in React Native | It needs `react-dom` (ADR-012 line 97) | A | 0.9 | Do not try to reuse it |
| goserve-native uses no UI kit and no motion, gesture, sheet or list library | `package.json` files: only svg, screens, safe-area, web | S | 0.95 | Big time savings sit in these base libraries |
| Main 2026 kits: gluestack-ui v3, react-native-reusables (shadcn style, NativeWind), Tamagui, React Native Paper | Roundups from LogRocket, gluestack (vendor), VP0 (vendor), dev.to | C | 0.6 | Lean, not a finding. Test one screen first |
| Styling is moving to Tailwind style (NativeWind) over full kits | Callstack summary of State of React Native 2025 | B | 0.6 | Favour source-in-repo kits |
| Swiggy Food app is fully native; Instamart and Dineout moved from hybrid to Swift/SwiftUI in 2024 for speed on big lists | Apple developer news interview with Swiggy | A (Apple, Swiggy) | 0.85 | Native wins at very big scale |
| Swiggy also uses React Native in parts of its Android app | Swiggy Bytes post on React Native build config time | A | 0.7 | Big apps mix both |
| Blinkit uses React Native, some screens moved back to native iOS | Blinkit tech blog series title; one engineer's resume | A/P | 0.6 | Mixed approach |
| Swish (10-minute food) uses React Native | Swish job post on Wellfound, few months old | A | 0.7 | Closest peer to GoServe uses RN |
| Zomato builds its own design system, Sushi (since 2019), not a ready kit; open-source Compose version exists | Zomato tech blog on Medium; GitHub Zomato/compose-sushi | A | 0.85 | Big apps own their look |
| Swiggy has its own Swiggy Design System (built with Obvious) and a motion system | Obvious blog, Figma case study, designer portfolio | B/C | 0.7 | Same pattern as Zomato |
| No public source says Blinkit or Swish use a ready RN UI kit | Searches on 1 Dec 2026 found none | - | 0.5 | Unknown, not "no" |
