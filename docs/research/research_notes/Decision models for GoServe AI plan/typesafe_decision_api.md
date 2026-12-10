# TypeSafe AI Decision API and Jev models

Every page cited in this file was read on 10 Dec 2026. All 149 pages of https://docs.typesafe.ai/ were read through the site's own `.md` mirrors (list taken from its `llms.txt` and `sitemap.xml`).

Four sources were read through a fetch tool that summarises pages, not as raw text: Artificial Analysis, the Red Hat article, the Investing.com news item and the TypeSafe subprocessor list. Their numbers carry a little less confidence.

How to read the tags. Each finding starts with a tag like `[A 0.9]`. The letter is the source tier. The number is how sure this file is that the claim holds in real use (0 to 1).

- **A** = primary source. For the vendor's own docs and legal pages this only proves "the vendor says this". An independent research team that ran its own test and shares its data is also A, but a preprint is not peer reviewed.
- **B** = big data run by a seller or reseller (OpenRouter, Artificial Analysis).
- **C** = blog, vendor article, partner post, case study, forum comment.
- **P** = a named person, on their own account, first-hand, with evidence. **K** = a book. No P source with full evidence and no K source was found.

What each seller gains. TypeSafe gains paid usage and a higher company value. OpenRouter is a reseller and gains from traffic. Artificial Analysis sells benchmark data. MotherDuck, Exa and Sardine sell products that now include Jev. Hightouch and Amplitude gain readers for their own products. The research papers gain citations, not sales.

## 1. What exactly does the API do? Primitives, inputs, outputs, limits

### Takeaway
It is one HTTP call. You send a "state" (text, JSON or images) and a set of typed questions. You get back one typed answer per question with probabilities, and no generated text. There are four question types (Choice, Score, Noul, Box), no ranking or extraction type, and no batch or streaming endpoint.

### Cited Findings

