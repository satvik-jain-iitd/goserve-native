# Decision models and small models for the GoServe AI plan

Date: 10 Dec 2026. Full report: `reports/Decision models for GoServe AI plan.md`. Notes: `research_notes/Decision models for GoServe AI plan/`.
Tiers: A maker's own page, B measured by a seller, C blog, P a real person's own test, S our own data. Rows are never deleted.

| Claim | What the evidence says | Tier | Confidence | Date | What it changes for us |
|---|---|---|---|---|---|
| One Jev answer costs about Rs 0.002 | Our own call: 477 tokens in, $0.00002. Rs 1.86 for 1,000 calls. | S | 0.8 | 2026-12-10 | Price does not decide anything. |
| Jev is slow from our server at times | 6 of 21 live calls took over 0.9 s. | S | 0.8 | 2026-10-22 | Never on the live order path. |
| Jev's contract bans training a copy from its answers | Maker's contract text. | A | 0.9 | 2026-12-10 | ADR-005 point 6 (Jev answers as teacher labels) needs a written answer from the maker first. |
| Decision models are weak at numbers, dates and steered text | Maker's own list; one outside test flipped 46% of answers. | A | 0.65 | 2026-12-10 | The rider choice is a number job: try a table score first. |
| Laya is 421M (English) and 322M (many-language), not "395M" | Model cards. | A | 0.9 | 2026-12-10 | The owner's note is stale. Use the many-language one. |
| Laya takes about 0.2 s a question on a 4-core x86 server | Author's number. "33 ms" is a graphics chip. | A | 0.6 | 2026-12-10 | Speed on our ARM box is unknown. Test first. |
| No decision model has a Hinglish test | Only one hobby test of Laya: 31% to 71% after tuning. | P | 0.4 | 2026-12-10 | Build our own Hinglish golden set. |
| Kev does not fit our server | English only, made for graphics chips, Kev-4B is 4.66B. | A | 0.8 | 2026-12-10 | Out. |
| Forecasts need no chat model | Tree models are the standard for retail forecasts. | A | 0.8 | 2026-12-10 | 18 of 24 plan pages need no AI model. |
| Groq's free plan no longer has Llama 3.1 8B or Llama 4 Scout | Groq's own pages. | A | 0.8 | 2026-12-10 | The owner's model ladder note is stale. |
| OpenRouter fee: 5.5%, at least $0.80 | OpenRouter's page. | A | 0.9 | 2026-12-10 | Top up $15 or more at a time. |
| Speech to text for Hinglish: Sarvam Rs 0.49 a minute | Maker's price page. | A | 0.8 | 2026-12-10 | Voice helper starts hosted, not local. |
