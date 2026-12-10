# GoServe's own earlier AI decisions and measurements (internal, Tier S)

Read on 10 Dec 2026 through git only, from the web repo branch `origin/documents` at commit `4b1b70c5` (10 Dec 2026). These are the owner's own plans, decisions and test runs from October and November 2026. A plan is not a fact about the world; a measured run is.

## 1. Decisions already taken by the owner

| # | Decision | Date | Source | Still true on 10 Dec? |
|---|---|---|---|---|
| 1 | Call Jev only through OpenRouter, never TypeSafe direct. One wrapper in the backend is the only code that calls it. Jev never touches payment. A low-confidence answer is ignored and the rule is used. | 11 Oct | `docs/ai/JEV_INTEGRATION_PLAN.md` | Yes (the n8n flow "GS SUB 13 Decide" is that wrapper; it is switched off) |
| 2 | Replace Jev with a fine-tuned Laya, step by step. Backup order: Laya, then Jev, then the rule. Status "Proposed". | 13 Oct | `docs/decisions/ADR-005-laya-replaces-jev.md` | Not done. Laya is not served anywhere |
| 3 | "Jev's answers are our output. We use high-confidence Jev answers as teacher labels" to train Laya. | 13 Oct | ADR-005 point 6, `LAYA_PLAN.md` section 5 item 6 | **Needs a legal check.** The TypeSafe terms read on 10 Dec ban using outputs to train a model that imitates the service (see `typesafe_decision_api.md`) |
| 4 | Keep plain code for exact jobs: zone check (D5) and delivery minutes (D2). | 13 Oct | ADR-005 point 5 | Yes |
| 5 | The rider choice runs in the database as a rule (`decide_rider_rules_v2`). "Jev and Laya are not ported (owner, 8 Nov)." | 8 Nov | `docs/decisions/ADR-025-dispatch-in-the-database.md` | Yes, live |
| 6 | Language scope for text models: Hindi in Devanagari, English, Hinglish in Roman script. Regional languages are out. | 22 Oct | `docs/research/experiments.md` E3 | Yes |
| 7 | No claim about Laya speed or accuracy goes to investors until it is measured on our server. | 13 Oct | ADR-005 | Yes; not measured yet (follow-ups F26, F39, F198 are open) |

## 2. The decision catalogue the owner already wrote (D1 to D10)

From `JEV_INTEGRATION_PLAN.md` section 4 and `LAYA_PLAN.md` section 3.

| Id | Decision | Best tool, by the owner's own plan | Fallback rule |
|---|---|---|---|
| D1 | Which rider | Rules pick the top 5, a decision model picks one (it is weak with many options and number-heavy states) | The free rider with the fewest trips today |
| D2 | Delivery minutes | Code: simple statistics on real trips | Distance times a speed table |
| D3 | Which order to cook next | Rules pick the top 5, a decision model picks one | Oldest first |
| D4 | Is this order at risk of being late | Decision model, yes or no; the label comes later by itself | Age over 60% of the promise |
| D5 | Is the address in our zone | Code (map maths). No model | Point in polygon |
| D6 | Abuse or refund flag | Decision model, small option list, labels from ops | Threshold rules |
| D7 | Offer choice | Later | No offer |
| D8 | Reorder nudge | Later | Skip |
| D9 | Support message sorting | Decision model (text is its strength) | Send to a human |
| D10 | Founder copilot routing | Later | Show the orders report |
| also | Order-note flags ("no onion", allergy), cancel reason, review mood | Decision model on short text | none |

The owner's rule in that plan: "code first, then a small model, then a paid model. We keep the rule whenever Laya does not win."

## 3. The owner's own cost estimate (a plan, not a bill)

- "5,000 orders/day, 4 Jev decisions per order, about 20,000 calls/day, about 400 input tokens each": 8 million tokens a day at $0.042 per million is about $0.34 a day, about $10 a month. Output is free. (`JEV_INTEGRATION_PLAN.md` section 7.)
- "At 1 lakh users, Jev would cost about $10 to $20 a month." "So the money saved is small. The bigger win is control, speed of change, and calibrated answers on our own cases." (`LAYA_PLAN.md` section 1.)
- GoServe pays $0 for Jev today: the engine is Rules and the daily cap is 0.

