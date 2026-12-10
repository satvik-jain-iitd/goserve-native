# Small free models on one 4-core ARM CPU server, checked on 10 Dec 2026

Every page was read on 10 Dec 2026. Tags: A (maker's own page or paper), B (real data from a seller), C (blog or list), P (named person, first hand), S (the owner's own runs), then confidence 0 to 1. "Calc" means I worked it out from cited numbers. Rate used: Rs 92.71 per US dollar (from `decision_api_prices.md`). No source measured anything on a 4-core Ampere box. Every speed below is from another machine.

## Summary table

|Job|Best free local option|Runs on this box|Evidence|Hosted fallback and price|
|---|---|---|---|---|
|(a) Forecasts|"Same slot last week", then LightGBM or XGBoost|Yes|A 0.85 (M5); box speed not measured|None needed|
|(b) Text labels|Rules first, then a tuned multilingual encoder (mmBERT-small 140M or base 307M, MuRIL)|Yes, speed UNVERIFIED|A 0.7 for quality; CPU ms NOT FOUND|Decision API, about Rs 0.4 to 2 per 1,000 calls (earlier notes)|
|(c) Speech to text|whisper.cpp base or small; IndicConformer 600M|Slow (small is about half of real time on a like chip)|P 0.6 speed; Hindi WER for small Whisper NOT FOUND|Sarvam Rs 0.49 a minute; Groq Whisper turbo $0.04 an hour|
|(c) Text to speech|Piper Hindi voice|Yes (about 10x real time on a like chip, English voice)|P 0.6|Sarvam Bulbul Rs 2 per 1,000 characters|
|(d) Photo check|Small classifier (MobileNet or EfficientNet-lite) trained on own photos|Yes, speed NOT FOUND|C 0.4|Gemini 2.5 Flash-Lite $0.10 per 1M input (earlier notes)|
|(e) Daily summary|Code template; else a 1B to 3B writer at night|Slow (3B: about 5 tokens a second on a Pi 5)|P 0.7|OpenRouter free model, 1 call a day|
|(f) Training|Kaggle or Colab T4|Not on the box|S 0.9 (12 minutes, own run)|Free|

## (a) Forecasts from tables

### Takeaway
Tree models and simple baselines are the standard, and no LLM is needed. Small foundation models beat "same slot last time" on public benchmarks by about 17 to 27 percent, but that is not proven on a tiny food business.

