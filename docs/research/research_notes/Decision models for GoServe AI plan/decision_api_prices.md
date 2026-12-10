# Decision API and budget LLM prices, checked on 10 Dec 2026

Every page was read on 10 Dec 2026. Tags: tier A (vendor's own page), B (reseller or tester with real data), C (directory or news), then confidence 0 to 1. Prices are US dollars per 1M tokens. OR is OpenRouter. AA is Artificial Analysis.

## 1. Are the rows in the two pasted lists right?

### Takeaway
Most prices are right. Four things are wrong or stale: the OpenRouter own-key rule, OpenAI's question limit, Parallel's free tier on OpenRouter, and "Clef" as a vendor name. One part is not proven: OpenAI's page never says shared input is billed once.

### Cited Findings

|Row|Verdict|What the page shows|Tag|Source|
|---|---|---|---|---|
|Celeris Decision $0.004|CONFIRMED|Model "Celeris-1.1 Decision". Output free|A 0.9|[Celeris](https://celeris.ai/pricing), [AA](https://artificialanalysis.ai/decision-models/celeris-1-1-decision)|
|Decision Models s1-fast $0.032|CONFIRMED, with a catch|Only the "Peer-to-Peer" tier. EU tier $0.034. One question per request|A 0.85|[DM](https://decisionmodels.io/pricing)|
|Clef "Clef-flash" $0.038|Price CONFIRMED, vendor WRONG|The vendor is Cloudflare (Workers AI)|A 0.9|[Cloudflare](https://developers.cloudflare.com/workers-ai/platform/pricing/)|
|Bespoke Nimble $0.040|CONFIRMED|$0.04 for nimble-v4.1-max, v4-max and latest|A 0.9|[Bespoke](https://docs.bespokelabs.ai/nimble/pricing)|
|Jev 1.13 / 1.14 $0.042|CONFIRMED|Earlier notes. OR and AA agree today|A 0.95|[OR list](https://openrouter.ai/api/v1/models?output_modalities=decisions), [AA](https://artificialanalysis.ai/decision-models/jev-1-14)|
|Microsoft-Decision-1 $0.042|CONFIRMED|Microsoft post, 9 Oct 2026. SuperPenguin (C) matches|A 0.9|[Microsoft](https://commandline.microsoft.com/microsoft-decision-1-model-foundry/), [SuperPenguin](https://superpenguin.ai/models/azure/microsoft-decision-1?operation=decision)|
|GPT-6 Luna Decisions $0.10, $0.12 in the EU|$0.10 CONFIRMED. $0.12 only on OR|Model id `gpt-6-luna` on `POST /v1/decisions`. $0.12 is the Azure Europe route on OR. OpenAI's own regional uplift is 10%|A 0.9, B 0.8|[OpenAI](https://developers.openai.com/api/docs/guides/decisions), [OR](https://openrouter.ai/openai/gpt-6-luna-decisions), [prices](https://developers.openai.com/api/docs/pricing)|
|Jev and Luna take many questions and bill shared state once|Jev CONFIRMED. OpenAI half|OpenAI: "between 1 and 400 questions". Billed once: NOT FOUND on its page|A 0.8|[OpenAI](https://developers.openai.com/api/docs/guides/decisions)|
|Claude Haiku 5.5 $0.10 / $0.50|CONFIRMED|For prompts up to 100,000 tokens. Above that $0.50 / $2.50|A 0.95|[Anthropic](https://platform.claude.com/docs/en/about-claude/pricing)|
|Gemini 2.5 Flash-Lite $0.10 / $0.40|CONFIRMED|Audio input $0.30. "No shutdown date announced"|A 0.95|[Google](https://aistudio.google.com/docs/pricing), [dates](https://aistudio.google.com/docs/deprecations)|
|DeepSeek V4.1 Flash off-peak $0.15 ($0.003 cached) / $0.60|CONFIRMED|API name `deepseek-flash`. Peak hours cost double|A 0.9|[DeepSeek](https://api-docs.deepseek.com/quick_start/pricing)|
|OpenRouter: no markup, 5.5% fee on credits|CONFIRMED|"5.5% ($0.80 minimum)" on cards. 5% on crypto. 8% on the Business plan|A 0.9|[FAQ](https://openrouter.ai/docs/faq), [plans](https://openrouter.ai/pricing)|
|OpenRouter own key: first 1M requests free, then 5%|WRONG|"$25,000 per month" of list-price use is free, then 5%. Counted by cost, "not request count"|A 0.9|[BYOK](https://openrouter.ai/docs/guides/overview/auth/byok)|
|Opper 3%, or 5.5% with Control Plane|CONFIRMED|Charged when credits are bought, before VAT|A 0.9|[Opper](https://opper.ai/pricing)|
|Eden AI: one key for many providers|CONFIRMED|"behind one API key". 5.5% fee at checkout. Its Decision API "is in alpha"|A 0.85|[Eden](https://www.edenai.co/feature), [fee](https://www.edenai.co/pricing)|
|Gemini Decision 1: 11 Nov 2026, free in AI Studio, $0.10, output free, shared state once, no Batch, 262K, 1,000 questions, multimodal|All CONFIRMED|262,144 tokens. Text, image, video, audio, PDF|A 0.95|[model](https://aistudio.google.com/docs/models/gemini-decision-1), [API](https://aistudio.google.com/docs/decisions-api)|
|Gemini Decision 1: about 150 to 250 ms|CONFIRMED as Google's own claim|For "contexts up to 16K tokens". AA measured 211 ms|A 0.7, B 0.85|[blog](https://blog.google/innovation-and-ai/technology/developers-tools/gemini-decisions-api/), [AA](https://artificialanalysis.ai/decision-models/gemini-decision-1)|
|Microsoft-Decision-1.1: $0.042, $0.0462 in the EU, 33K|CONFIRMED|32,768 tokens. EU routing needs the Business plan|B 0.85|[OR](https://openrouter.ai/microsoft/microsoft-decision-1.1)|
|Gemini Decision 1 on OpenRouter|CONFIRMED|$0.10. No free variant. Not on EU routing|B 0.9|[OR](https://openrouter.ai/google/gemini-decision-1)|
|GPT-6 Luna Decisions: 1.1M context, 200 questions|Context close. 200 is WRONG|1,050,000 tokens. "up to 400 questions per request, up from 200 during the public beta"|B 0.85, A 0.9|[OR list](https://openrouter.ai/api/v1/models?output_modalities=decisions), [OpenAI](https://developers.openai.com/api/docs/guides/decisions)|
|Parallel Decisions Fast: $1 per 1,000 requests, 32K, web-grounded, 100 questions|CONFIRMED|$0.001 a request. 32,000 tokens|A 0.85|[Parallel](https://parallel.ai/products/decisions), [OR](https://openrouter.ai/parallel/decisions-fast)|
|Parallel free tier on OpenRouter|WRONG today|It was "free for 7 days". The `:free` id has no endpoint now|B 0.8|[post](https://parallel.ai/blog/decisions-openrouter), [OR API](https://openrouter.ai/api/v1/models/parallel/decisions-fast:free/endpoints)|
|Anthropic has no decision API|CONFIRMED (none found)|Not in OR's 48 ids, AA's 28 models, Anthropic's price page, or its release notes from 26 Jun to 9 Dec 2026|A 0.8|[notes](https://platform.claude.com/docs/en/release-notes/overview)|

What each source sells:
- OpenRouter (B) sells credits and earns the fee. Trust its live prices only.
- Artificial Analysis (B) runs its own tests. Its funding is not stated.
- Vendor pages (A): trust their price and limits, not their speed or accuracy claims.
- Infrabase and SuperPenguin (C): a directory with "affiliate links", and a cost tool. [Infrabase](https://infrabase.ai/decision-models)

### Inferences
- List 1 matches the Infrabase directory row for row. The chat answer likely copied it.

### Gaps
- OpenAI billing of shared input: NOT FOUND.
- Microsoft's own price page for Decision-1.1: not read.

## 2. Which hosted decision APIs really exist, and what did the lists miss?

### Takeaway
The market is real and crowded: 48 model ids from 18 vendors on OpenRouter, and 28 models measured by AA. The lists missed Perplexity Decider (cheap, with a free variant) and SubQ Snap (top AA score).

### Cited Findings

|Model|$ per 1M in|Context|Questions per request|AA time per task|AA score (rank of 28)|Images|
|---|---|---|---|---|---|---|
|Celeris-1.1 Decision|0.004|128k|NOT SHOWN|61 ms|62 (22)|yes|
|Perplexity Decider Flash v1.3|0.01|262k|NOT SHOWN|178 ms|64 (19)|yes|
|Perplexity Decider v1.3|0.02|262k|NOT SHOWN|289 ms|70 (10)|yes|
|Liquid d1.2|0.02|66k|not read|150 ms|69 (12)|yes|
|Inception Mercury Decide|0.02 promo, list 0.04|66k|NOT SHOWN|245 ms|62 (21)|yes|
|Cloudflare Clef-flash|0.038|24,576|[1 to 64](https://developers.cloudflare.com/workers-ai/models/clef-flash/)|not on AA|not on AA|yes, max 4|
|Subquadratic SubQ Snap 1.3|0.04|393k|not read|138 ms|77 (1)|yes|
|TypeSafe Jev 1.14|0.042|64k|no fixed limit|92 ms|66 (17)|yes|
|Microsoft-Decision-1.1|0.042|33k|NOT SHOWN|123 ms|68 (14)|OR yes, AA text only|
|OpenAI GPT-6 Luna Decisions|0.10|1.05M|400|206 ms|60 (26)|yes|
|Google Gemini Decision 1|0.10|262k|1,000|211 ms|66 (18)|yes, plus audio, video, PDF|
|Parallel Decisions Fast|$1 per 1,000 requests|32k|100|vendor: "<1s"|not on AA|text only on OR|

- `[B 0.9]` AA numbers come from each model page, such as [SubQ Snap 1.3](https://artificialanalysis.ai/decision-models/subq-snap-1-3) and [Decider Flash v1.3](https://artificialanalysis.ai/decision-models/pplx-decider-flash-v1-3). AA medians: score 67, 191 ms, $137 per 1M tasks.
- `[A 0.9]` Perplexity lists `pplx-decider-flash-v1.3` at $0.01 and `pplx-decider-v1.3` at $0.02. [Perplexity](https://docs.perplexity.ai/docs/getting-started/pricing)
- `[A 0.85]` Mercury Decide: "$0.02 per million input tokens (50% off the regular $0.04 price)". No end date. No live endpoint on OR today. [Inception](https://docs.inceptionlabs.ai/capabilities/decisions)
- `[B 0.85]` Also $0.01 on OR: Baseten Joey 1, Respan Span-02. Vendor pages not read. [OR list](https://openrouter.ai/api/v1/models?output_modalities=decisions)
- `[A 0.8]` Regions: OpenAI processes "in the United States and Europe". Decision Models has an EU tier. TypeSafe is US only (earlier notes). [OpenAI](https://developers.openai.com/api/docs/guides/decisions)

### Inferences
- Cheapest is near the bottom on quality: Celeris is rank 22 of 28 on AA.

### Gaps
- An India or Asia region: NOT FOUND for any vendor. Speed tests ran from the US ([Celeris](https://celeris.ai/decisions)).

## 3. Free tiers and rate limits today

### Takeaway
Three free paths exist for decisions: Google's free tier, Perplexity's free variants on OpenRouter, and Cloudflare's daily quota. Groq's free plan no longer has the Llama models.

### Cited Findings
- `[A 0.9]` Gemini Decision 1, free tier: 200 requests a minute, 50,000 tokens a minute, 10,000 requests a day. Tier 1: 4,500, 3,000,000 and 150,000. Tier 1 needs $5 of prepay or a postpay billing account. [Google](https://aistudio.google.com/docs/rate-limits)
- `[A 0.9]` Gemini 2.5 Flash-Lite free-tier limits: NOT SHOWN on the public page. They "can be viewed in Google AI Studio". [Google](https://aistudio.google.com/docs/rate-limits)
- `[A 0.9]` Groq free plan: `openai/gpt-oss-20b`, `gpt-oss-120b` and `qwen/qwen3.8-27b` get 30 requests a minute, 1K requests a day, 8K tokens a minute, 200K tokens a day. [Groq](https://console.groq.com/docs/rate-limits)
- `[A 0.9]` Groq shut down `llama-3.1-8b-instant` on "08/16/26" and Llama 4 Scout on "07/17/26". [Groq](https://console.groq.com/docs/deprecations)
- `[A 0.9]` OpenRouter `:free` models: 20 requests a minute. 50 a day with under 10 credits bought. 1,000 a day with 10 or more. [OR limits](https://openrouter.ai/docs/api-reference/limits)
- `[B 0.9]` OR lists 11 free LLMs out of 474 ([models](https://openrouter.ai/api/v1/models)). Free decision ids: Perplexity Decider V1.3 and Decider Flash V1.3, Respan Span-01 Lite, Ant Digital LingDT. [OR list](https://openrouter.ai/api/v1/models?output_modalities=decisions)
- `[A 0.9]` Cloudflare: "10,000 Neurons per day at no charge". Clef-flash uses 3,455 Neurons per 1M input tokens. [Cloudflare](https://developers.cloudflare.com/workers-ai/platform/pricing/)
- `[A 0.85]` Others: Parallel "5,000 free requests in the playground". Bespoke $1 credit. Anthropic: "no free tier". Celeris, OpenAI, TypeSafe: none shown.

### Inferences
- Cloudflare's quota is about 2.89M tokens, or about 6,000 of our calls a day (calculated).

### Gaps
- How long Perplexity's free variants will stay: NOT FOUND.

## 4. Data policy of each

### Takeaway
Free tiers pay with data: Google's free tier trains on input and lets people read it. Paid tiers mostly do not train. No vendor names India as a place of processing.

### Cited Findings

|Vendor|Trains on input?|Kept|Zero retention|Where|
|---|---|---|---|---|
|OpenRouter|"zero logging of your prompts" unless you opt in|metadata|on every plan|account data may be in the US|
|Google free tier|Yes. "human reviewers may read"|NOT SHOWN|no|any country|
|Google paid|No|"a limited period"|NOT SHOWN|any country with Google facilities|
|OpenAI Decisions|No|abuse logs 30 days|yes, on approval|US or Europe, +10%|
|Anthropic|not "without your express permission"|deleted "within 30 days"|by agreement|global; US only at 1.1x|
|DeepSeek|policy: "to train and improve"; opt out by email|"as long as you have an account"|NOT SHOWN|China|
|Groq|NOT SHOWN|none by default; some logs 30 days|any customer can turn on|US|
|Cloudflare|No|not kept after the request|yes|NOT SHOWN|
|Celeris|used "to provide and improve the service"|"90 days by default", can turn off|NOT SHOWN|NOT SHOWN|
|Perplexity|"shall not use ... Customer Content to train"|NOT SHOWN|NOT SHOWN|NOT SHOWN|
|Decision Models|No|not logged|n/a|EU tier in EU; P2P hosts "may store content"|

Sources, all tier A, confidence 0.8: [OR](https://openrouter.ai/docs/faq), [Google](https://aistudio.google.com/docs/terms), [OpenAI](https://developers.openai.com/api/docs/guides/your-data), [Anthropic](https://privacy.claude.com/en/articles/7996866-how-long-do-you-store-my-organization-s-data), [Anthropic ZDR](https://platform.claude.com/docs/en/manage-claude/api-and-data-retention), [DeepSeek](https://cdn.deepseek.com/policies/en-US/deepseek-privacy-policy.html), [Groq](https://console.groq.com/docs/your-data), [Cloudflare](https://developers.cloudflare.com/workers-ai/privacy), [Celeris](https://celeris.ai/privacy), [Perplexity](https://www.perplexity.ai/hub/legal/perplexity-api-terms-of-service), [DM](https://decisionmodels.io/pricing). TypeSafe is in the earlier notes.

### Inferences
- Do not send customer names, phones or addresses to a free tier or to the s1-fast P2P tier.

### Gaps
- Microsoft, Liquid, Bespoke, Parallel policies and DeepSeek's API terms: not read.

## 5. Worked cost sheet: 1,000 calls of 477 input and 50 output tokens

### Takeaway
A decision costs almost nothing on any of them. The cheapest decision API is about 35 times cheaper than the cheapest budget LLM. The gateway's $0.80 fee floor matters more than the token price.

### Cited Findings
- `[A 0.95]` Rate used: Rs 92.7148 per US dollar, "As at 1.00pm of December 10, 2026", "Source : FBIL", on the [RBI home page](https://www.rbi.org.in/). FBIL's own open feed stopped at 3 Dec 2026 (92.8649). [FBIL](https://www.fbil.org.in/wasdm/refrates/fetchfiltered?fromDate=2026-12-01&toDate=2026-12-10&authenticated=false)

|Model|Direct, USD|Direct, Rs|Via OR +5.5%, Rs|
|---|---|---|---|
|Celeris-1.1 Decision|0.0019|0.18|not on OR|
|Perplexity Decider Flash|0.0048|0.44|0.47|
|Perplexity Decider, Liquid d1.2|0.0095|0.88|0.93|
|Decision Models s1-fast|0.0153|1.42|not on OR|
|Cloudflare Clef-flash|0.0181|1.68|1.77|
|Jev, Microsoft-Decision-1.1|0.0200|1.86|1.96|
|GPT-6 Luna Decisions, Gemini Decision 1|0.0477|4.42|4.67|
|Parallel Decisions Fast|1.00|92.71|97.81|
|Gemini 2.5 Flash-Lite|0.0677|6.28|6.62|
|Claude Haiku 5.5|0.0727|6.74|7.11|
|DeepSeek flash, off-peak|0.1016|9.42|7.95 (OR lists $0.12 / $0.48)|
|DeepSeek flash, peak|0.2031|18.83|as above|

- `[A 0.9]` DeepSeek peak hours are "01:00 - 04:00 and 06:00 - 10:00 UTC, Monday through Friday". [DeepSeek](https://api-docs.deepseek.com/quick_start/pricing)
- `[A 0.9]` Anthropic's newer tokenizer "produces approximately 30% more tokens for the same text". [Anthropic](https://platform.claude.com/docs/en/about-claude/pricing)

### Inferences
- All rows are calculated. Decision APIs bill no output.
- DeepSeek peak is 6:30 to 9:30 am and 11:30 am to 3:30 pm in India. That covers lunch.
- With 30% more tokens, Haiku 5.5 costs about $0.0945 (Rs 8.76).
- The OR fee is 16% on a $5 top-up and 8% on $10. It reaches 5.5% only from $14.55.

### Gaps
- Token counts differ by tokenizer. 477 and 50 came from one model.
- GST on imported services and the bank's forex mark-up: not researched.

## 6. Top-up, credit expiry and payment from India

### Takeaway
Cards work everywhere. UPI is shown on no AI vendor page read. A GST number can go on OpenRouter invoices, but no page promises an Indian GST invoice.

### Cited Findings

|Seller|Minimum|Credits expire|Pay with|India notes|
|---|---|---|---|---|
|OpenRouter|"No minimums"; fee floor $0.80|may expire "after one year"|cards, USDC, AliPay (not India)|UPI NOT SHOWN. GST "calculated automatically by Stripe" where required|
|Google AI Studio|$5, at most $5,000|12 months|payment method on file|UPI exists for Google Cloud in India; not said for AI Studio prepay|
|Anthropic|$5|NOT SHOWN|"Major credit cards"|NOT SHOWN|
|OpenAI|$5|"after one year"|NOT SHOWN|NOT SHOWN|
|Decision Models|EUR 1|NOT SHOWN|Stripe|NOT SHOWN|

Sources, tier A, confidence 0.85: [OR FAQ](https://openrouter.ai/docs/faq), [OR tax](https://openrouter.ai/docs/cookbook/administration/tax-id), [Google](https://aistudio.google.com/docs/billing), [Google UPI](https://docs.cloud.google.com/billing/docs/resources/upi-payment-india), [Anthropic](https://platform.claude.com/docs/en/about-claude/pricing), [OpenAI](https://help.openai.com/en/articles/8264644-what-is-prepaid-billing).

- `[A 0.9]` OpenRouter refunds unused credits only "within twenty-four (24) hours". Fees are not refunded. [OR FAQ](https://openrouter.ai/docs/faq)

### Inferences
- On OpenRouter, top up $15 or more at a time. Then the fee stays at 5.5% (calculated).

### Gaps
- Minimum, expiry and payment methods for Celeris, Perplexity, DeepSeek, Bespoke, Parallel, TypeSafe: NOT SHOWN.

## 7. The opposite view: are cheap decision APIs worse than a small LLM?

### Takeaway
Often yes, on accuracy. Independent tests agree: decision models win on speed and cost, lose points on knowledge, long option lists and non-English text, and need confidence thresholds set on your own data.

### Cited Findings
- `[B 0.85]` AA, 13 Oct 2026: "Decision models offer significant speed and cost advantages over language models, but trail on knowledge and reasoning." Claude Haiku 5.5 at low effort scored 61, "3 points ahead of Jev 1.13". It took 1.4 s against 0.13 s and cost $184 against $42 per 1M tasks. Decision models were overconfident. [AA](https://artificialanalysis.ai/articles/artificial-analysis-decision-index)
- `[B 0.85]` AA, 8 Nov 2026: at maximum effort Haiku 5.5 scored 77 and GPT-6 Luna 76, against 73 for the best decision model then. Cost: $6,240 and $1,530 against $102 per 1M tasks. Time: 32.65 s and 11.34 s against 275 ms. Today SubQ Snap 1.3 also scores 77. [AA](https://artificialanalysis.ai/articles/decision-index-v2)
- `[A 0.6]` 18 social science tasks: the decision model trails the best LLM on 14 of 15, by a median of 11.6 macro-F1 points, at 44 times lower cost. [arXiv](https://arxiv.org/abs/2609.24574)
- `[A 0.6]` Laya against Qwen3-8B: the small LLM was 6 to 34 points more accurate. Laya fell from 79% to 46% between 20 and 40 options. Only 28% of items kept their answer across 11 option orders. [arXiv](https://arxiv.org/abs/2612.00235)
- `[A 0.6]` 25 open decision models, 14 languages: accuracy drops by about 2 points, and by about 8 in Tamil. Confidence drops half as much. A threshold that gives 95% in English gives about 90% in Tamil. [arXiv](https://arxiv.org/abs/2611.33307)
- `[A 0.6]` As hallucination judges, the best decision model is within 3 points of gpt-6-sol on facts, 4 to 8 behind on logic. [arXiv](https://arxiv.org/abs/2610.37229)

### Inferences
- A rider choice with few options and all facts in the request is the easy case. Indian-language text, long option lists and missing facts are the hard cases.
- Three papers find that sending only low-confidence items to an LLM keeps accuracy at a fraction of the cost.

### Gaps
- No test on Hinglish or on delivery tasks was found. Our own golden set must settle it.
- AA shows no calibration numbers for LLMs.
