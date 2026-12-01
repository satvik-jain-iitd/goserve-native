
## 1 Dec 2026: "Keep" read as "keep old words" when the owner meant "yes, do your suggestion"
- **Situation, exactly:** goserve-native design rule review (docs/design-rules/decisions.md). Each message showed a rule, Claude's suggested rewording, and options "1 Keep / 2 Change / 3 Drop" with "Mera suggestion: Change". The owner answered "1" on M1 to M19. He meant "your observation is right, do it".
- **Root cause:** option labels named the rule's fate ("Keep") instead of the action on Claude's suggestion, and Claude's pick was not option 1. A non-technical owner reads option 1 as "agree".
- **Fix:** all 19 set to Change with Claude's words; from M20 option 1 is always "Yes, use the suggested words", and options are phrased as actions.
- **Applies when:** any one-at-a-time owner review with numbered options and a Claude recommendation.
- **Does not apply to:** questions where Claude makes no recommendation, or where the owner types the choice in words.
