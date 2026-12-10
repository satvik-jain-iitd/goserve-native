# Experiments

One row per test. A failed test stays. Rows are never deleted.

| Id | Hypothesis | Design | Blast radius | Decision rule | Start | Result | Decision |
|---|---|---|---|---|---|---|---|
| EXP-01 | Laya (many-language) answers one question in under 0.5 s on our own server | Run 100 short questions on the Oracle box, 1 to 2 threads; record p50 and p95 | The box, at a quiet hour; no live order path | p95 under 500 ms = keep Laya for step 2 | not started | | Needs the owner's yes for the server |
| EXP-02 | A decision model reads Hinglish as well as English | A golden set of 100 real-style Hinglish notes with fixed labels; run Laya tuned, Jev and a tuned MuRIL | Test text only; no customer data | 85% right or more = usable; under 70% = not for Hinglish | not started | | |
| EXP-03 | A score from our tables picks riders better than the rule | First save what happened after each choice; then replay 200 choices in shadow | Shadow only; the rule keeps deciding | Fewer late orders than the rule on the same 200 | blocked: results are not saved | | |
| EXP-04 | A hosted decision call from India answers in under 0.5 s | 100 calls from the box at lunch and dinner hours | Under Rs 1; ids only, no personal data | p95 under 500 ms | not started | | |
| EXP-05 | A tree model beats "same slot last week" for thalis per slot | Backtest on 4 weeks of orders | Offline | Lower error on 3 of 4 weeks | blocked: needs 4 weeks of orders | | |
| A3 true door | The learned door is nearer to the next real stop than the pin | scoreDoors on the pilot's door rows, rule true_door@1: hold out each place's newest stop, learn the door from the rest, count which is nearer | Offline, on door rows; counts and metres only, no place leaves the function | Build the in-app ask only when 10 or more places are scored (places >= 10) and the learned door is nearer in 8 of every 10 (doorBetter / places >= 0.8); else keep counting and do not build | pilot start | pending | |
| 11 comment reader | The keyword rule names the right food tag of a menu comment | menuCommentRead (rule comment_words@1 with menu_check@1) on set menu_comment_golden@1 (40 made-up cases, 17 Hinglish), scored by menuCommentScore | Offline, made-up text only | A model may sit in the seat only if it beats this tag score by commentModelMargin (0.10) | 2026-12-11 | tagScore 0.83, dishScore 0.98; 7 misses (mc07 and mc27: "nahi tha" reads as missing_item first; mc36 to mc40: the rule has no words for "other") | Baseline kept; the rule stays the fallback |