## 4. What was measured (Tier S)

| What | Number | Where | Date |
|---|---|---|---|
| One Jev call in the dev database | about $0.00002; twenty live runs about $0.0004 | `jev-cost-control-2026-10.md` | 22 Oct |
| Jev speed from our flows | 6 of 21 live decide steps took over 900 ms. "Flakiness is the risk", not money | same | 22 Oct |
| The n8n decide step (SUB 13) | p50 817 ms | ADR-025 | 8 Nov |
| The same rider rule inside the database | Ready to rider saved: p50 13.4 ms, p95 15.8 ms | ADR-025 | 8 Nov |
| Official Laya notebook, 1 epoch, free Kaggle 2xT4, official data | accuracy 0.654, calibration error (ECE) 0.110, 141 ms a case on a T4 | experiments E1 | 22 Oct |
| Laya base, zero-shot, on our 7 text questions (390 synthetic rows) | macro accuracy 0.533, ECE 0.24 | experiments E2 | 22 Oct |
| Laya tuned on 3,600 synthetic rows (4 epochs, about 12 minutes on one free T4) | macro accuracy 0.839, ECE 0.141. Failed our own rule (over-confident; below the majority guess on one question) | experiments E2 | 22 Oct |
| Laya tuned, bigger seed set, English base | macro accuracy 0.796. Topic accuracy 0.12 on Devanagari text against 0.79 on Latin script: the English base cannot read Devanagari | experiments E3 attempt 1 | 22 Oct |
| Laya tuned, best run | macro accuracy 0.902, macro ECE 0.053 (target 0.05, not met); "needs a human" recall 0.513 against a 0.90 target | `laya-first-readiness-2026-10.md`, follow-up F198 | 25 Oct |

All Laya numbers are on synthetic text written by agents, never on real customers (assumption A54 in the repo). The 7 questions were: topic, mood, needs a human, allergy, special request, refund, at risk.

## 5. What is not there

- No Laya trained for D1 to D5. "Laya has never seen a D1 to D5 decision. Training Laya on the rules' own picks would only copy the rules." (`laya-first-readiness-2026-10.md`)
- No golden dataset for D1 to D5.
- Laya is not served on the server. The tuned model sits in a Kaggle kernel output; the push to a private repo waits (F104).
- Laya's speed on our ARM CPU was never measured. The author says 193 to 464 ms on a CPU, 33 to 40 ms on a T4 GPU (Tier A, the author's own claim, confidence 0.6).
- The trap the owner already named: "we only see the result of the choice we made". If the rule always picks rider A, nobody learns what rider B would have done. The plan's fix: log every option and its chance of being picked, and in low-risk decisions sometimes pick at random among the safe top options.

## 6. The machine

- "Oracle server (`linkright-server`): 4 vCPU, 22 GB RAM, 66 GB free disk. Already running Postgres, MongoDB, n8n (pm2), nginx, a Cloudflare tunnel, and local models (Ollama)." (`docs/architecture/SOLUTION_ARCHITECTURE.md` line 23.)
- "The Oracle server is ARM (Ampere), 4 vCPU, 24 GB RAM, 200 GB disk, no GPU, and sometimes goes down. Owner (13 Oct). ARM not yet confirmed." (`docs/assumptions.md` A20, status Open.) The two documents differ on RAM (22 or 24 GB) and disk.
- Ollama on that box is said to hold gemma3, qwen2.5 and phi4-mini (`JEV_INTEGRATION_PLAN.md` section 8). Not checked on the box on 10 Dec.
- The owner's measured rule for this box (his global notes, 29 Oct 2026): nothing above 4B parameters finishes; 4B is very slow; 1B or less works best; real speed is about one third of published GPU numbers.
- The same box also runs the database tools and n8n, so a model shares its 4 cores with them.

## 7. Laya's gate, as the owner wrote it (per decision, all must be true)

Beats the rule and Jev on the real test set; confidence at least as honest as Jev's; 95% of answers under 500 ms on our ARM server; 2 weeks in shadow on live traffic; then 10% of traffic, then all; a kill switch in `params`. Training on free GPUs (Kaggle 2xT4 or Colab), never on the laptop.