### Cited Findings
- `[A 0.85]` M5: the winner was an equal-weight mix of LightGBM models. Nearly all top-50 entries used LightGBM. — [KU Leuven paper](https://lirias.kuleuven.be/retrieve/636194), [M5 organisers](https://statmodeling.stat.columbia.edu/wp-content/uploads/2021/10/M5_accuracy_competition.pdf) (both via search summary, not opened in full)
- `[A 0.75]` Sparse retail data, 46,841 daily series, 99.98% with zero-sale days: XGBoost RMSE 4.833, LightGBM 4.847, TFT 7.773, NHiTS 12.764, N-BEATS 13.629. Trees trained in 14.5 and 35.6 minutes in total; neural models took 146 to 4,425 minutes per epoch. — [arXiv 2506.05941](https://arxiv.org/html/2506.05941v2)
- `[A 0.7]` GIFT-Eval scores each model against seasonal naive (0%). Chronos-2 skill 26.5%, TimesFM-2.5 23.3%, Moirai-2.0 19.8%. The Chronos-2 authors admit part overlap of training data with the benchmark. — [arXiv 2510.15821](https://arxiv.org/pdf/2510.15821)
- `[A 0.7]` On 25 datasets, error against seasonal naive (lower is better): Chronos-Bolt-Base 0.791, Chronos-T5-Small 0.830, TimesFM 0.879. TimesFM v1 is flagged for test-data leakage. — [arXiv 2605.07222](https://arxiv.org/pdf/2605.07222)
- `[A 0.9]` Chronos-Bolt sizes: tiny 9M, mini 21M, small 48M, base 205M parameters. Apache-2.0. It runs with `device_map="cpu"`. "Up to 250 times faster" than old Chronos. CPU speed: NOT SHOWN. — [model card](https://huggingface.co/amazon/chronos-bolt-tiny)
- `[A 0.6]` A Chronos author said Nixtla's test "was biased towards short, low-frequency time series". A plain mix of ETS, CES, ARIMA and Theta beat the smaller Chronos sizes on MASE in Chronos's own paper. — [arXiv 2501.10216](https://arxiv.org/pdf/2501.10216)

### Inferences
- Order to try: same slot last week, then LightGBM with lag and calendar columns, then Chronos-Bolt tiny (9M) as a zero-shot check. Keep whichever wins on the last 4 weeks.

### Gaps
- How much history a tree model needs to beat "same slot last week": NOT FOUND. One simulation study says global LightGBM "stays competitive" on short series, with no break point. — [arXiv 2012.12485](https://pdf.arxiv.org/pdf/2012.12485) (search summary)
- LightGBM, statsforecast and Chronos-Bolt speed on 4 ARM cores: NOT FOUND. Monash results: not read.

## (b) Labels and yes/no on short text

### Takeaway
Roman-script Hinglish is the hard part. Models trained on Hinglish or on transliterated Hindi have real evidence; plain mBERT nearly fails on it. No source gives CPU latency for any of these on ARM.

### Cited Findings

|Option|Parameters|Licence|Hinglish (Roman) evidence|Tag|
|---|---|---|---|---|
|mmBERT-small / base|140M / 307M|MIT|None on the card. 1,800+ languages. Speed: "significantly faster", no number|A 0.9 — [card](https://huggingface.co/jhu-clsp/mmBERT-small)|
|MuRIL base|NOT SHOWN ("BERT base")|Apache-2.0|Yes. Trained on 17 Indian languages "and their transliterated counterparts"|A 0.85 — [card](https://huggingface.co/google/muril-base-cased)|
|IndicBERT v2|278M|MIT|Not stated. 23 Indic languages plus English|A 0.85 — [card](https://huggingface.co/ai4bharat/IndicBERTv2-MLM-only)|
|XLM-R base|0.3B|MIT|Not stated on the card. 100 languages|A 0.85 — [card](https://huggingface.co/FacebookAI/xlm-roberta-base)|
|HingBERT family|not read|not read|Yes. Pre-trained on 52.9M Roman Hinglish sentences|A 0.8 — [arXiv 2204.08398](https://arxiv.org/pdf/2204.08398)|
|SetFit|any sentence encoder|not read|None. "8 labeled examples per class"; "competitive with fine-tuning RoBERTa Large on the full training set of 3k examples" (English)|A 0.6 — [repo](https://github.com/huggingface/setfit)|
|GLiClass|NOT SHOWN|Apache-2.0|None. Hindi not named. "approximately 10 times faster" than cross-encoders, no hardware|A 0.5 — [repo](https://github.com/Knowledgator/GLiClass)|
|Gemma 3 270M|270M (170M embeddings, 100M transformer)|not read|None. About 240 MB at 4-bit. Built "for task-specific fine-tuning"|A 0.8 — [Google](https://developers.googleblog.com/en/introducing-gemma-3-270m/), [Gemma docs](https://ai.google.dev/gemma/docs/core)|
|Gemma 3 1B|1B|not read|None. AA marks it deprecated, Intelligence Index "N/A", IFBench 19.9%|B 0.8 — [AA](https://artificialanalysis.ai/models/gemma-3-1b)|

- `[A 0.85]` Transliterated Hindi, mBERT against MuRIL: XNLI accuracy 39.6 against 68.24; PANX F1 25.46 against 69.75. On Devanagari Hindi XNLI: 60.52 against 70.66. — [MuRIL card](https://huggingface.co/google/muril-base-cased)
- `[A 0.8]` GLUECoS sentiment in Roman script, F1 after fine-tuning on 10,080 sentences: mBERT 58.42, BERT 59.16, XLM-R 61.57, HingBERT 63.72, HingRoBERTa 66.43. Language ID: 96%. — [arXiv 2204.08398](https://arxiv.org/pdf/2204.08398), Table 4 (read from the PDF)
- `[A 0.6]` Hinglish sarcasm: a fine-tuned DistilBERT beat four LLMs by "over 20 percentage points" in zero-shot and few-shot. — [arXiv 2602.21933](https://arxiv.org/abs/2602.21933) (search summary)
- `[A 0.6]` Hinglish political sentiment: a large LLM (Llama 3.3) reached 90.85% zero-shot; a fine-tuned XLM-R used 29,000 training sentences. — [ACL 2026](https://aclanthology.org/2026.politicalnlp-1.24/) (search summary)
- `[S 0.9]` The owner's own run: an English-base model scored 0.12 on Devanagari against 0.79 on Latin script. So ModernBERT (English) is out. (`goserve_prior_ai_decisions.md`)

### Inferences
- Even the best tuned encoder gets about 66 F1 on 3-class Hinglish tweet sentiment. Expect noisy labels, not 95%.
- Labelled examples needed: 8 per class with SetFit is an English claim; the Hinglish papers used 10,000 to 29,000. The owner's 3,600 synthetic rows gave 0.84 to 0.90. Plan for a few thousand real rows.
- A 1B generative model has no Hinglish evidence and scores low on following instructions. An encoder is the safer first pick.

### Gaps
- CPU latency for a 50 to 100 token input on ARM, any encoder: NOT FOUND. AWS has a Graviton script but shows no numbers. — [AWS](https://aws.github.io/graviton/machinelearning/onnx.html)
- mmBERT on Hinglish, LinCE, IndicGLUE, fastText baselines, multilingual-e5-small (card did not load), Qwen, SmolLM and Phi mini sizes: NOT FOUND or not read.

## (c) Speech in a noisy kitchen

### Takeaway
Local speech to text works but is slow and unproven for Hindi at small sizes. Hosted Hindi speech is cheap (Rs 4 to 30 an hour). Sarvam is the only vendor whose page names Hinglish, noise and phone audio.

### Cited Findings
- `[P 0.6]` whisper.cpp on an RK3588 board (4 fast and 4 slow ARM cores), 5 minutes of English audio. With 4 threads: tiny 32.6 s, base 63.6 s, small 162.2 s, medium 491.8 s. That is a real-time factor of 0.11, 0.21, 0.54 and 1.64 (calc). RAM at 8 threads: 299 MB, 410 MB, 889 MB, 2.14 GB. — [Turing Pi](https://turingpi.com/whisper-cpp-piper-tts-arm64-turing-pi-rk3588/) (sells the board)
- `[P 0.6]` Piper on the same board: medium voice 0.58 s for 4.9 s of speech (factor 0.12); high voice factor 0.65. English voices. — same page
- `[C 0.5]` Piper has Hindi voices (`hi_IN` pratham and rohan, medium). — [community card](https://huggingface.co/pronoobie/piper-voices-hindi)
- `[A 0.8]` IndicConformer: 600M, MIT, 22 Indian languages, ONNX. Hindi WER 13.2 on the Vaani benchmark. Speed and code-mixing: NOT SHOWN. — [AI4Bharat card](https://huggingface.co/ai4bharat/indic-conformer-600m-multilingual)
- `[A 0.8]` IndicWhisper: Hindi average WER 13.6 on Vistaar; Google 23.9 and Azure 20 (2023). — [Vistaar paper](https://arxiv.org/pdf/2305.15386) (search summary)
- `[B 0.6]` On a harder Hindi set (36 hours, with noise): a tuned Whisper medium 15.73, Vaani large-v3 21.05, IndicWhisper 25.01, a tuned Whisper small 38.74. Untuned Whisper "sometimes" goes over 100% on Hindi. — [Adalat AI](https://huggingface.co/blog/adalat-ai/vividh-benchmark) (builds court speech tools)
- `[A 0.7]` In noise, Hindi WER "degrades at low SNRs"; with other people talking, "Whisper-based models demonstrate greater robustness than Conformer-based models". No numbers in the text. — [arXiv 2606.09335](https://arxiv.org/html/2606.09335)
- `[A 0.85]` Moonshine tiny (27M) and base (61M) are English only. No Hindi model. — [Moonshine](https://huggingface.co/UsefulSensors/moonshine-tiny) (search summary)

Hosted speech to text:

|Vendor|Price|Rs an hour (calc)|Free|Hindi and Hinglish|Source|
|---|---|---|---|---|---|
|Sarvam (Saaras v4)|Rs 0.49 a minute, per second|29.4|Rs 100, never expires|"Handles mid-sentence switching between Hindi and English"; 8 kHz, noise|A 0.85 — [prices](https://docs.sarvam.ai/api-reference-docs/pricing.md), [Hindi page](https://www.sarvam.ai/apis/speech-to-text/hindi)|
|Groq Whisper large-v3-turbo|$0.04 an hour; 10 s minimum per request|3.7|free plan, audio limits NOT SHOWN|"Multilingual"; Hindi not named|A 0.85 — [Groq](https://console.groq.com/docs/speech-to-text)|
|Groq Whisper large-v3|$0.111 an hour|10.3|same|same|same|
|OpenAI gpt-4o-mini-transcribe|$0.003 a minute|16.7|none shown|not shown|A 0.85 — [OpenAI](https://developers.openai.com/api/docs/pricing)|
|Deepgram Nova-3 multilingual|$0.0052 a minute|28.9|$200 credit, no expiry|Hindi not named on the price page|A 0.8 — [Deepgram](https://deepgram.com/pricing)|
|AssemblyAI Universal-2|$0.15 an hour|13.9|$50 credit|Hindi not named|A 0.8 — [AssemblyAI](https://www.assemblyai.com/pricing)|
|Bhashini|free to register|0|yes|22 languages; "for proof of concept purposes only" by one report|C 0.4 — [article](https://ecorpit.com/ecorpit-indic-language-app-localization-service-india-2026/)|

- `[A 0.85]` Sarvam text to speech: Bulbul v4 Flash Rs 2.00 per 1,000 characters. — [Sarvam](https://docs.sarvam.ai/api-reference-docs/pricing.md)

### Inferences
- A 10-second kitchen clip on Whisper small would take about 5 seconds on 4 like cores, with all 4 cores busy (calc). The database waits in that time.
- A short clip on Groq is billed as 10 seconds: about Rs 0.01 a clip (calc). Sarvam's Rs 100 covers about 204 minutes (calc).
- Whisper small on noisy Hindi without tuning is a risk: the only number found (38.74, tuned at a low rate) is poor.

### Gaps
- Whisper tiny, base, small and turbo Hindi WER, untuned: NOT FOUND. Vosk Hindi, Kokoro Hindi, AI4Bharat Indic TTS on CPU, faster-whisper on ARM, Google prices (page did not load): NOT FOUND.

## (d) Photo check at handover

### Takeaway
A small classifier trained on the business's own photos is the cheap local path, but I found no measured CPU speed for it. YOLO from Ultralytics needs a paid licence for a closed business app.

### Cited Findings
- `[A 0.9]` "All Ultralytics YOLO trained models fall under the AGPL-3.0 License." Use in a SaaS or API means "publicly releasing the complete corresponding source code for the entire derivative work", or buying an Enterprise licence (price by quote). — [Ultralytics](https://www.ultralytics.com/license) (sells that licence)
- `[P 0.6]` Small vision-language models on an RK3588, on its NPU chip, not the CPU: SmolVLM2-256M 0.5 GB RAM and 54 tokens a second; SmolVLM2-500M 0.8 GB and 31; InternVL3-1B 1.3 GB and 30; Qwen3-2B 3.1 GB and 11.5. — [Q-engineering](https://huggingface.co/Qengineering/smolvlm2-256m-rk3588)
- `[C 0.3]` Photos needed: "150 to 500 images per class" for a small CNN with transfer learning. A blog rule, no dataset. — [TechNetExperts](https://www.technetexperts.com/minimum-images-transfer-learning/)
- `[A 0.9]` Hosted: Gemini 2.5 Flash-Lite $0.10 per 1M input tokens; Gemini Decision 1 takes images and has a free tier of 10,000 requests a day, but the free tier trains on inputs. — `decision_api_prices.md`

### Inferences
- "Is there a sealed bag" is a yes/no classifier job. "Count the boxes" is harder: it needs a detector or a vision-language model. Start with the yes/no.
- With no ARM CPU numbers, one third of the NPU speeds above is a worst-case guess (SmolVLM2-256M about 18 tokens a second), not a finding.

### Gaps
- MobileNet, EfficientNet-lite, SigLIP, CLIP, moondream, Florence-2, PaliGemma on a CPU: NOT FOUND. Non-AGPL detectors: not researched. Image token count per photo on hosted models: not read.

## (e) Five-line daily summary

### Takeaway
A code template can write five lines from a table with no model. If a model is wanted, one call a day fits any free hosted tier; a local 1B to 3B writer works only as a slow night job.

### Cited Findings
- `[P 0.7]` Llama 3.2 3B, CPU only: Raspberry Pi 5 (4 cores) 4.61 to 4.88 tokens a second; a 192-core AmpereOne 23.52. — [Jeff Geerling's benchmarks](https://github.com/geerlingguy/ai-benchmarks)
- `[A 0.7]` Llama 3.2 1B, 4-bit, ONNX Runtime on AWS Graviton4: 54.66 tokens a second, first token 452 ms, peak RAM 1,248 MB; unquantized 13.63 tokens a second and 4,869 MB. MMLU fell 2.19 points. Thread count NOT STATED. — [Arm](https://developer.arm.com/ai/models/hugging-face/Arm/llama-3-2-1b-instruct-onnx-genai-int4-kquantlast-emb-int8-graviton-g4/llama-3.2-1b-instruct-int4-onnx) (sells ARM)
- `[C 0.3]` "15-25" tokens a second for a 3B model on the free 4-core Oracle ARM box. No method shown; it is 3 to 5 times the Pi 5 measurement. — [DEV post](https://dev.to/akdevcraft/0-personal-agentic-ai-assistant-running-local-llm-part-3-4k2l)
- `[B 0.85]` Gemma 4 E2B (April 2026): 5.1B total parameters, 2.3B active, Apache 2.0, 128k context, no hosted API. AA speed and index: not listed. — [AA](https://artificialanalysis.ai/models/gemma-4-e2b)
- `[B 0.9]` Free on OpenRouter today (live list): `liquid/lfm-3-1.7b:free`, `google/gemma-4-26b-a4b-it:free`, `google/gemma-4-31b-it:free`, `meta/muse-ember-1.1:free`, four `nvidia/nemotron` models, `recursive/flint-v1.1:free`. — [OpenRouter API](https://openrouter.ai/api/v1/models)

### Inferences
- Five lines is about 120 tokens. At the Pi 5 speed a 3B model needs about 25 seconds (calc). Fine at night, not while orders run.
- One call a day is far inside the free limit of 50 a day (earlier notes).
- Gemma 4 E2B has 5.1B total parameters. That is over the owner's 4B rule by file size. Test before planning on it.

### Gaps
- Any 1B to 4B model measured on a 4-core Ampere A1: NOT FOUND. Hindi writing quality of 1B models: NOT FOUND.

## (f) Free training

### Takeaway
Colab does not publish its free limits. Kaggle's official page did not load, so its numbers here are second hand. The owner's own run is the best timing fact.

### Cited Findings
- `[A 0.9]` Colab free: "notebooks can run for at most 12 hours, depending on availability and your usage patterns". "Colab does not publish these limits." GPU types "vary over time". — [Colab FAQ](https://research.google.com/colaboratory/faq.html)
- `[C 0.5]` Kaggle: about 30 GPU hours a week (one user saw 30 to 41), two T4s or one P100, 12-hour sessions, reset on Saturday. Kaggle's docs do not state the weekly number. — [gpuperhour](https://gpuperhour.com/blog/free-cloud-gpus-and-credits), [aiagentskit](https://aiagentskit.com/blog/google-colab-vs-kaggle-notebooks-free-gpu/) (search summary)
- `[S 0.9]` A 395M encoder, 3,600 short rows, 4 epochs: "about 12 minutes on one free T4". (`goserve_prior_ai_decisions.md`)

### Gaps
- Kaggle's own numbers, internet and storage limits: NOT FOUND (page is script-only). Check the quota shown in the account.

## (g) Fitting it on one box

### Takeaway
RAM is not the limit; the 4 shared cores are. Sources give memory numbers but no test of models running next to a database.

### Cited Findings
- `[A 0.85]` ONNX Runtime: "it is recommended to use dynamic quantization for RNNs and transformer-based models". ARM chips with dot-product instructions "can get better performance in general". "Quantization is not a loss-less transformation." No speed numbers. — [ONNX Runtime](https://onnxruntime.ai/docs/performance/model-optimizations/quantization.html)
- `[A 0.7]` 4-bit cut RAM from 4,869 MB to 1,248 MB and made a 1B model 4 times faster on ARM. — [Arm](https://developer.arm.com/ai/models/hugging-face/Arm/llama-3-2-1b-instruct-onnx-genai-int4-kquantlast-emb-int8-graviton-g4/llama-3.2-1b-instruct-int4-onnx)
- `[P 0.6]` whisper.cpp gains little past 4 threads: 8.5% to 23.7% from 4 to 8. — [Turing Pi](https://turingpi.com/whisper-cpp-piper-tts-arm64-turing-pi-rk3588/)

### Inferences
- Whisper small plus a 4-bit 1B writer need about 2.1 GB of RAM (calc). It fits in 22 GB.
- Give live models 1 or 2 threads. Run heavy jobs (summary, forecasts, batch speech) at night.

### Gaps
- llama.cpp thread settings, and any test of a model beside Postgres on 4 cores: NOT FOUND.

## (h) The opposite view

### Takeaway
Both sides have only blog-level evidence. For this business local hardware is already paid for, so the real cost of local is the owner's time and the shared cores, not money.

### Cited Findings
- `[C 0.4]` Against local: teams "underestimate the true cost of self-hosted inference by 3-5x"; engineering time is the biggest hidden cost. — [Azumo](https://azumo.com/artificial-intelligence/ai-insights/self-hosting-llms-cost) (sells AI services)
- `[C 0.4]` Self-hosting wins on cost only at "50M+ tokens/day". — [Telnyx](https://telnyx.com/resources/why-self-hosting-llms-fails) (sells hosted AI)
- `[A 0.9]` Against hosted: Groq shut down `llama-3.1-8b-instant` on 16 Aug 2026; Parallel's free tier lasted 7 days; no vendor names India as a processing place; Google's free tier trains on inputs. — `decision_api_prices.md`
- `[A 0.8]` Against small local models on quality: Gemma 3 1B scores 19.9% on instruction following and is already "deprecated". — [AA](https://artificialanalysis.ai/models/gemma-3-1b)

### Inferences
- The owner's own estimate is $10 to $20 a month for hosted decisions. Money does not decide this; control and uptime do.

### Gaps
- No study of small teams was found. All cost claims are from sellers or lone blogs.

## What each source sells
- Arm, Turing Pi, Q-engineering: ARM chips and boards. Trust the method, expect the best case.
- Sarvam, Groq, Deepgram, AssemblyAI, OpenAI: hosted speech. Trust the price, not the accuracy claims.
- Ultralytics: the Enterprise licence. Its reading of AGPL is the strict one.