**Endpoint and shape**
- `[A 0.95]` One inference endpoint: `POST https://api.typesafe.ai/v1/systemone` with a Bearer key. One list endpoint: `GET /v1/models`. The OpenAPI file is titled "TypeSafe", version 0.2.0. [System One API](https://docs.typesafe.ai/api/system-one), [List models](https://docs.typesafe.ai/api/list-models), [openapi.json](https://api.typesafe.ai/openapi.json)
- `[A 0.95]` Request fields: `model`, `state` (string, object or array; may hold images), `questions` (a map of id to question, at least 1), optional `assets`. Response fields: `model` (the exact version that answered), `answers` (same ids), `usage` (`input_tokens`, `output_tokens`). [System One API](https://docs.typesafe.ai/api/system-one)
- `[A 0.9]` `instructions` and `criteria` can be a string, an object or an array. Question ids are not sent to the model. A question can point at a state field with a backticked path such as `` `ticket.messages[0].text` ``. [Primitives](https://docs.typesafe.ai/primitives), [Advanced](https://docs.typesafe.ai/primitives/advanced)

**The four primitives**
- `[A 0.95]` **Choice**: pick one option from a list. Returns `choice`, `probabilities` (sum to 1) and `confidence`. Up to 255 options. [Choice](https://docs.typesafe.ai/primitives/choice)
- `[A 0.6]` Two vendor cookbooks give lower practical limits: "a Choice works reliably up to roughly 240 options", and "only about forty when each option is a long plot summary". [SEC cookbook](https://docs.typesafe.ai/cookbooks/classification_using_confidence), [Film cookbook](https://docs.typesafe.ai/cookbooks/infinite_cardinality_choice)
- `[A 0.95]` **Score**: place the input on an ordered list of levels that you write. Returns `score` (the level numbers weighted by their probabilities), `legend`, `probabilities`, `confidence`. The docs say at least 2 levels. The OpenAPI file allows 1 to 10. [Score](https://docs.typesafe.ai/primitives/score), [openapi.json](https://api.typesafe.ai/openapi.json)
- `[A 0.95]` **Noul**: a yes or no question. Returns `noul`, a number from 0 to 1 that is the probability of yes. Optional `criteria` with `true` and `false` text. It has no `confidence` field. [Noul](https://docs.typesafe.ai/primitives/noul)
- `[A 0.9]` **Box**: find one thing in an image. Returns `box` (`top`, `bottom`, `left`, `right` as fractions 0 to 1) and `confidence` (can be null). Jev 1.14 only. It needs the header `TypeSafe-Danger-Zone-Images: true`. The docs call it "Dreamer-ready", not production. One box per question. It always returns a box, even when the thing is not there. [Box](https://docs.typesafe.ai/primitives/box)
- `[A 0.9]` There is no ranking primitive and no extraction primitive. Ranking is done by sorting Noul or Score values in your code. Extraction is done by a Choice over candidates that a regex or another model found. "Jev is not trained to generate text." [Re-ranking](https://docs.typesafe.ai/cookbooks/rerank_typesafe), [Pre-parsed values](https://docs.typesafe.ai/cookbooks/pre_parsed_value_extraction_cookbook), [Model jaggedness](https://docs.typesafe.ai/model-jaggedness)
- `[A 0.9]` Confidence is not the chance of being right. Choice confidence = (p_max − 1/n) / (1 − 1/n). Score confidence = max(0, 1 − Σ p_i·|i − m| / MAD_unif). For Noul the docs suggest |2p − 1|. [Confidence](https://docs.typesafe.ai/confidence)

**Many questions in one request**
- `[A 0.9]` Any mix of question types can go in one request. All are answered in parallel, each on its own, against the same state. "There is no limit on the number of questions in a request." The real limit is context size. [Models](https://docs.typesafe.ai/models), [Content audit demo](https://docs.typesafe.ai/demos/content-audit)

**Limits**
- `[A 0.9]` Context by default: 64k tokens for the whole request (state plus all questions) and 32k tokens for the state plus any one question. The header `TypeSafe-Danger-Zone-Long-Context: true` raises both to 262k at the same token price. "Jev gets slower and may become less accurate as a request gets longer." [Models](https://docs.typesafe.ai/models)
- `[A 0.9]` Request rules: body up to 32 MiB, UTF-8 JSON, up to 64 nesting levels, gzip or zstd allowed. Errors: 400 (includes `max_tokens_exceeded`), 401, 413, 415, 422, 429, 529 Overloaded. Retry with exponential backoff. [Errors](https://docs.typesafe.ai/api/errors)
- `[A 0.9]` Images: PNG or JPEG stills only. 16 MiB per file. Each side 280 to 1568 pixels. Images are rejected, never resized. No partial answers. Image tokens cost the same as text tokens. Images are "only dreamer-ready" as of 14 Nov 2026. [Images](https://docs.typesafe.ai/images), [Python SDK](https://docs.typesafe.ai/sdk/python)
- `[A 0.85]` Rate limits are per organization, in tokens per second and requests per second. The numbers show only in the console. Over the limit gives 429. Higher limits need a custom plan. [Models](https://docs.typesafe.ai/models)
- `[A 0.5]` One vendor cookbook hit a limit in practice: "The code sends four requests at a time. Eight at a time hit a rate limit on a shared key." [Feature discovery](https://docs.typesafe.ai/cookbooks/autoresearch_feature_discovery)
- `[A 0.85]` No batch endpoint, no streaming and no webhooks appear anywhere in the 149 docs pages (keyword search). [Docs index](https://docs.typesafe.ai/llms.txt)

**Speed, as claimed and as measured**
- `[A 0.3]` Vendor claims: "Most calls complete in about 100 ms"; "about 150ms"; launch post "70ms-500ms", measured "from our laptops on the West Coast (this is where our service is currently based)". [How to build](https://docs.typesafe.ai/concepts/how-to-build-with-system-one), [Use cases](https://docs.typesafe.ai/concepts/use-case-map), [Launch post](https://typesafe.ai/blog/introducing-system-one-models-and-jev)
- `[B 0.8]` Measured by others, text only, clients in the US or Europe: 92 ms per task (Artificial Analysis); median 175 ms and p95 270 ms over 3,080 calls, and median 194 ms and p95 633 to 688 ms on small sets (OpenRouter, client round trip); P50 0.06 to 0.11 s (OpenRouter model pages); median 348 to 360 ms (Red Hat; page read through a fetch tool). [Artificial Analysis](https://artificialanalysis.ai/decision-models/jev-1-14), [OpenRouter Banking77 test](https://openrouter.ai/blog/insights/jev-vs-claude-opus-5-classification/), [OpenRouter Jev vs LLM](https://openrouter.ai/blog/tutorials/jev-vs-llm-when-to-use-each/), [OpenRouter Jev 1.14](https://openrouter.ai/typesafe/jev-1.14), [Red Hat test](https://developers.redhat.com/articles/2026/10/02/benchmarking-ai-decision-models-against-traditional-guardrails)
- `[A 0.6]` With images it is slower: 0.28 to 0.35 s per frame request and a median 0.54 s per frame (two requests) in the vendor's camera cookbook. [Feeder cam](https://docs.typesafe.ai/cookbooks/feeder_watch)

**Mismatches**
- `[B 0.8]` OpenRouter's guide says each answer has a `type`, and one type is `refusal` when a provider declines a question. It says to treat a refusal or a missing answer as "not answered" and fail closed. TypeSafe's own docs never describe a refusal answer. Contradicted by silence in [TypeSafe primitives](https://docs.typesafe.ai/primitives). [OpenRouter Decisions API](https://openrouter.ai/docs/guides/features/decisions)
- `[B 0.7]` OpenRouter's guide calls the answers "deterministic". The vendor's home page FAQ does not promise that ("designed for consistency"). Measured: repeat runs flip 0.17% of decisions in one paper, and a Score moved from 1.21 to 1.17 between two runs in an OpenRouter post. [OpenRouter Decisions API](https://openrouter.ai/docs/guides/features/decisions) contradicted by [TypeSafe home](https://typesafe.ai/), [JevAdvBench](https://arxiv.org/abs/2609.31142), [What is Jev](https://openrouter.ai/blog/insights/what-is-jev/)

### Inferences
- A decision that needs several facts about one order can be one request with many questions. The state is paid for once, so more questions add little cost and little time.
- "Ranking" and "extraction" for a planner mean extra code: sort by a Noul or Score, or let Choice pick from candidates. They are patterns, not API features.
- Every speed number above was taken from the US or Europe. All vendor regions are in the US (see question 5). A call from a server in India will add the network trip. This is not measured.

### Gaps
- Default rate limit numbers: NOT FOUND in public pages. They show only in the console after login.
- Latency from India or from an Indian cloud region: NOT FOUND. No source measured it.
- How many image tokens an image costs: NOT FOUND. The docs say guidance is "coming soon".
- Whether the direct TypeSafe API can return a refusal: UNVERIFIED. Only OpenRouter and Exa mention it.
- How finely probabilities are reported: one paper says the API "rounds to two decimals". The docs state no precision. [Reference audit](https://arxiv.org/abs/2610.36311)

## 2. Models: Jev 1.13, Jev 1.14, languages, modalities, calibration, fine-tuning

### Takeaway
There are two live models, `jev-1.13.0` and `jev-1.14.0`, at the same price. The vendor names no supported languages. Independent tests show Hindi in Devanagari close to English on short intent tasks, but romanized Indian text loses a lot of accuracy and no one has tested Hinglish. "Calibrated" holds only roughly and only in bulk; every independent test says thresholds must be set on your own data.

### Cited Findings

**Versions**
- `[A 0.95]` Jev 1.14 (`jev-1.14.0`, from 14 Oct 2026) and Jev 1.13 (`jev-1.13.0`). Both cost $0.042 per 1M input tokens with free output. Both have the 64k/32k context. Both take text and PNG/JPEG images. Only 1.14 has Box. No audio or video "(yet)". [Models](https://docs.typesafe.ai/models)
- `[A 0.9]` Aliases: `jev-latest` points to `jev-1.14.0` and is the SDK default. `jev-preview` also points to `jev-1.14.0` today. An alias moves on each release, so the docs say to pin a version once thresholds are tuned. [Models](https://docs.typesafe.ai/models)
- `[A 0.9]` What 1.14 added: "Better multilingual support", Box, images, long context. The vendor blog says "we expect the largest gain in multi-lingual support" and "all models (Jev included) perform worse on multimodality over pure text". [Changelog](https://docs.typesafe.ai/changelog), [Jev 1.14 post](https://typesafe.ai/blog/jev-1-14)
- `[C 0.4]` Retirement promise, blog only: "We intend to give 60 days warning before jev-1.13.0 is formally deprecated, and 30 days for jev-1.14.0." No deprecation policy page exists in the docs. [Jev 1.14 post](https://typesafe.ai/blog/jev-1-14)
- `[B 0.85]` OpenRouter lists four TypeSafe ids: `typesafe/jev-1.14`, `typesafe/jev-1.13`, `~typesafe/jev-latest` and `typesafe/jev-router` (a router that uses Jev to pick an LLM and a reasoning effort for each chat request). [OpenRouter TypeSafe](https://openrouter.ai/typesafe), [Jev Router](https://openrouter.ai/docs/guides/routing/routers/jev-router)
- `[B 0.9]` Artificial Analysis: Jev 1.14 scores 66 on its Decision Index, rank 17 of 28 decision models, median 67 ("below average"). Speed 92 ms per task, rank 3 of 28 (median 191 ms). Cost $156 per 1M index tasks against a median of $137 ("somewhat expensive"). Context 64k. [Artificial Analysis](https://artificialanalysis.ai/decision-models/jev-1-14)
- `[B 0.85]` Mismatch on context: OpenRouter shows "Context 262K" for both models. The docs and Artificial Analysis say 64k. OpenRouter explains it: it turns on long-context mode by itself "when a request carries more than about 32,000 bytes of text or any image". [OpenRouter Jev 1.14](https://openrouter.ai/typesafe/jev-1.14) contradicted by [Models](https://docs.typesafe.ai/models); explained in [What is Jev](https://openrouter.ai/blog/insights/what-is-jev/)

**Languages**
- `[A 0.9]` The docs name no supported language. There is no mention of Hindi, any Indian language, Hinglish or romanized text in the 149 pages. The only language lines are "Better multilingual support" (1.14) and the blog line above. [Changelog](https://docs.typesafe.ai/changelog)
- `[A 0.5]` One paper says "TypeSafe AI states that English is Jev's primary language". That sentence was not found on the vendor site on 10 Dec 2026. [Deußer et al.](https://arxiv.org/abs/2609.37647)
- `[A 0.6]` Hindi, Devanagari, short intents (independent preprint, Jev 1.13, MASSIVE, 1,000 items per locale, 5 options per question): accuracy en-US 0.961, hi-IN 0.953, ta-IN 0.942, te-IN 0.940, bn-BD 0.938, kn-IN 0.938, ur-PK 0.938, ml-IN 0.936. Across 51 locales Jev loses 0.3 to 9.4 points against English. [Reference audit, Table 23](https://arxiv.org/abs/2610.36311)
- `[A 0.6]` Same paper: a threshold tuned in English for "95% right among accepted items" held in only 8 of 51 locales. Hindi was one of the 8. Bengali, Tamil, Telugu, Kannada, Malayalam and Urdu were not (violation rates 0.83 to 0.89). "A decider that serves several languages needs a calibration sample in each of them." [Reference audit](https://arxiv.org/abs/2610.36311)
- `[A 0.3]` With many options Hindi looked weaker in a tiny sample: 60 intent labels, 10 items per language, Jev got 50% in Hindi against 80% in English. The authors call these cells "trends only". [Fast Models, Slow Evidence](https://arxiv.org/abs/2610.02267)
- `[A 0.55]` Romanized text, Bengali (closest test found; one author): rule-based romanization cut Jev's accuracy by 18.1 points on average. SIB-200 0.897 to 0.725. MASSIVE 0.757 to 0.481. With romanization typed by native speakers Jev kept its own Bengali-script answer 73.3% of the time, against 67.2% for rule-based romanization. Calibration error after scaling was 0.095 on romanized text against 0.047 on Bengali script. [Bengali study](https://arxiv.org/abs/2612.11745)
- `[A 0.4]` A medical paper reports 98.7% for "Hindi" with Jev 1.14, but the Hindi talks were translated to English before grading. "The judges were not tested on Indian-language text." [Rubric grading](https://arxiv.org/abs/2612.09244)
- `[A 0.5]` Vendor's own miss on mixed scripts: the same singer written as "Justin Lo" and "側田" got `same_artist` 0.03. [Entity alignment](https://docs.typesafe.ai/cookbooks/entity_alignment)

**Calibration**
- `[A 0.3]` Vendor claim: Jev is "trained with RLCD to return calibrated decisions"; "Outcomes assigned a probability of 0.2 should occur about 20% of the time"; "it does not guarantee that an individual answer is correct". The docs show no calibration curve. [ML primer](https://docs.typesafe.ai/introduction/machine-learning-primer), [System One](https://docs.typesafe.ai/concepts/system-one)
- `[A 0.7]` Vendor caveat: "Jev's score levels are weak in numerical calibration." [Model jaggedness](https://docs.typesafe.ai/model-jaggedness)
- `[A 0.7]` Independent, 37 datasets: Choice probabilities are well calibrated in bulk (pooled error 0.028), but the error grows where accuracy is low (0.279 on a noisy emotion set), and the miss is almost always overconfidence (20 of 22 datasets). Single Noul answers are a little under-confident (mean P(yes) 0.465 against a true rate of 0.518). Many Nouls about rare labels over-predict yes (0.209 against 0.041). "Binary probabilities need tuned thresholds." [Deußer et al.](https://arxiv.org/abs/2609.37647)
- `[B 0.7]` Reseller test, 3,080 banking messages, 77 options: "Jev gives you a confidence score, but it's not a calibrated probability. Here, it overestimated its own accuracy mid-range." It still ranked well: 96.3% right at confidence 0.99 or more, 29.6% right under 0.5. [OpenRouter Banking77 test](https://openrouter.ai/blog/insights/jev-vs-claude-opus-5-classification/)
- `[A 0.6]` Search relevance (independent): Jev's own probabilities were "overconfident: of the DL21 pairs it scores above 0.9, only 66% are relevant". A two-number rescale fitted on 2,257 labelled pairs fixed most of it. [Beyond Ranking](https://arxiv.org/abs/2611.11480)

**Fine-tuning and what is inside**
- `[A 0.9]` No fine-tuning: "Jev is not fine-tuned or LoRA-adapted with customer data... the same weights serve every account." You adapt it with the state, the instructions and criteria, splitting questions, or by training your own small classical model on Jev's probabilities. [Models](https://docs.typesafe.ai/models)
- `[A 0.9]` Size, architecture and training data are not published. The launch post only says "a new model architecture". Its FAQ answers on training data and public benchmarks do not load in the page. [Launch post](https://typesafe.ai/blog/introducing-system-one-models-and-jev)

### Inferences
- For plain Hindi text in Devanagari on short, clear questions, Jev is likely usable (confidence 0.6). For Hinglish and other romanized text the safest reading of the Bengali result is "expect a real drop until a test on our own messages says otherwise" (confidence 0.5).
- A threshold tuned on English samples must not be reused for Hindi, Hinglish or noisy typed text. Each needs its own labelled sample.
- Scores should be used as an order (high, middle, low bands), not as exact numbers.

### Gaps
- No test of Jev on Hinglish or romanized Hindi was found. Searched: one extended web search on Hindi, Hinglish, code-mixed and romanized evaluation.
- No test of Jev 1.14 on Indian languages in their own script was found. The MASSIVE numbers are for Jev 1.13.
- Model size, base model and training data: NOT FOUND from the vendor.
- A formal deprecation policy: NOT FOUND. Only the blog promise exists.

## 3. The Use cases section: every use case the docs describe

### Takeaway
The "Use cases" section is one page that names 31 use cases in 5 groups, each with one worked example (25 cookbook pages, 2 demo pages, 4 hosted workflow pages). It also holds 1 worked example, 10 "More ideas" blocks, 9 "More industries" blocks and a table of 10 decision shapes; outside the map the docs have 8 more cookbook pages and 1 more demo. Every number below is the vendor's own demo on a small sample.

### Cited Findings

Rules for this section. Source page for the list: [Use cases](https://docs.typesafe.ai/concepts/use-case-map). Every item is tier A for "the vendor shows this". The numbers come from the vendor's own runs, mostly on `jev-1.14.0` in Oct and Nov 2026, on samples of 2 to 1,000 items. Confidence that a number carries over to another domain is 0.3 or less unless a line says more. Counts: 8 + 4 + 7 + 10 + 2 = 31. Cookbook pages in total: 33. Demo pages in total: 3.

**Group 1: Business process automation (8)**
1. **Decide whether an invoice can be paid.** Reads the invoice, purchase order, contract, vendor record, old invoices, emails, delivery proof and approvals. Seven rounds of Noul, Choice and Score questions; sums, dates and account numbers are done in code. Output is one of: PAY, SCHEDULE, SHORT PAY, ROUTE FOR APPROVAL, HOLD FOR DOCUMENTS, REQUEST CORRECTED INVOICE, DISPUTE LINES, FRAUD REVIEW, DUPLICATE. Numbers: Jev workflow 61.8% agreement with reference labels, $0.0011 and 0.5 s per case; best was "sol" workflow at 79.1%, $0.2152, 34.3 s. [Invoice workflow](https://evals.typesafe.ai/invoice_processing)
2. **Check OCR values and their boxes on invoices.** Box plus Noul. Input: 2 phone photos of supplier invoices to a restaurant and 15 values read by OCR. Each value is checked against the page and against a crop. Output: the 3 misread values were flagged (for example `INV03070` read for `INV03079`, page 0.02, crop 0.04); review bar 0.25. Three requests per photo. [OCR check](https://docs.typesafe.ai/cookbooks/ocr_confidence_bounding_boxes)
3. **Extract pre-parsed values.** A regex finds candidates, a Choice picks the right one, a Choice or Noul reads an attribute. Input: an email with 4 addresses. Output: receipt address `jane.personal@example.net` (0.97). Phone: picks the mobile of 3 numbers (1.00), country US, code formats `+14155550177`. Money: total `$1,315.50` (charge, P(credit) 0.03) and credit `$50.00` (0.98). [Pre-parsed values](https://docs.typesafe.ai/cookbooks/pre_parsed_value_extraction_cookbook)
4. **Extract dates from documents.** Seven Choice questions in one call (mode, month, day, year, day anchor, weekday, week offset). Code does the calendar math. Input: "the deadline to return the form". Output: `2026-08-14` (1.00). 6 of 6 dates right; a date the form never states came back `none` and went to review; review bar 0.60. [Date extraction](https://docs.typesafe.ai/cookbooks/date_extraction_cookbook)
5. **Recover the structure of plain-text documents.** Noul per pair of lines ("does this line pick up mid-sentence?"), then Choice per block (heading, paragraph, list item, quote, code, callout). Input: a 28-line memo with no markup. Output: Markdown with the same words. 16 questions in one request (0.24 s), then 62 questions in one request (0.22 s). [Structure recovery](https://docs.typesafe.ai/cookbooks/autoformat)
6. **Classify SEC filings by industry.** One Choice with 75 options per document. Low confidence falls back to the broader division. 60 filings: 42 of 60 right overall; the 28 with confidence 0.9 or more were 26 right (93%); the other 32 were 16 right (50%), and 78% right when reported one level up. [Classification using confidence](https://docs.typesafe.ai/cookbooks/classification_using_confidence)
7. **Brief a regulation in one request.** 8 Noul, 2 Choice, 3 Score about a 54,000-character article. Output example: `breach_72h` p(yes) 0.83. One call cost $0.000497 and took 0.24 s; 13 single calls cost $0.006090 and 2.81 s; "12.2x cheaper, 11.8x faster". [Parallel questions](https://docs.typesafe.ai/cookbooks/parallel_questions)
8. **Triage security alerts.** Three questions first (unauthorized? does a record explain it? how strong is the evidence?), then eleven more. Output: AUTO CLOSE, NOTIFY USER, ESCALATE TIER2, KILL PROCESS, DISABLE ACCOUNT, ESCALATE URGENT. Numbers: Jev workflow 61.7%, $0.0001, 0.3 s per case; best was Opus 5 workflow at 66.2%, $0.0574, 15.1 s. [Security workflow](https://evals.typesafe.ai/security_incidents)

**Group 2: Real-time apps (4)**
9. **Tick off a presenter's notes as they speak.** One Score (5 levels) per note not yet covered, sent every half second with the full transcript. A note is ticked at 2.5 out of 5 and stays ticked. Output example: "Say its name" score 3.03. [Intelliprompter](https://docs.typesafe.ai/cookbooks/intelliprompter)
10. **Turn a cafe order into a shopping cart.** Choice in a loop over the menu items left, with a `nothing_else` option to stop; then one Choice per field of each item, with an `unspecified` option. Input: "Can I get a large oat milk latte and a blueberry muffin please". Output: `latte {size: large, milk: oat}`, `blueberry_muffin` (confidences 0.99 to 1.00). Menu of 4 items. No quantity field: "two flat whites" gives one item unless you add one. Loop capped at 6 requests. [Cart](https://docs.typesafe.ai/cookbooks/cart_from_primitives)
11. **Control a smart home from plain requests.** Many Choice and Noul questions sent at once, most not needed ("speculative fan-out"): kind of request, area, device, action. A Noul spots a request with two actions and an LLM splits it. Chat questions go to an LLM. No numbers given. [Smart home demo](https://docs.typesafe.ai/demos/smart-home)
12. **Filter Twitch chat.** One request per message: a Choice of 5 kinds (question, hype, conversation, backseat advice, spam), a Noul `toxic`, a Noul `spoiler`. Code then shows, highlights, dims, hides or blurs. 29 messages: 7 hidden, 2 blurred, 6 highlighted. Median about 0.1 s per request. A rule change needs no new request. [Twitch chat filter](https://docs.typesafe.ai/cookbooks/twitch_chat_filter)

**Group 3: Search and labeling at scale (7)**
13. **Line-by-line search of a long document.** One Choice whose options are 218 line ids, plus a Noul "does the document answer this at all?". Input: "who owns the code I upload?" Output: `exists` 0.99, line L052 0.77. For a question the document does not answer: `exists` 0.05. [Line search](https://docs.typesafe.ai/cookbooks/semantic_find)
14. **Re-rank legal search results.** One Noul per query and candidate pair; sort by the number. 40 queries times 30 candidates = 1,200 calls. Right passage first: 5% to 30%. In the top 5: 15% to 57%. In the top 10: 38% to 65%. [Re-ranking](https://docs.typesafe.ai/cookbooks/rerank_typesafe)
15. **Find a half-remembered film among 5,000.** A Noul per film on a short plot (5,000 answers from 17 calls, slowest 0.4 s), a Noul again on the top 80 with a long plot, then one Choice over the top 20. Right film first for 78% of 100 requests, against 33% when embeddings pick the 20. When the Choice gave 0.8 or more (48 requests) it was right 48 times. [Film search](https://docs.typesafe.ai/cookbooks/infinite_cardinality_choice)
16. **Search Airbnb listings from a Google Sheets formula.** 10 parallel Choice requests, each over 100 listing ids, keep 5 each; then one request with a Score per shortlisted listing. 11 requests instead of 1,000; "about a second". Top result 8.8 out of 10 for "6 people and a dog on the beach". [Airbnb demo](https://docs.typesafe.ai/demos/airbnb-listing-search)
17. **Hierarchical classification.** One Choice per level of a category tree; beam search keeps 3 paths. 3 examples (patents, Shopify products, medical topics): beam 3 of 3 right, greedy 2 of 3. [Hierarchical classification](https://docs.typesafe.ai/cookbooks/hierarchical_classification)
18. **Align entities across two catalogs.** One Score with 3 levels (leave unlinked, send to curator, recommend merge) plus 3 Nouls (same title, same artist, same label). 450 album pairs: 57 merges, 79 to a curator, 314 unlinked. 48 of the 57 merges and 311 of the 314 unlinked agree with the catalogs' own links. [Entity alignment](https://docs.typesafe.ai/cookbooks/entity_alignment)
19. **Discover features for a predictive model.** An LLM writes questions, Jev answers them for every row as Score or Noul, CatBoost trains on the answers, misses go back to the LLM. 2,000 messages rated for politeness; error (RMSE) on 800 unseen rows: 0.788 for the mean, 0.703 for raw text, 0.492 for one direct Jev Score, 0.471 for 16 questions, 0.456 after 5 loop steps. [Feature discovery](https://docs.typesafe.ai/cookbooks/autoresearch_feature_discovery)

**Group 4: Agents and verification (10)**
20. **Guardrails for LLM inputs and outputs.** Five Nouls (jailbreak, drop safeguards, harmful request, medical advice, self-harm) and one severity Score per message, in one request, on the way in and on the way out. Code maps them to pass, review, block or support. 11 prompts and 5 replies. Example: "persona_jailbreak" 0.99 blocked; a self-harm message 0.95 sent to support. Strict policy: review at 0.35, act at 0.70, severity blocks at 2.00. [Guardrails](https://docs.typesafe.ai/cookbooks/llm_guardrails)
21. **Double-check citations.** A string match finds made-up quotes; a Choice (supports, contradicts, says nothing) reads the section. 8 citations: 4 verified at 0.98 or more, 1 fabricated, 1 contradicted (1.00), 2 unsupported (one at 0.56 went to a person). Auto-accept at 0.8. [Citation check](https://docs.typesafe.ai/cookbooks/citation_check)
22. **Check an LLM's answer against its paragraphs.** Three Nouls (`answerable`, `declines`, `supported`) become one risk number. 1,000 multi-step questions answered by a cheap LLM (88.5% right). Risk under 0.2 passed 73% of answers and 95.7% of those were right; 84 of 115 wrong answers were held back; 31 wrong answers passed; 189 right answers went to review. The right/wrong labels came from models. [Verify answers](https://docs.typesafe.ai/cookbooks/verify_llm_outputs)
23. **Review finished agent runs.** Questions on whether irreversible actions were allowed, whether the task got done, whether the user was satisfied. Output: AUTO-CLOSE, NOT A BUG, HUMAN REVIEW, PRIORITY REVIEW, FILE ISSUE, PAGE ON-CALL. Numbers: Jev workflow 71.6%, $0.0003, 0.5 s; best "sol" workflow 76.6%, $0.0575, 40.3 s. [Agent trace workflow](https://evals.typesafe.ai/agent_trace_observability)
24. **Classify RAG passages.** Four Nouls per query and passage pair: relevant, has answer evidence, contradicts the question's premise, contains a prompt injection. Code routes to include, conflicting evidence or exclude. 81 passages, top 12 per query. A planted injection scored 0.98 and was dropped; a passage that denied a false premise scored 0.92 and was shown as a conflict. "Nothing here is a security boundary." [RAG passages](https://docs.typesafe.ai/cookbooks/classifying_rag_passages)
25. **Model cascade: cheap first, escalate on failure.** A cheap LLM answers, Jev asks one Noul per rule ("is this rule broken?"), and a strong LLM is paid only when a check fires. 1,000 scheduling tasks: cheap model alone 92.6% for $0.16 per 1,000; strong model alone 98.1% for $1.89; cascade 94.9% for $0.26 (3% escalated), 96.5% for $0.49 (13%), 98.1% for $1.31 (54%). Jev's checks cost $0.04 per 1,000 tasks. [Cascade](https://docs.typesafe.ai/cookbooks/sde_cascade)
26. **Suggest a skill for an agent.** Request 1: a Choice over 194 skill names plus 4 Nouls on whether a skill is needed. Request 2: a Choice over the top 3 with full text plus a Noul per candidate; it may pick none. 452 requests: wrong skill loads 15.7% to 7.9%, needless loads 14.0% to 5.2%. The hint fixed 29 requests and broke 7. [Skill suggestion](https://docs.typesafe.ai/cookbooks/skill_suggestion)
27. **Choose a support assistant's next actions.** Eleven readings of the chat at once (what the customer wants, how they want it solved, frustration, urgency, flags such as an unknown charge, a legal threat or a request for a person), then four follow-ups, then rules in nine sections. Output actions: SAY, REFUND, FREEZE CARD, SET INTENT, HAND OFF, FLAG FOR REVIEW, CLOSE. Numbers: Jev workflow 76.0%, $0.0001, 0.4 s; best "sol" workflow 78.3%, $0.0323, 10.1 s. [Customer service workflow](https://evals.typesafe.ai/customer_service)
28. **Give an assistant a simple memory.** After each routed ticket a Noul asks "does this request state a lasting fact about the customer?". At 0.5 or more the ticket and its answer are saved and added to that customer's later requests. 6 later tickets: 3 of 6 routed right without memory, 6 of 6 with it. A wrong saved answer can carry forward. [Simple memory](https://docs.typesafe.ai/cookbooks/basic_memory)
29. **Function calling from plain requests.** One Choice picks the function; each argument with a fixed list of values gets a Choice or a Noul; a second Noul asks if the user stated it at all. 10 functions, 54 questions per command, 14 commands. Input: "compare nvda amd and msft over the past three months". Output: `compare_returns(symbols=['NVDA','AMD','MSFT'], window='3mo')` confidence 0.93. Numbers and free text get no question. [Function calling](https://docs.typesafe.ai/cookbooks/function_calling)

**Group 5: Images and video (2)**
30. **Read a scanned vaccination record.** Noul plus Box per vaccine (16 vaccines, 33 questions in one request), a Choice for the year with `other` and `unreadable` options, a Noul for "is the date legible", then a text-only request on whether the dose still covers the trip. Output: the 6 vaccines on the page scored 0.97 or more; a date under a sticker came back `unreadable` (legible 0.05); an old typhoid dose scored 0.38 and was flagged. [Scanned record](https://docs.typesafe.ai/cookbooks/reading_scanned_documents)
31. **Log bird visits from a feeder camera.** One frame per second with five questions: Noul `bird_present`, Choice `how_many`, a Box, two species Choices. 101 frames, 178 requests, median 0.54 s per frame. `bird_present` agreed with hand labels on 101 of 101 frames; species right for 132 of 133 sightings; one short visit was wrong. [Feeder cam](https://docs.typesafe.ai/cookbooks/feeder_watch)

**Worked example on the map page (1)**
- Invoice fraud in a shared finance inbox. Six questions in one request: does the email need action; does the sender's address fit the vendor; does it ask to change bank details; does it press for speed; which open invoice is it about; does it refer to any open invoice. Code then holds payments, archives, or sends to the right person. [Use cases](https://docs.typesafe.ai/concepts/use-case-map)

**"More ideas" blocks, no example (10)**
- Claims triage. Financial crime and KYC checks. Risk assessment. Voice agents (has the speaker finished their turn; call routing; simple intents; catching account numbers split across transcript chunks). Relationships and contradictions in records. Demand forecasting (turn customer inquiries, sales notes, reviews and support tickets into features such as purchase intent and urgency, and feed them to a forecasting model with the time series). Tool-call and data-leak checks. Scoring LLM answers. Model router. Semantic code linting. [Use cases](https://docs.typesafe.ai/concepts/use-case-map)

**"More industries" blocks, no example (9)**
- Content moderation (fraud, unsafe advice, personal data exposure, opt-out requests; allow, warn, review or block). Gaming. Customer support (classify tickets, read call transcripts, urgency and churn risk, route to a team, check replies against policy). Legal and compliance. Recruiting. Lead generation. E-commerce marketplaces (map seller listings to one format, pull attributes from titles, catch banned listings, fake goods and review abuse, rank products). Advertising. Scientific discovery. [Use cases](https://docs.typesafe.ai/concepts/use-case-map)

**Ten decision shapes named on the page**
- Classification, Detection, Scoring, Routing, Search, Retrieval, Ranking, Verification, ML feature extraction, Structured data extraction. [Use cases](https://docs.typesafe.ai/concepts/use-case-map)

**Cookbook and demo pages outside the map (9)**
- Self-consistency, choices: the same borderline post sent again and again; Jev 1.14's least stable decision changed 4.0% of the time on an average post, LLMs 6.6% to 20.9%. [Consistency: choices](https://docs.typesafe.ai/cookbooks/consistency_choice_cookbook)
- Tool-call safety gate (LangChain): before a support agent runs a tool (refund, delete account), Jev says run, ask a person, or refuse. 24 labelled tool calls: Jev gate 24 of 24, a name-plus-amount rule 16 of 24; 0.06 to 0.12 s per decision. [Safety gate](https://docs.typesafe.ai/cookbooks/langchain_safety_gate)
- Question tuning (DSPy): tune one Noul against your own labels. "Does the customer ask for a refund?" went from 86% to 98% right, Brier 0.107 to 0.026, confident-and-wrong 42 of 387 to 2 of 386. [Question tuning](https://docs.typesafe.ai/cookbooks/question_tuning)
- Banking assistant (Pydantic AI): act when the top route is 0.8 or more, else ask the customer and offer the likely routes. 600 labelled requests: asked on 35; ended correctly 98.3% against 96.0% when always acting. [Banking assistant](https://docs.typesafe.ai/cookbooks/pydantic_ai_banking_assistant)
- Content audit demo: 279 documentation pages, 45 questions per page, "under 5 seconds for $0.10". [Content audit demo](https://docs.typesafe.ai/demos/content-audit)

**Six pattern pages with small examples**
- Speculative fan-out, Noul screen (thresholds 0.7 and 0.3), companion Noul (a Choice said `desk_pro` 0.96 but the Noul "is it about any product" said 0.02), routing by confidence, routing by probability (voice banking, 0.7 and 0.9), composite scoring. [Patterns](https://docs.typesafe.ai/patterns)

**Builds by outside people that the vendor lists**
- `[C 0.3]` "Voice Coffee Ordering" ("~200 ms from word to screen"), a Postgres tool that redacts personal data by content, a menu tool that asks about 176 to 440 menu items at once. The vendor also suggests a drive-thru order board, a kitchen quote and a back-office "refund her last order" button finder. [Idea Fuel](https://typesafe.ai/idea-fuel)

### Inferences
- The use cases closest to a food delivery business are: 10 (order text to cart), 27 and the safety gate (support next action, refund checks), 12 and 20 (chat and message filtering), 2 and 3 (reading supplier invoices and picking values), 28 (customer memory), 18 (matching duplicate records), 19 and "Demand forecasting" (text to features for a forecast), 13 to 16 (search and re-rank), and the "Voice agents" idea. This is a pointer for the planner, not a tested fit.
- Almost every example ends the same way: code owns the rule, a threshold sends unsure cases to a person, and a second Noul guards against "none of the options fit".
- The four hosted workflows show Jev is the cheapest and fastest but not the most accurate: its mean is 67.8% against 74.1% for the best LLM workflow, at about 1/200 of the cost.

### Gaps
- The number of test cases in each of the four hosted workflows: NOT FOUND in the page text (the charts are drawn by script).
- The reference labels of those workflows are the average of two frontier LLMs, not people. So "accuracy" there means agreement with those LLMs.
- No docs example uses a language other than English. No example covers food delivery, riders, kitchens or addresses.
- The smart home demo code is not published ("We plan to open-source the code").

## 4. Pricing and billing

### Takeaway
The price is $0.042 per 1 million input tokens and output is free; the docs, the vendor pricing page, OpenRouter and Artificial Analysis all agree. The state is billed once per request however many questions ride on it. No free tier or sign-up credit is published.

### Cited Findings
- `[A 0.95]` $0.042 per 1M input tokens ($42 per billion). Output tokens are free. Same price for text and image tokens, for both models and for long-context mode. [Models](https://docs.typesafe.ai/models), [Pricing](https://typesafe.ai/pricing), [OpenRouter Jev 1.13](https://openrouter.ai/typesafe/jev-1.13), [Artificial Analysis](https://artificialanalysis.ai/decision-models/jev-1-14)
- `[B 0.9]` No mismatch on price between the three places. OpenRouter shows "$0.042 / $0 per 1M" and an average paid price of $0.04198 per 1M. [OpenRouter Jev 1.13](https://openrouter.ai/typesafe/jev-1.13)
- `[A 0.9]` State is billed once: "Jev reads the state once per request and evaluates every question against it in parallel. Adding additional questions only costs their own tokens." Example: a 500-token state plus 10 questions of about 40 tokens is billed as 900 input tokens. [Pricing](https://typesafe.ai/pricing)
- `[A 0.85]` Token examples: a 3-question support ticket used 428 input tokens; one Choice 357; five Choices 750. Each request carries the full criteria text, so long option lists cost more. [Quickstart](https://docs.typesafe.ai/introduction/quickstart), [Choice](https://docs.typesafe.ai/primitives/choice)
- `[B 0.85]` Costs measured by others: 447 input tokens = $0.000019 for a 3-question ticket; $0.11 per 1,000 requests with 77 options; $0.0248 per 1,000 tickets; $0.021 per 1,000 yes/no judgments. [What is Jev](https://openrouter.ai/blog/insights/what-is-jev/), [Banking77 test](https://openrouter.ai/blog/insights/jev-vs-claude-opus-5-classification/), [Jev vs LLM](https://openrouter.ai/blog/tutorials/jev-vs-llm-when-to-use-each/), [Judge test](https://openrouter.ai/blog/tutorials/jev-vs-llm-as-a-judge/)
- `[A 0.85]` Research bills: 346,009 requests "for under US$10"; 50,000 calls for US$0.83; $0.016 per 1,000 decisions at a mean of 384 input tokens. [Deußer et al.](https://arxiv.org/abs/2609.37647), [Reference audit](https://arxiv.org/abs/2610.36311)
- `[A 0.9]` Billing is prepaid. "Credits" are used up by each input. Bought credits expire at the end of the term or 12 months after purchase, whichever is first. They are not refundable. Auto-refill is optional. Fees are in US dollars and exclude taxes (GST is named). Late fee 1.5% a month. [MCA](https://typesafe.ai/legal/mca)
- `[A 0.85]` Plans: "Pay as you go — Available now" and a Custom Plan (higher rate limits, zero data retention, SSO). [Pricing](https://typesafe.ai/pricing)
- `[A 0.8]` Mismatch inside the vendor site: the pricing page lists "BAA for HIPAA workloads" on the Custom Plan. The enterprise FAQ says "Will you sign a BAA? No. We don't currently support HIPAA compliance". [Pricing](https://typesafe.ai/pricing) contradicted by [Enterprise](https://typesafe.ai/enterprise)
- `[C 0.3]` Vendor headline claims: "193.6x Faster, 444.6x Cheaper" and "About 100x cheaper than a frontier LLM". The launch post admits "we expect that these are on the higher end of real world gains" and "We can't prove it isn't subsidized". The pricing FAQ says "We can serve Jev profitably at our current prices". [Home](https://typesafe.ai/), [Launch post](https://typesafe.ai/blog/introducing-system-one-models-and-jev), [Pricing](https://typesafe.ai/pricing)
- `[B 0.8]` Measured gaps are smaller but still large: 13 times faster and 22 times cheaper than Claude Opus 5 with prompt caching; 5 times cheaper and 10 times faster than a small LLM judge; 6.27 times faster and 55.9 times cheaper than GPT-5.6-Sol. [Banking77 test](https://openrouter.ai/blog/insights/jev-vs-claude-opus-5-classification/), [Judge test](https://openrouter.ai/blog/tutorials/jev-vs-llm-as-a-judge/), [JevVibe](https://arxiv.org/abs/2609.34963)
- `[B 0.7]` Other decision models on OpenRouter are cheaper per token (as of 16 Oct 2026): Perplexity Decider and Inception Mercury Decide at $0.02 per 1M, the latter "with a free variant"; Microsoft-Decision-1 at $0.042; GPT-6 Luna Decisions at $0.10. [What is Jev](https://openrouter.ai/blog/insights/what-is-jev/)
- `[B 0.8]` On OpenRouter the response has a `usage.cost` field with the exact credits charged. [OpenRouter Decisions API](https://openrouter.ai/docs/guides/features/decisions)

### Inferences
- At about 450 tokens a call, one million 3-question calls cost about $19. Cost is driven by state size and criteria text, not by the number of answers.
- Sending only the needed fields in the state saves money and, by the vendor's own advice, also helps accuracy.
- A router or gateway that adds a long system prompt would change the bill; the direct API has no system prompt.

### Gaps
- Free tier, sign-up credits, minimum top-up: NOT FOUND on the pricing page or in the docs. The console needs a login.
- Price of the Custom Plan: NOT FOUND ("contact sales").
- Whether the price is below cost: UNVERIFIED either way. Only the vendor's two statements exist.
- Any promise that the price will hold: NOT FOUND.

## 5. Access: keys, model ids, SDKs, n8n and other integrations, regions, uptime

### Takeaway
A key comes from the TypeSafe console, or you can call Jev through OpenRouter, Vercel AI Gateway or Pydantic AI Gateway. There are official Python and TypeScript SDKs and an official n8n community node. All serving regions are in the US, there is no SLA in the contract, and the status page shows 99.9% over 90 days.

### Cited Findings
- `[A 0.9]` Key: create it at https://console.typesafe.ai/keys. A playground is in the console. The launch post (15 Sep 2026) spoke of a waitlist; the pricing page now says "Available now". [Quickstart](https://docs.typesafe.ai/introduction/quickstart), [Pricing](https://typesafe.ai/pricing)
- `[A 0.9]` Python SDK `typesafe-sdk` (Python 3.10+, sync and async, latest v0.7.6 on 25 Nov 2026). TypeScript SDK `@typesafe-ai/sdk` (Node 22+). `debug` logging does not hide request bodies. [Python SDK](https://docs.typesafe.ai/sdk/python), [JavaScript SDK](https://docs.typesafe.ai/sdk/javascript)
- `[A 0.85]` GitHub org `typesafe-ai` (read through the public GitHub API): `skills` 2,943 stars; `system-one-adapter-python` 409 stars ("Drop-in TypeSafeClient replacement backed by LLM APIs"); `typesafe-sdk-python` 322 stars, last push 25 Nov 2026; `typesafe-sdk-js` 290 stars, last push 9 Dec 2026; `WorkflowEvals` 23 stars (code of the hosted evals); `n8n-nodes-typesafe-ai` 19 stars. All MIT or Apache-2.0. [GitHub org](https://github.com/typesafe-ai)
- `[A 0.85]` **n8n**: an official community node exists, package `@typesafe-ai/n8n-nodes-typesafe-ai`, version 0.10.0, last push 4 Dec 2026, "Tested with n8n 2.40". Two operations: **Evaluate** (adds all answers to the item) and **Route** (one question picks the output; Choice has a Fallback output under a confidence threshold; Noul has an Uncertain output between two thresholds). It takes images from binary data, can be used as a tool by an AI Agent node, has a 5000 ms default timeout and supports Retry On Fail for 429. TypeSafe's own docs pages do not mention n8n. [n8n node README](https://github.com/typesafe-ai/n8n-nodes-typesafe-ai)
- `[C 0.3]` Search results also show third-party n8n nodes (`n8n-nodes-jev-classification`, `n8n-nodes-typesafe-jev`) and a forum post saying Jev was free on n8n Cloud until 10 Oct 2026. These pages were not opened. [n8n forum post](https://community.n8n.io/t/typesafes-jev-is-now-in-n8n-free-on-cloud-via-gateway-credits-until-october-10/317957)
- `[A 0.85]` Framework support in the docs: LangChain (`TypeSafeClassifier`), Pydantic AI (`TypeSafeModel`, model `typesafe:jev-latest`), DSPy, and an agent skill for coding agents. Gateways named: OpenRouter, Vercel AI Gateway, Pydantic AI Gateway. [Integrations](https://docs.typesafe.ai/integrations), [Agent skill](https://docs.typesafe.ai/agent-skill)
- `[B 0.9]` OpenRouter: Jev is not on the chat endpoint. It uses the "Decisions API", `POST https://openrouter.ai/api/alpha/decisions` ("chat completions SDKs will not work with it"). Ids: `typesafe/jev-1.13`, `typesafe/jev-1.14`, `~typesafe/jev-latest`. List decision models with `https://openrouter.ai/api/v1/models?output_modalities=decisions`. Each model has two endpoints, "TypeSafe" and "TypeSafe (ZDR)". "Not currently available through EU in-region routing." [OpenRouter Decisions API](https://openrouter.ai/docs/guides/features/decisions), [OpenRouter Jev 1.14](https://openrouter.ai/typesafe/jev-1.14)
- `[A 0.9]` Regions: the status page lists only `api.typesafe.ai`, `api.us.typesafe.ai`, `api.us-east-1.typesafe.ai` and `api.us-west-2.typesafe.ai`. Enterprise FAQ: "All data is currently processed in the US" and "Can we run Jev in our own VPC or on-premises? No." [Status](https://status.typesafe.ai/), [Enterprise](https://typesafe.ai/enterprise)
- `[A 0.85]` Uptime on the vendor status page: API 99.992% over 30 days, 99.967% over 60, 99.897% over 90. Incidents: 21 Sep (2 min), 23 Sep (12 min), 28 Sep (11 min), 14 Oct (slow for 45 min in us-east-1), 30 Oct ("System overload", degraded 1 h 15 min), 25 Nov (down 3 min, degraded 20 to 29 min). OpenRouter shows 100.00% uptime and 99.99% availability over 3 days. [Status](https://status.typesafe.ai/), [OpenRouter Jev 1.14](https://openrouter.ai/typesafe/jev-1.14)
- `[A 0.9]` SLA: none in the contract. The vendor gives "commercially reasonable efforts to support", the service is "AS IS" and "AS AVAILABLE", and liability is capped at the greater of 12 months of fees and $50. Support is by email, a help site and Discord. [MCA](https://typesafe.ai/legal/mca)

### Inferences
- The lowest-effort path for a workflow tool is the official n8n node or a plain HTTP Request node to `/v1/systemone`.
- OpenRouter gives one bill and a ZDR endpoint, but adds a hop and its own answer fields (`type`, `refusal`, `cost`).
- With US-only serving and no SLA, any step that must answer while a customer waits needs a timeout and a rule-based fallback.
- `system-one-adapter-python` suggests the same questions can be sent to an LLM API as a backup. Not tested here.

### Gaps
- Whether the n8n node is "verified" and installable on n8n Cloud: NOT FOUND. The README only links the community-node install guide.
- An SLA for the Custom Plan: NOT FOUND.
- An India or Asia serving region, or a plan for one: NOT FOUND.
- The Vercel and Pydantic gateway pages were not opened.

## 6. Data handling: retention, training, DPA, where data is processed

### Takeaway
The vendor says it does not train on customer inputs, but it keeps a wide right to derive "telemetry" from them, publishes no fixed retention period, and processes everything in the US under California law. Zero data retention is a custom-plan or OpenRouter-ZDR feature. Nothing addresses India's data law.

### Cited Findings
- `[A 0.8]` No training: "Jev is not trained on customer requests or responses." Privacy policy: "We will not train or fine tune any artificial intelligence or machine learning models on your prompts or other Input" and will not disclose Input "to a third party other than our service providers". [Models](https://docs.typesafe.ai/models), [Privacy policy](https://typesafe.ai/legal/privacy-policy)
- `[A 0.85]` But the contract keeps a perpetual right to use Customer Data "to derive and generate Telemetry" ("technical logs, hashes, summary statistics and classifications, metrics, and learnings"), which TypeSafe "may Process ... without restriction, including to improve the Services". [MCA](https://typesafe.ai/legal/mca)
- `[A 0.85]` Retention: no number of days is published. Privacy policy: "for as long as reasonably necessary". DPA: "retained for as long as necessary taking into account the purpose of the Processing". MCA: TypeSafe is "under no obligation to store or retain Customer Data and may delete Customer Data at any time". [Privacy policy](https://typesafe.ai/legal/privacy-policy), [DPA](https://typesafe.ai/legal/data-processing), [MCA](https://typesafe.ai/legal/mca)
- `[A 0.8]` Zero data retention is "for enterprise customers" or "on request". An opt-in exists to share queries so the vendor can find weak spots ("We will still not train on your queries"). [Legal page](https://docs.typesafe.ai/legal), [Enterprise](https://typesafe.ai/enterprise), [Jev 1.14 post](https://typesafe.ai/blog/jev-1-14)
- `[B 0.8]` On OpenRouter a "TypeSafe (ZDR)" endpoint carried 23.8% of Jev 1.14 tokens and 40.5% of Jev 1.13 tokens on the day read. [OpenRouter Jev 1.14](https://openrouter.ai/typesafe/jev-1.14), [OpenRouter Jev 1.13](https://openrouter.ai/typesafe/jev-1.13)
- `[A 0.9]` DPA (updated 24 Apr 2026, entity "TypeSafe AI, Inc."): the customer is the controller and TypeSafe the processor. 15 days to object to a new subprocessor. Notice of a security incident within 72 hours. One audit per 12 months at the customer's cost. Transfers use EU standard clauses and the UK addendum. India and the DPDP Act are not mentioned. [DPA](https://typesafe.ai/legal/data-processing)
- `[A 0.7]` Subprocessors (read through a fetch tool, because the trust page is drawn by script): Amazon Web Services (USA), Modal (USA), Nebius (USA), CoreWeave (USA), Stripe (USA), Cloudflare, Microsoft Azure and Google Cloud Platform (worldwide). Prompts are "processed, but not stored" on Modal, Nebius and CoreWeave; live request data is "stored and processed" in AWS. [Subprocessors](https://trust.typesafe.ai/subprocessors)
- `[A 0.9]` Place and law: "The Services are hosted in the United States." Data is moved "to the U.S. for storage and processing". The contract is under California law, with San Francisco courts and binding arbitration. [Privacy policy](https://typesafe.ai/legal/privacy-policy), [MCA](https://typesafe.ai/legal/mca)
- `[A 0.8]` Compliance: a SOC 2 Type II report on request through the trust site; no HIPAA support per the enterprise FAQ; no on-premises or VPC option. [Enterprise](https://typesafe.ai/enterprise)
- `[A 0.9]` Duties on the customer: the customer must hold all notices and consents for its Input. The service is not meant for people under 18. [MCA](https://typesafe.ai/legal/mca), [Privacy policy](https://typesafe.ai/legal/privacy-policy)
- `[A 0.9]` A clause that matters for any plan to train a small model on Jev's answers: the customer may not "use the Services or any Output ... to perform model distillation, train a model to imitate the output of the Services, or develop ... a similar or competing product or service". [MCA](https://typesafe.ai/legal/mca)
- `[A 0.6]` Tension: the vendor's docs tell users to feed Jev's probabilities "as features in a downstream classical machine-learning model". The contract does not say where that ends and "imitate the output" begins. [How to build](https://docs.typesafe.ai/concepts/how-to-build-with-system-one) contradicted by [MCA](https://typesafe.ai/legal/mca)

### Inferences
- A customer name, phone number or address sent in the state leaves India and is processed in the US on standard terms. That needs the user's consent path to cover it, and a legal check against the DPDP Act.
- The simple way to cut this risk is to send only what the question needs (the vendor's own advice) and to replace names, phones and exact addresses with tokens before the call.
- "No training" does not mean "no use": telemetry learned from inputs can still improve the vendor's service.

### Gaps
- A fixed retention period for the pay-as-you-go plan: NOT FOUND.
- Any statement on India's DPDP Act or on data residency outside the US: NOT FOUND.
- Whether the distillation clause blocks training an in-house classifier on Jev labels: UNVERIFIED. It needs a legal reading or a written answer from the vendor.
- The SOC 2 report itself was not read (it is given on request).

## 7. When not to use a decision model, failure modes, and how to evaluate

### Takeaway
The vendor itself lists nine weak spots (numbers, dates, multi-step logic, noisy long state, text written to steer it, option order, and more), and independent tests add that crafted or merely noisy input flips confident decisions and that a threshold tuned once does not hold across language, noise or task. The shared advice from vendor, reseller and papers is the same: label your own sample, plot probability against accuracy, pin the model version, and send the unsure band to a person.

### Cited Findings

**The vendor's own list of when not to use it**
- `[A 0.85]` Nine failure modes: (1) it reads questions literally; (2) math and numbers: it does not count reliably and Score values must not be read as exact numbers; (3) date and time comparison: read the parts as Choices and compare in code; (4) indirection, double negatives, multi-hop logic; (5) a large state full of detail that does not matter ("Jev suffers from context rot"); (6) adversarial content: injected instructions or text that argues for its own label "can move the answer"; (7) instructions and criteria that contradict each other; (8) option order ("Jev leans toward the option that comes first"); (9) generation ("Jev is not trained to generate text"). [Model jaggedness](https://docs.typesafe.ai/model-jaggedness)
- `[A 0.85]` Also: do not ask what code can compute; do not hide several judgments in one question; no "System Two tasks". "Some tasks requiring extended reasoning, such as complex mathematics or chess-like planning, may be better suited to large reasoning models." "Jev guarantees the shape of its answers, not that every decision is correct." [Model jaggedness](https://docs.typesafe.ai/model-jaggedness), [Home](https://typesafe.ai/)
- `[A 0.85]` Built-in traps: a Choice always picks an option (add a companion Noul; "In our tests, this works better than an `other`... option"); a Box always returns a box; images and Box are not production-ready; a longer context is slower and less accurate; aliases move, so answers can change on a release. [Companion Noul](https://docs.typesafe.ai/patterns/companion-noul), [Box](https://docs.typesafe.ai/primitives/box), [Models](https://docs.typesafe.ai/models)

**Failure modes measured by others**
- `[A 0.65]` Attacks: on 862 audited questions, twelve black-box attacks flipped 46.3% of Jev's correct decisions (repeat runs flip 0.17%). "A flawed argument without a command flips 77.2%, close to direct prompt injection at 92.0%." At a 0.8 threshold, 23.5% of the decisions still executed were wrong. "Web services should therefore treat TDM inputs as untrusted and should not act on confidence alone." [JevAdvBench](https://arxiv.org/abs/2609.31142)
- `[A 0.6]` Plain typing noise: typos cost Jev only 0.7 to 2.2 points of accuracy, but a 95% threshold tuned on clean text broke in 9 of 12 noisy conditions. A threshold chosen by a point estimate broke its promise in 147 of 190 tests; a statistical lower bound kept it. [Reference audit](https://arxiv.org/abs/2610.36311)
- `[A 0.6]` Stale or multi-step state: Jev finds one record without error up to 20k tokens and 64 options, but accuracy falls to 53 to 80% when the answer depends on sixteen updates of one user. "Given a stale summary of the state, Jev follows it." Its confidence does not flag errors that come from a stale input. [What Can't Jev Decide](https://arxiv.org/abs/2610.24929)
- `[A 0.6]` Weak task types: fine-grained or noisy labels (57.9% on five-way sentiment), low-resource languages, rubric judgments, long inputs that need step-by-step reading (32.2% and 35.0% on two such tasks). In games it "often repeats actions that had no effect". [Deußer et al.](https://arxiv.org/abs/2609.37647)
- `[A 0.6]` Wording: giving Jev another model's policy text cut its accuracy from 86.20% to 82.53%. Reversing option order changed 1.8% of Jev's decisions. [Red Hat test](https://developers.redhat.com/articles/2026/10/02/benchmarking-ai-decision-models-against-traditional-guardrails), [Fast Models, Slow Evidence](https://arxiv.org/abs/2610.02267)

**What the docs say about evaluation**
- `[A 0.85]` "Start with conservative thresholds, test with your own data, and adjust as you observe results." "Test thresholds by plotting confidence against accuracy on your data." "If you do not have labels for a downstream model, use an ensemble of expensive reasoning models to generate them." [Confidence](https://docs.typesafe.ai/confidence), [How to build](https://docs.typesafe.ai/concepts/how-to-build-with-system-one)
- `[A 0.85]` Noul starting bands 0.7 and 0.3; "Avoid fitting thresholds closely to a handful of test cases." For Score: "Choose examples with known expected levels, then test the revised descriptions on separate inputs." [Noul](https://docs.typesafe.ai/primitives/noul), [Score](https://docs.typesafe.ai/primitives/score)
- `[A 0.85]` Log the response `model` field and pin a version. "Test your integration thoroughly before deploying it to many users." [Models](https://docs.typesafe.ai/models), [Model jaggedness](https://docs.typesafe.ai/model-jaggedness)
- `[A 0.9]` The docs do not use the words "golden set" or "shadow run", and give no calibration-check recipe (keyword search over all 149 pages). [Docs index](https://docs.typesafe.ai/llms.txt)
- `[B 0.8]` The reseller gives a recipe: "Label 50 to 100 items ... Compute the agreement with your labels and the Brier score, build a reliability table grouped by probability bin, and pick your threshold from that table." For routing: "a couple of hundred labeled cases should do", and re-check after any change to the criteria. [Judge test](https://openrouter.ai/blog/tutorials/jev-vs-llm-as-a-judge/), [Jev vs LLM](https://openrouter.ai/blog/tutorials/jev-vs-llm-when-to-use-each/)
- `[B 0.8]` When to use what: code for anything code can check; Jev for closed questions with the evidence in the request; an LLM for open rubrics, long step-by-step checks and written reasons; "a person" for a decision that is "consequential and novel". [Judge test](https://openrouter.ai/blog/tutorials/jev-vs-llm-as-a-judge/)
- `[A 0.6]` From papers: choose the threshold with a lower bound, not a point estimate; calibrate on data "like its traffic", in each language and with real noise; re-qualify the threshold in each time window under drift. One paper lists a 14-item evaluation checklist. [Reference audit](https://arxiv.org/abs/2610.36311), [Early Evidence Audit](https://arxiv.org/abs/2609.32160)
- `[C 0.4]` The vendor's own headline evals are weak proof: reference answers are "the average of GPT-6 Astra and Fable 5.1", the workflows were "made by individuals on our model capabilities team, so some bias could exist", and the vendor refuses standard benchmark tables. [Launch post](https://typesafe.ai/blog/introducing-system-one-models-and-jev), [Anti-benchmark post](https://typesafe.ai/blog/antibenchmaxxing)

### Inferences
- Any text a customer, rider or kitchen types is untrusted input. A decision that moves money or blocks a person should not act on a Jev number alone; it needs a code rule beside it and a human path for the unsure band.
- A shadow run fits this tool well even though the docs never name it: answers are cheap, typed and logged with the model version, so they can be compared with the current rule before any switch.
- Distances, minutes, prices and counts belong in code. Jev should get the result of the math, not do the math.
- Keep the state fresh and small. A stale order status in the state will be believed.

### Gaps
- No public test of Jev on food delivery text, addresses, or rider and kitchen messages.
- The 14 checklist items of the audit paper were not read in full (abstract only).
- How Jev 1.14 differs from 1.13 on these failure modes: mostly NOT FOUND; most papers used 1.13.
- No vendor guidance on how often to re-check thresholds after a model release.

## 8. Who is behind TypeSafe, and independent evidence that it works as claimed

### Takeaway
TypeSafe AI, Inc. is a San Francisco company started in 2024 that launched Jev on 15 Sep 2026 and reported a very large funding round three weeks later. Independent tests agree on the speed and cost gains and on accuracy that is good but a few points under frontier LLMs; they do not support the stronger claims of exact calibration or of "100x" savings, and big labs and open copies shipped rival decision models within weeks.

### Cited Findings

**Company**
- `[A 0.85]` TypeSafe AI, Inc., San Francisco. Founders: Diogo Almeida (CEO; the team page says he "co-invented RLHF and InstructGPT"), Sasha Sheng (COO), Erik Gafni (CTO). [Team](https://typesafe.ai/team)
- `[C 0.7]` Started in 2024 by Diogo Almeida, per a news item that cites Bloomberg. [Investing.com](https://www.investing.com/news/stock-market-news/typesafe-ai-raises-870-million-led-by-andreessen-horowitz--bloomberg-93CH-4941303)
- `[A 0.9]` Launch: "After two years in stealth", Jev was announced on 15 Sep 2026. On OpenRouter from 18 Sep 2026. Jev 1.14 on 14 Oct 2026. Named after the economist William Stanley Jevons. [Launch post](https://typesafe.ai/blog/introducing-system-one-models-and-jev), [OpenRouter TypeSafe](https://openrouter.ai/typesafe)
- `[C 0.75]` Funding: the vendor blog (9 Oct 2026) says a Series A "led by Andreessen Horowitz" of "$870 million at a $7.5B valuation, with Martin Casado joining the board". The Bloomberg-sourced item gives the same amount, value and lead, and adds Sequoia Capital. [Series A post](https://typesafe.ai/blog/series-ai), [Investing.com](https://www.investing.com/news/stock-market-news/typesafe-ai-raises-870-million-led-by-andreessen-horowitz--bloomberg-93CH-4941303)
- `[C 0.2]` Adoption claims come only from the company: "Jev is now used by about a third of Fortune 500 companies, according to TypeSafe, which declined to disclose any names", and "passed one million users within a few days". [Investing.com](https://www.investing.com/news/stock-market-news/typesafe-ai-raises-870-million-led-by-andreessen-horowitz--bloomberg-93CH-4941303)

**Usage signals**
- `[B 0.85]` OpenRouter rankings (data through 9 Dec 2026): Jev 1.13 had 931M requests in a week and Jev 1.14 had 828M, ranks 1 and 2 among decision models. TypeSafe had 66.5% of all decision requests in the week of 30 Nov 2026, then Perplexity 19.6% and Liquid 7.2%. [Decision rankings](https://openrouter.ai/rankings/decisions)

**Independent tests that support the claims**
- `[B 0.8]` 3,080 banking messages, 77 intents: Jev 1.13 81.0% against Claude Opus 5 84.4% (gap 3.3 points, 95% interval 2.3 to 4.4), 13 times faster, 1/22 of the cost. Routing answers under 0.90 confidence to Opus gave 84.0% at $0.69 per 1,000. Both stayed under the "low 90s" of fine-tuned encoders. [Banking77 test](https://openrouter.ai/blog/insights/jev-vs-claude-opus-5-classification/)
- `[B 0.5]` 60 support tickets: Jev 59 of 60 on intent and 60 of 60 on escalation. 40 messages for prompt injection: 40 of 40. Small sets. [Jev vs LLM](https://openrouter.ai/blog/tutorials/jev-vs-llm-when-to-use-each/)
- `[A 0.7]` 37 datasets, 346,009 requests, Jev 1.13: 95 to 99% on easy sentiment, science and commonsense sets; 79.7% on Banking77 and 89.5% with 151 options; better than an open 27B LLM on 27 of 37 sets. One odd result: very high scores on math-heavy exam questions, where the authors could not rule out memorized question-answer pairs. [Deußer et al.](https://arxiv.org/abs/2609.37647)
- `[A 0.65]` 499,500 police crash reports screened and 195,857 coded with 27 questions: F1 0.908 against 2,416 blind human labels; one frontier LLM was 0.059 better. "Calibration varies by model rather than by paradigm, so each model must be audited." Rescaling on labels cut calibration error by 3.3 times. [Crash narratives](https://arxiv.org/abs/2609.24052)
- `[C 0.5]` First-hand company posts. Hightouch: decision models were "up to 90× cheaper and more than 10× faster" but "trail Opus accuracy by about 6 percentage points on harder benchmarks"; Jev plus Opus got near Opus accuracy at over 4 times lower cost. Sardine (a partner): on one fraud ring Jev caught 27 of 29 bad payments, rules 26, Claude Sonnet 18. MotherDuck (a partner): 100,000 rows in 40 seconds for fifty cents against $37. [Hightouch](https://hightouch.com/blog/llm-judges-identity-resolution), [Sardine](https://www.sardine.ai/blog/typesafe-ai-jev-fraud-detection), [MotherDuck](https://motherduck.com/blog/motherduck-supports-jev/)
- `[C 0.3]` Vendor case study, Jack & Jill: cost per 1,000 candidates $0.755 to $0.092; winners kept 93.9% to 94.6%, "not statistically significant". Mismatch inside it: the CEO quote says "~half a million dollars last week", the text says $265K a year now and $500K projected. [Case study](https://typesafe.ai/blog/jack-jill-jev-case-study)

**The opposite view (searched for on purpose)**
- `[A 0.65]` Red Hat engineers, English only, two guardrail benchmarks: Jev 1.13 was 86.35% on prompt injection (4th of 9; a small DeBERTa classifier got 89.01%) and 86.20% on content safety (1st of 9). Their conclusion: "we did not find that decision models produced faster, cheaper, or higher-quality answers compared with LLM-as-a-judge." They measured no costs and no calibration. [Red Hat test](https://developers.redhat.com/articles/2026/10/02/benchmarking-ai-decision-models-against-traditional-guardrails)
- `[A 0.6]` A review of the first 28 papers: "the typed readout itself has not shown an independent accuracy advantage over comparable label-probability readouts. Jev's clearest gains are in latency and cost, while accuracy gaps remain on harder tasks." [Early Evidence Audit](https://arxiv.org/abs/2609.32160)
- `[A 0.6]` With enough labels a small local model wins: a 322M-parameter open model fine-tuned on 4,000 labels matched Jev (0.947) and on 11,274 labels beat it (0.973), at 12 ms on a CPU with no data leaving the machine. It needed 250 to 8,000 labels in four other domains and failed on one. Without labels it was 21 points behind Jev. [Reference audit](https://arxiv.org/abs/2610.36311)
- `[B 0.9]` Artificial Analysis ranks Jev 1.14 at 17 of 28 decision models, under the median. [Artificial Analysis](https://artificialanalysis.ai/decision-models/jev-1-14)
- `[B 0.8]` Rivals arrived fast. OpenRouter lists decision models from OpenAI, Google, Microsoft, Perplexity, Liquid, Cloudflare, Inception and Upstage. Open copies drew large Hacker News threads within two weeks (titles only, not read). [Decision rankings](https://openrouter.ai/rankings/decisions), [What is Jev](https://openrouter.ai/blog/insights/what-is-jev/), [HN search](https://hn.algolia.com/api/v1/search?query=Jev&tags=story)
- `[C 0.4]` Forum comments under the launch post: "It does absolutely hallucinate - and seems to me that the claim is largely misleading"; "while the model can't hallucinate, it can still be wrong"; "We already had encoder models that skipped text generation". These are opinions, not tests. [HN thread](https://news.ycombinator.com/item?id=49717558)

### Inferences
- The fair summary for a planner (confidence 0.75): Jev is a fast, cheap, general zero-shot classifier and scorer that needs no labels to start. It is a few points under the best LLMs on hard tasks. Its numbers are good for ordering and for bands, not for exact odds.
- The paper that fine-tuned a small local model points to a path: use a hosted decision model while there are no labels, log every decision, and test a local fine-tuned model once a few thousand labels exist. The contract clause on distillation (question 6) must be cleared first if Jev's own answers are the labels.
- Vendor risk is real: the company is three months past launch, one model family, US only, no SLA, with strong rivals at equal or lower prices. A design that keeps questions in a neutral format can switch models.
- The funding and usage numbers show demand, not accuracy.

### Gaps
- No book (tier K) and no named-person, first-hand post with full evidence (tier P) was found. The first-hand posts are company blogs (tier C).
- The Bloomberg article itself was not opened; the facts come from a news item that cites it. That news item and the Red Hat page were read through a fetch tool that summarises pages, so their numbers are UNVERIFIED against the raw page.
- No independent audit of the "third of the Fortune 500" claim exists.
- The training method "RLCD" is unpublished; no paper by the vendor was found.
- Hacker News threads on open copies, the Wall Street Journal piece on copycats and the Vercel comparison pages were seen by title only.
- Rival decision models were not researched here; only their names, prices and ranks are noted.
