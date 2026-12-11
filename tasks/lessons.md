
## 1 Dec 2026: "Keep" read as "keep old words" when the owner meant "yes, do your suggestion"
- **Situation, exactly:** goserve-native design rule review (docs/design-rules/decisions.md). Each message showed a rule, Claude's suggested rewording, and options "1 Keep / 2 Change / 3 Drop" with "Mera suggestion: Change". The owner answered "1" on M1 to M19. He meant "your observation is right, do it".
- **Root cause:** option labels named the rule's fate ("Keep") instead of the action on Claude's suggestion, and Claude's pick was not option 1. A non-technical owner reads option 1 as "agree".
- **Fix:** all 19 set to Change with Claude's words; from M20 option 1 is always "Yes, use the suggested words", and options are phrased as actions.
- **Applies when:** any one-at-a-time owner review with numbered options and a Claude recommendation.
- **Does not apply to:** questions where Claude makes no recommendation, or where the owner types the choice in words.

## 2026-12-12 · GoServe native AI plan: the owner delegates frame picks to QA
- **Situation, exactly**: goserve-native-qa session, AI plan screen stories (31 waited on "pick one of 2-3 frames"). After 1-S20 the owner said: "I want you to first move ahead with your pick instead of asking me again and again okay, I trust that you understand my preferences in design. finish the goal".
- **Root cause**: asking one frame at a time cost him a reply per story; he trusts the design rules already recorded (global CLAUDE.md design rules 1-34, fence 9).
- **Fix**: QA picks the frame per the recorded rules, writes the pick and its reason on the card and the canvas ("Picked by QA, owner delegated 12 Dec"), dev builds, QA posts the built picture on the review board for his later look.
- **Applies when**: AI plan screen stories in goserve-native whose only gate is a frame pick.
- **Does not apply to**: new npm dependencies or device builds (8-S16, 8-S17), model keys, money, SQL on any server, legal words (F6 notice text stays a draft for the lawyer), anything on production.
