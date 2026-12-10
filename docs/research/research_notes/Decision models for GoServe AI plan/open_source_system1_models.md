# Open-source "System 1" decision models: Kev, Laya and the open alternatives

How to read these notes:

- Every page named here was read on 10 Dec 2026.
- Tier tags: **A** = primary source (the repo, the model card, the paper, the API). **B** = big data run by a seller. **C** = blog, vendor page or tertiary page. **P** = a named person's own first-hand report with numbers.
- `conf` = confidence from 0 to 1 that the line is true as written.
- "Author-reported" means the maker measured it. Nobody else checked it unless the line says so.
- A "decision model" here answers three kinds of question in one pass: `choice` (pick one option), `score` (pick a level) and `noul` (yes or no, as a probability). It writes no text.
- The target machine is a 4-core ARM CPU server with 24 GB RAM and no GPU. No source measured any of these models on that exact machine. Each speed below names the machine it came from.

## 1. Do the two repositories exist exactly as written? Are the three numbers in the requester's notes about `convaiinnovations/laya` right?

### Takeaway

Both repositories exist, and so does the Hugging Face model. Of the three numbers, "ModernBERT / mmBERT" is right but means two separate checkpoints, "395M" is only one backbone (the real models are 421M and 322M), and "33 ms" is a GPU number (the same model takes about 193 ms on a 4-core x86 server CPU).

### Cited Findings

#### The two repositories

- `https://github.com/jaredpalmer/kev` exists exactly as written. It is public and not archived. Licence Apache-2.0. Created 17 Sep 2026. Last push 10 Dec 2026. Its description: "Jev-like family of decision models built on top of Qwen3.5/3.8 you can train and run on your own". (Tier A, conf 0.98) — [GitHub API: jaredpalmer/kev](https://api.github.com/repos/jaredpalmer/kev)
- "Kev" is not a typing mistake for "Jev". Kev is an open family that copies the design of the hosted Jev model. Its API has the same shape as the TypeSafe System One API. The README says "No Jev outputs were used for training." (Tier A, conf 0.95) — [Kev README](https://github.com/jaredpalmer/kev/blob/main/README.md)
- `https://github.com/nandhakishorm/laya` exists. The real spelling is `NandhaKishorM/laya`. GitHub ignores upper and lower case, so the link as written opens the same repo. It is public and not archived. Licence Apache-2.0. Created 18 Sep 2026. Last push 9 Dec 2026. Its description: "Non-autoregressive System 1 decision engine. Typed choice, score and yes/no decisions over any text in a single forward pass, in 100+ languages, with a router that picks the right checkpoint per request." (Tier A, conf 0.98) — [GitHub API: NandhaKishorM/laya](https://api.github.com/repos/NandhaKishorM/laya)

#### The Hugging Face model

- `convaiinnovations/laya` exists. Created 18 Sep 2026. Last change 2 Dec 2026. Licence Apache-2.0. Not gated. 18,820 downloads and 5,894 likes. Task tag: text-classification. (Tier A, conf 0.98) — [Hugging Face API: convaiinnovations/laya](https://huggingface.co/api/models/convaiinnovations/laya)
- The same maker ships two more checkpoints: `convaiinnovations/laya-multilingual` and `convaiinnovations/laya-typed-decisions`. (Tier A, conf 0.98) — [Laya model card](https://huggingface.co/convaiinnovations/laya)

#### Number 1: "395M parameters" is NOT the size of the model

- Hugging Face counts 421,293,830 parameters in the root (English) checkpoint. (Tier A, conf 0.97) — [Hugging Face API: convaiinnovations/laya](https://huggingface.co/api/models/convaiinnovations/laya)
- Hugging Face counts 321,908,998 parameters in `laya-multilingual`. (Tier A, conf 0.97) — [Hugging Face API: laya-multilingual](https://huggingface.co/api/models/convaiinnovations/laya-multilingual)
- 395M is the backbone alone. The card says: "Backbone: ModernBERT-large (395M, bidirectional, fully fine-tuned) + a decision head trained from scratch: 2 transformer layers, an option-marker scorer, and an act/escalate head. 421M total. (Multilingual uses mmBERT-base, 22 layers, 256k vocab, 322M total)". (Tier A, conf 0.97) — [Laya model card](https://huggingface.co/convaiinnovations/laya)
- `answerdotai/ModernBERT-large` alone has 395,881,664 parameters. (Tier A, conf 0.98) — [Hugging Face API: ModernBERT-large](https://huggingface.co/api/models/answerdotai/ModernBERT-large)

#### Number 2: "ModernBERT / mmBERT" is right, but these are two different checkpoints

- The root (English) config names the encoder `answerdotai/ModernBERT-large`, with `max_len` 512 and `head_max_len` 192. (Tier A, conf 0.97) — [rl_agent_config.json](https://huggingface.co/convaiinnovations/laya/raw/main/rl_agent_config.json)
- The multilingual config names the encoder `jhu-clsp/mmBERT-base`, with `max_len` 1024 and `head_max_len` 256. (Tier A, conf 0.97) — [multilingual/rl_agent_config.json](https://huggingface.co/convaiinnovations/laya/raw/main/multilingual/rl_agent_config.json)

#### Number 3: "about 33 ms" is right only on a GPU

- 32.8 ms is `laya-multilingual`, one question, on a Tesla T4 GPU. The English checkpoint takes 39.5 ms on the same GPU. Author-reported. (Tier A, conf 0.9) — [Laya BENCHMARKS.md](https://github.com/NandhaKishorM/laya/blob/main/BENCHMARKS.md)
- An independent paper measured close numbers on a Colab L4 GPU: Laya multilingual median 32 ms (p95 38 ms), Laya English median 60 ms (p95 80 ms). (Tier A, independent preprint, conf 0.85) — [arXiv 2610.00346](https://arxiv.org/abs/2610.00346)
- On a CPU the same model is much slower. On an AWS `m7a.xlarge` (AMD EPYC 9R14, 4 physical cores, 16 GiB, 4 threads, fp32) one question takes 193 ms on `multilingual` and 580 ms on `english`. Author-reported. (Tier A, conf 0.8) — [Laya BENCHMARKS.md](https://github.com/NandhaKishorM/laya/blob/main/BENCHMARKS.md)

#### Other builds with the same names

- The llama.cpp project merged a `/v1/systemone` server API on 2 Oct 2026. The pull request title names the models it serves: "llama, server: add /v1/systemone API (models: laya, julia-1, lev, openjev, kev)". (Tier A, conf 0.95) — [llama.cpp PR 29818](https://github.com/ggml-org/llama.cpp/pull/29818)
- The llama.cpp organisation hosts ready GGUF files for both models: `ggml-org/Laya-GGUF` (English checkpoint, Q8_0 file 449 MB) and `ggml-org/Kev-0.8B-GGUF` (Q8_0 file 812 MB). Both Apache-2.0. (Tier A, conf 0.95) — [ggml-org/Laya-GGUF](https://huggingface.co/api/models/ggml-org/Laya-GGUF/tree/main?recursive=true); [ggml-org/Kev-0.8B-GGUF](https://huggingface.co/api/models/ggml-org/Kev-0.8B-GGUF/tree/main?recursive=true)
- Many ports of Laya exist, for example `receptron/laya` (Node and ONNX, 1,124 stars) and `Fruank4/laya-ort` (ONNX Runtime on Linux, 381 stars). (Tier A for "the repo exists", conf 0.9) — [GitHub search: laya-onnx](https://github.com/search?q=laya-onnx&type=repositories)

### Inferences

- The requester's one line joins two models into one. There is no single model that is both "395M ModernBERT" and "multilingual". The multilingual model is mmBERT-base with 322M parameters. The 421M ModernBERT-large model is English only.
- For Hindi text the model to judge is `laya-multilingual` (322M). That is also the checkpoint the 33 ms figure belongs to.
- "33 ms" must not be used to plan a CPU server. The honest planning number from a 4-core x86 server is 193 ms per question, and an ARM server is likely slower (see question 2).

### Gaps

- I did not check whether either repo was renamed in the past. Both open at the names given.
- No source timed either model on a 4-core ARM server. This gap comes back in question 2.

## 2. What is each model? Architecture, tasks, format, context, languages, licence, size, RAM, CPU and GPU speed, ONNX or quantized builds, calibration, published accuracy

### Takeaway

Kev is a small LLM (0.8B to 27B parameters) that is read once and never writes text; it is English only and built for GPUs. Laya is a BERT-style encoder (322M or 421M) that also reads Hindi script. Both are Apache-2.0 and free for a business, but on CPUs both are far slower than their GPU headlines, neither gives trustworthy probabilities out of the box, and neither maker has published a Hinglish test.

### Cited Findings

#### Kev: what it is

- Design: "Each checkpoint is a rank-16 LoRA adapter and a small pointer head on a Qwen base model." The base LLM stays frozen. The model reads the input once and scores the options. It does not generate text. (Tier A, conf 0.95) — [Kev README](https://github.com/jaredpalmer/kev/blob/main/README.md)
- Sizes in Kev 1.0 (released 1 Oct 2026): Kev-0.8B on Qwen3.5-0.8B-Base, Kev-4B on Qwen3.5-4B-Base, Kev-9B, and Kev-27B on Qwen3.8-27B. (Tier A, conf 0.95) — [Kev 1.0 release notes](https://github.com/jaredpalmer/kev/blob/main/docs/releases/kev-1.0.md)
- Parameter counts on Hugging Face: the base of Kev-0.8B has 873,438,784 parameters. The base of Kev-4B has 4,659,865,088. So Kev-4B is above 4 billion. (Tier A, conf 0.97) — [Qwen3.5-0.8B-Base](https://huggingface.co/api/models/Qwen/Qwen3.5-0.8B-Base); [Qwen3.5-4B-Base](https://huggingface.co/api/models/Qwen/Qwen3.5-4B-Base)
- Kev-0.8B backbone: 24 layers (18 Gated DeltaNet, 6 full attention), frozen. The LoRA adapter adds 11.3M parameters. (Tier A, conf 0.9) — [Kev-0.8B model card](https://github.com/jaredpalmer/kev/blob/main/docs/model-cards/kev-0.8b.md)
- Tasks: `choice` (1 to 255 options), `score` (1 to 255 levels) and `noul` (yes or no). Nothing else. (Tier A, conf 0.95) — [Kev README](https://github.com/jaredpalmer/kev/blob/main/README.md)
- Format: a JSON request with one `state` and named `questions`. The answer is typed JSON with probabilities. The README says the TypeSafe Python SDK works unchanged against it. (Tier A, conf 0.9) — [Kev README](https://github.com/jaredpalmer/kev/blob/main/README.md)
- Context: the server accepts a state up to 65,536 tokens and returns error 422 beyond that. But Kev-0.8B, 4B and 9B are validated only up to 8,192 tokens, and were trained mostly on states of 384 tokens or less. (Tier A, conf 0.9) — [Kev-0.8B model card](https://github.com/jaredpalmer/kev/blob/main/docs/model-cards/kev-0.8b.md)
- Languages: the card lists English only. It names "languages other than English" as out of scope. Hugging Face tags the model `en`. (Tier A, conf 0.95) — [Kev-0.8B model card](https://github.com/jaredpalmer/kev/blob/main/docs/model-cards/kev-0.8b.md); [Hugging Face API: kev-0.8b](https://huggingface.co/api/models/jaredpalmer/kev-0.8b)
- No issue in the Kev repo mentions Hindi (search returned 0). (Tier A, conf 0.9) — [Kev issue search: hindi](https://github.com/jaredpalmer/kev/issues?q=hindi)
- Licence: Apache-2.0 for the code, for the adapter and for the Qwen base. A business can use it for free. (Tier A, conf 0.95) — [GitHub API: jaredpalmer/kev](https://api.github.com/repos/jaredpalmer/kev); [Hugging Face API: kev-0.8b](https://huggingface.co/api/models/jaredpalmer/kev-0.8b); [Qwen3.5-0.8B-Base](https://huggingface.co/api/models/Qwen/Qwen3.5-0.8B-Base)
- Weights on disk: the Kev-0.8B adapter is 43.3 MB and the head is 2.1 MB. The base model must be downloaded too (1.76 GB stored on Hugging Face; the card says "1.5 GB of weights"). (Tier A, conf 0.95) — [Hugging Face API: kev-0.8b](https://huggingface.co/api/models/jaredpalmer/kev-0.8b); [Qwen3.5-0.8B-Base](https://huggingface.co/api/models/Qwen/Qwen3.5-0.8B-Base)
- Install trap: `pip install kev` installs a different package. Kev is not on PyPI. It installs from source. (Tier A, conf 0.9) — [Kev README](https://github.com/jaredpalmer/kev/blob/main/README.md)

#### Kev: speed, memory and builds

- GPU speed (NVIDIA L4, Kev-0.8B, author-reported): 22.7 ms for six questions on a short state (16.1 ms when repeated). 108.6 ms for five questions on a 2,200-token state (32.3 ms when repeated). 62.8 requests a second at 64 clients. GPU memory in use: 3.8 GB. (Tier A, conf 0.8) — [Kev-0.8B model card](https://github.com/jaredpalmer/kev/blob/main/docs/model-cards/kev-0.8b.md)
- An independent paper measured Kev-0.8B at a median of 84 ms (p95 125 ms) on a Colab L4 GPU, and Kev-9B at 590 ms (p95 798 ms). (Tier A, independent preprint, conf 0.85) — [arXiv 2610.00346](https://arxiv.org/abs/2610.00346)
- Apple M5 laptop (32 GB, MLX, author-reported): Kev-0.8B answers five questions on a text of about 270 tokens in 149 ms (28 ms when cached). Kev-4B takes 721 ms (136 ms cached). The README says: "On a Mac, answers take hundreds of milliseconds, not tens." (Tier A, conf 0.8) — [Kev README](https://github.com/jaredpalmer/kev/blob/main/README.md)
- CPU: a `--device cpu` mode exists ("CPU serving keeps the fp32 default; `KEV_DTYPE=bf16` reduces weight memory"). The maker publishes NO CPU speed number. (Tier A, conf 0.9) — [Kev README](https://github.com/jaredpalmer/kev/blob/main/README.md)
- The Kev repo ships no ONNX and no GGUF file. Two requests for that are still open: issue 32 ("Kev in GGUF and a single-binary executable...") and issue 76 ("Kev llama.cpp target"). (Tier A, conf 0.9) — [Kev issue 32](https://github.com/jaredpalmer/kev/issues/32); [Kev issue 76](https://github.com/jaredpalmer/kev/issues/76)
- A quantized build does exist outside the repo. The llama.cpp organisation hosts `ggml-org/Kev-0.8B-GGUF`: a Q8_0 file of 812 MB and a BF16 file of 1.52 GB. Created 2 Oct 2026. 5,468 downloads. (Tier A, conf 0.95) — [ggml-org/Kev-0.8B-GGUF](https://huggingface.co/api/models/ggml-org/Kev-0.8B-GGUF)
- The only CPU timing of Kev found is from one person's project. A fine-tuned Kev-0.8B in Q8_0, served by llama.cpp on a Snapdragon X Elite laptop CPU (an ARM chip), one question per request: median 386 ms to 635 ms on four test sets. Peak memory of the server process: 2,585 MiB. (Tier P, 0 stars, simulated data, conf 0.5) — [turbo998/AIPC-Decision-Model-Finetune](https://github.com/turbo998/AIPC-Decision-Model-Finetune)
- The same file on an x86 cloud VM (Azure Standard_D16as_v5, AMD EPYC 7763, 8 inference threads): median 0.92 s and p95 1.85 s per single-question request. Throughput stayed near 0.93 requests a second from 1 up to 16 requests in flight. (Tier P, conf 0.5) — [turbo998/AIPC-Decision-Model-Finetune](https://github.com/turbo998/AIPC-Decision-Model-Finetune)
- Conflict to note: another community tool lists a "kev" backend as "Qwen2.5-0.5B + LoRA" at 44 ms a question on 4 Xeon vCPUs. That base is not one of the Kev 1.0 bases, so this row may be an older or different checkpoint. UNVERIFIED. (Tier P, conf 0.3) — [yzfly/edgejev](https://github.com/yzfly/edgejev)

#### Kev: calibration and accuracy

- Calibration is one fitted temperature per checkpoint (2.35 for Kev-0.8B). The card says: "Calibration is a single temperature. It can't reorder confidences". (Tier A, conf 0.9) — [Kev-0.8B model card](https://github.com/jaredpalmer/kev/blob/main/docs/model-cards/kev-0.8b.md)
- How many decisions can run with no human at a 5% error budget, on data from new sources: Kev-0.8B 0.14, Kev-4B to Kev-27B 0.52 to 0.69, Jev 0.70. So the small Kev can be trusted alone on about one decision in seven. Author-reported. (Tier A, conf 0.8) — [Kev README](https://github.com/jaredpalmer/kev/blob/main/README.md)
- Accuracy on the maker's own test of "new sources" (dev / test): Kev-0.8B 0.648 / 0.697. Kev-4B 0.817 / 0.838. Kev-9B 0.820 / 0.852. Kev-27B 0.851 / 0.889. Jev 0.857 on dev. Author-reported. (Tier A, conf 0.8) — [Kev 1.0 release notes](https://github.com/jaredpalmer/kev/blob/main/docs/releases/kev-1.0.md)
- Kev-0.8B "trails Jev by 21 points on transfer-v4 development and by 31 points on the breadth-v1 index". It scores 0.35 on date arithmetic (Jev 0.95) and is below chance on tool-call routing (When2Call 0.167 dev, 0.133 test). (Tier A, conf 0.85) — [Kev-0.8B model card](https://github.com/jaredpalmer/kev/blob/main/docs/model-cards/kev-0.8b.md)
- Independent check, zero-shot on the typed-decisions test: Jev 0.732, Kev-9B 0.712, Kev-0.8B 0.451. (Tier A, independent preprint, conf 0.85) — [arXiv 2610.00346](https://arxiv.org/abs/2610.00346)
- One person's test on simulated support questions: Kev-0.8B as released scored 43.0% to 67.1%. Kev-4B scored 60.7% to 81.9%. (Tier P, conf 0.5) — [turbo998/AIPC-Decision-Model-Finetune](https://github.com/turbo998/AIPC-Decision-Model-Finetune)
- The order of the options can change Kev's answer. (Tier A, conf 0.85) — [Kev-0.8B model card](https://github.com/jaredpalmer/kev/blob/main/docs/model-cards/kev-0.8b.md)

#### Laya: what it is

- Design: a BERT-style encoder plus a small decision head (2 transformer layers and an option scorer). It reads the state, the question and the options together, once. It writes no text. (Tier A, conf 0.95) — [Laya model card](https://huggingface.co/convaiinnovations/laya)
- Three "classic" checkpoints: `laya` (ModernBERT-large, 421M, English, context 512 tokens), `laya-multilingual` (mmBERT-base, 322M, context 1,024 tokens, can be raised to 8,192) and `laya-typed-decisions` (421M, a fine-tune for one benchmark). (Tier A, conf 0.95) — [Laya model card](https://huggingface.co/convaiinnovations/laya); [laya-multilingual card](https://huggingface.co/convaiinnovations/laya-multilingual)
- Since version 0.5 the package also has a second engine called "vegaml". It uses a frozen small LLM (0.8B by default) as a reader. Version 0.6.0 (9 Dec 2026) made the English encoder the default again, because on 513 English answers "the English checkpoint got 68.4% right and the new engine 55.8% zero-shot", and on a CPU "the encoder took 0.14 s a call against 1.45 s". (Tier A, author-reported, conf 0.8) — [Laya README](https://github.com/NandhaKishorM/laya/blob/main/README.md)
- Tasks: `choice`, `score` and `noul`. The state is text or JSON. A `Router` picks the checkpoint from the script and language of the text. (Tier A, conf 0.95) — [Laya README](https://github.com/NandhaKishorM/laya/blob/main/README.md)
- Server: `laya-serve` gives a Jev-compatible `POST /v1/systemone`. It listens on all network addresses with no password unless `LAYA_API_KEY` is set. (Tier A, conf 0.9) — [Laya README](https://github.com/NandhaKishorM/laya/blob/main/README.md)
- Option limit: the options of a `choice` question share a small token budget (192 tokens on English, 256 on multilingual). The maker's advice: "Keep `choice` questions under ~20 options". With 77 labels each label gets about 4 tokens and the model fails. (Tier A, conf 0.9) — [Laya BENCHMARKS.md](https://github.com/NandhaKishorM/laya/blob/main/BENCHMARKS.md)
- Licence: Apache-2.0 for the code and for all checkpoints. A business can use it for free. (Tier A, conf 0.97) — [GitHub API: NandhaKishorM/laya](https://api.github.com/repos/NandhaKishorM/laya); [Hugging Face API: convaiinnovations/laya](https://huggingface.co/api/models/convaiinnovations/laya)
- Weights on disk: the English file is 842,609,210 bytes (about 843 MB, 16-bit). The multilingual file is 643,835,514 bytes (about 644 MB), plus a 34 MB tokenizer file. (Tier A, conf 0.97) — [Hugging Face file list](https://huggingface.co/api/models/convaiinnovations/laya/tree/main?recursive=true)

#### Laya: Hindi and Hinglish

- `laya-multilingual` lists `hi` among its languages. Text in Devanagari script is sent to the multilingual checkpoint, with the reason "non-Latin script (devanagari, 100% of letters); the English checkpoint cannot read it". (Tier A, conf 0.9) — [Laya README](https://github.com/NandhaKishorM/laya/blob/main/README.md)
- Hindi accuracy, author-reported, MASSIVE intent with 20 options (a random guess scores 0.050), no fine-tuning: English checkpoint 0.100, multilingual checkpoint 0.460. Calibration error (ECE) on Hindi stays high at 0.368. (Tier A, conf 0.8) — [Laya BENCHMARKS.md](https://github.com/NandhaKishorM/laya/blob/main/BENCHMARKS.md)
- The multilingual card still shows an older Hindi number, 0.387. The benchmark file says the older file "does not reproduce on current code". (Tier A, conf 0.85) — [laya-multilingual card](https://huggingface.co/convaiinnovations/laya-multilingual); [Laya BENCHMARKS.md](https://github.com/NandhaKishorM/laya/blob/main/BENCHMARKS.md)
- Other Indian languages on the same test (multilingual checkpoint): Bengali 0.450, Urdu 0.420, Tamil 0.310, Kannada 0.300, Malayalam 0.280, Telugu 0.220. English 0.710. Average over 51 languages 0.4008. (Tier A, author-reported, conf 0.8) — [Laya BENCHMARKS.md](https://github.com/NandhaKishorM/laya/blob/main/BENCHMARKS.md)
- An independent paper agrees: the multilingual checkpoint scores 0.671 in English and "0.43 to 0.47 in Hindi and Arabic" on MASSIVE. (Tier A, independent preprint, conf 0.85) — [arXiv 2612.00235](https://arxiv.org/abs/2612.00235)
- Hinglish: the Laya repo has NO mention of "hinglish" in code, tests or docs (code search: 0 hits). Only romanized Bangla is handled as a special case ("banglish": 11 hits, including `laya/lang.py`). (Tier A, conf 0.85) — [code search: hinglish](https://github.com/search?q=repo%3ANandhaKishorM%2Flaya+hinglish&type=code); [code search: banglish](https://github.com/search?q=repo%3ANandhaKishorM%2Flaya+banglish&type=code)
- The router has a known weak spot with Latin-script text that is not English. Open issue 54: "Router sends 64% of short German to the English checkpoint: an undecided language guess is treated as English (-20 points on MASSIVE de)". (Tier A, conf 0.9) — [Laya issue 54](https://github.com/NandhaKishorM/laya/issues/54)
- The only Hinglish number found for any decision model is one hobby project. It tested 135 held-out voice commands for a robot arm (11 choices). Stock `laya-multilingual`: English 63.5% (33 of 52), Hinglish 31.1% (14 of 45), Hindi script 31.6% (12 of 38). After fine-tuning on 2,078 made-up commands: English 88.5%, Hinglish 71.1% (32 of 45), Hindi script 76.3% (29 of 38). (Tier P, 1 star, tiny sample, synthetic data, conf 0.5) — [dockndevai/pi-meeting-assistant](https://github.com/dockndevai/pi-meeting-assistant); [its raw eval.json](https://raw.githubusercontent.com/dockndevai/pi-meeting-assistant/HEAD/arm/eval.json)

#### Laya: speed on a GPU

- Tesla T4, p50, English / multilingual: 1 question 39.5 / 32.8 ms. 5 questions 84.5 / 40.1 ms. 10 questions 158.6 / 72.3 ms. 50 questions 771.3 / 337.4 ms. Author-reported. (Tier A, conf 0.85) — [Laya BENCHMARKS.md](https://github.com/NandhaKishorM/laya/blob/main/BENCHMARKS.md)

#### Measured speeds on CPUs (Laya, and two other small open decision models for scale)

| Model and build | Machine | What was timed | Time | Tier, conf | Source |
|---|---|---|---|---|---|
| Laya multilingual 322M, PyTorch fp32 | AWS `m7a.xlarge`: AMD EPYC 9R14, 4 physical cores, 16 GiB, 4 threads | 1 question, p50 | 193 ms (5 questions 912 ms, 10 questions 1,842 ms, 50 questions 11,157 ms). Cold load 2.5 s | A author, 0.8 | [BENCHMARKS.md](https://github.com/NandhaKishorM/laya/blob/main/BENCHMARKS.md) |
| Laya English 421M, PyTorch fp32 | same | 1 question, p50 | 580 ms (5 questions 3,072 ms, 10 questions 6,244 ms, 50 questions 35,969 ms). Cold load 4.4 s | A author, 0.8 | [BENCHMARKS.md](https://github.com/NandhaKishorM/laya/blob/main/BENCHMARKS.md) |
| Laya English, PyTorch fp32 | Ryzen 9 6900HX laptop (WSL2) | 1 question, p50 | 910 ms with 1 thread, 374 ms with 4, 329 ms with 8 | A author, 0.8 | [BENCHMARKS.md](https://github.com/NandhaKishorM/laya/blob/main/BENCHMARKS.md) |
| Laya English, PyTorch fp32 | an Intel laptop (CPU not named in the lines read) | one 2-option question of about 90 tokens | 288.2 ms (3 questions 730.6 ms, 10 questions 2,608.7 ms) | A author, 0.8 | [BENCHMARKS.md](https://github.com/NandhaKishorM/laya/blob/main/BENCHMARKS.md) |
| Laya multilingual, PyTorch | Apple M5 Max laptop CPU | one request of 61 tokens, then longer ones | 35 ms at 61 tokens. 454 ms at 1,024 tokens. 1,218 ms at 2,040 tokens. 4,053 ms at 3,972 tokens. 10,787 ms at 6,912 tokens | A (a contributor's report in the repo), 0.75 | [benchmarks/results/cpu](https://github.com/NandhaKishorM/laya/blob/main/benchmarks/results/cpu/README.md) |
| Laya multilingual, ONNX fp32 and int8 | 4 vCPU Intel Xeon Cascade Lake (AVX512-VNNI) | short texts (AG News, emotion), 1 question and 3 questions | fp32: 32.1 ms and 84.1 ms. int8: 15.6 ms and 44.8 ms | P, 0.5 | [yzfly/edgejev](https://github.com/yzfly/edgejev) |
| Laya multilingual, vocabulary cut down, ONNX int8 | Apple M3 Pro CPU, 4 threads | one call with 3 questions, p50 | 647 ms | P, 0.5 | [osamabinIaggin/laya-micro](https://github.com/osamabinIaggin/laya-micro) |
| Laya typed-decisions 421M, official PyTorch SDK, fp32 | Raspberry Pi 5 (ARM Cortex-A76, 4 cores, 16 GB) | one long test case with 5 questions, mean | 55.5 s | P, 0.55 | [m0rphtail/papaya](https://github.com/m0rphtail/papaya) |
| same checkpoint, ONNX Runtime fp32 | same Pi 5 | same | 22.7 s | P, 0.55 | [m0rphtail/papaya](https://github.com/m0rphtail/papaya) |
| same checkpoint, llama.cpp Q8_0 plus the decision head | same Pi 5 | same | 11.5 s | P, 0.55 | [m0rphtail/papaya](https://github.com/m0rphtail/papaya) |
| Laya multilingual, ONNX Runtime fp32 | same Pi 5 | same kind of case, 5 questions | 9.3 s | P, 0.55 | [m0rphtail/papaya](https://github.com/m0rphtail/papaya) |
| Laya multilingual, ONNX fp32 | Raspberry Pi 4 (ARM Cortex-A72, 4 cores), 4 threads | one short game move; one email with 3 questions | about 1 s; about 5 s. "Typical" 2.2 s a decision with ONNX, 4.2 s with PyTorch | P, 0.5 | [trinacria-tech/laya-pi](https://github.com/trinacria-tech/laya-pi) |
| Julia-1 144M, llama.cpp Q8_0 | same Pi 4 | same two jobs | about 0.5 s; about 2 s | P, 0.5 | [trinacria-tech/laya-pi](https://github.com/trinacria-tech/laya-pi) |
| d1-omni-600M, llama.cpp Q8_0 | same Pi 4 | same two jobs | about 3.5 s; about 17 s | P, 0.5 | [trinacria-tech/laya-pi](https://github.com/trinacria-tech/laya-pi) |

- CPU cost grows almost in step with the number of questions: "Batching questions saves little on CPU". On the 4-core server each question costs about 185 ms on `multilingual` and about 600 ms on `english`. (Tier A, author-reported, conf 0.8) — [Laya BENCHMARKS.md](https://github.com/NandhaKishorM/laya/blob/main/BENCHMARKS.md)
- Thread settings matter a lot. With PyTorch's default threads a three-question call took 9,396 ms. After `torch.set_num_threads(8)` and `torch.set_num_interop_threads(1)` it took 783 ms. (Tier A, author-reported, conf 0.8) — [Laya BENCHMARKS.md](https://github.com/NandhaKishorM/laya/blob/main/BENCHMARKS.md)
- On the Raspberry Pi 5, 16-bit number formats are a trap: "bf16 / fp16: Emulated on Cortex-A76 — ~100× slower or hangs." And "INT8 ONNX exports: No speedup". The llama.cpp Q8_0 file was the fastest build there. (Tier P, conf 0.5) — [m0rphtail/papaya](https://github.com/m0rphtail/papaya)

#### Laya: memory

- Stock `laya-multilingual` in PyTorch fp32 peaked at 3,230 MB of RAM on an Apple M3 Pro. A cut-down vocabulary brought it to 1,061 MB. Cut-down plus ONNX int8 ran in 358 MB. (Tier P, conf 0.5) — [osamabinIaggin/laya-micro](https://github.com/osamabinIaggin/laya-micro)
- 196,608,000 of the multilingual model's 321,908,998 parameters are the word table (256,000 words). Cutting the table to 15,188 words kept accuracy the same on that project's test (0.661). (Tier P, conf 0.5) — [osamabinIaggin/laya-micro](https://github.com/osamabinIaggin/laya-micro)
- On Raspberry Pi boards: about 2.3 GB for one fp32 checkpoint in PyTorch, and about 2.6 GB for a whole ONNX fp32 service. (Tier P, conf 0.5) — [dockndevai/pi-meeting-assistant](https://github.com/dockndevai/pi-meeting-assistant); [trinacria-tech/laya-pi](https://github.com/trinacria-tech/laya-pi)
- The maker's 4-core server run peaked at 9.3 GiB with up to five checkpoints loaded at once. (Tier A, conf 0.8) — [Laya BENCHMARKS.md](https://github.com/NandhaKishorM/laya/blob/main/BENCHMARKS.md)

#### Laya: ONNX and quantized builds

- The package has an ONNX path (`laya[onnx]`, `ONNXAgent`). (Tier A, conf 0.85) — [Laya README](https://github.com/NandhaKishorM/laya/blob/main/README.md)
- The official Hugging Face repo holds only safetensors files. There is no official int8 or GGUF file in it. (Tier A, conf 0.9) — [Hugging Face file list](https://huggingface.co/api/models/convaiinnovations/laya/tree/main?recursive=true)
- `ggml-org/Laya-GGUF` (the llama.cpp organisation) covers the English checkpoint only: Q8_0 449 MB, BF16 844 MB. No `ggml-org` file for the multilingual checkpoint was found. (Tier A, conf 0.9) — [ggml-org/Laya-GGUF](https://huggingface.co/api/models/ggml-org/Laya-GGUF/tree/main?recursive=true)
- Community builds of the multilingual checkpoint exist: `onnx-community/laya-multilingual-ONNX`, `mys/laya-multilingual-GGUF` and about ten more. One of them, `soyelmismo/laya-multilingual-onnx`, has an fp32 file of 1.29 GB and an int8 file of 326 MB. Their quality is not checked by the maker. (Tier A for "the files exist", conf 0.9) — [Hugging Face search: laya-multilingual](https://huggingface.co/api/models?search=laya-multilingual&limit=12&sort=downloads&direction=-1); [soyelmismo/laya-multilingual-onnx](https://huggingface.co/api/models/soyelmismo/laya-multilingual-onnx/tree/main?recursive=true)
- Reports on int8 quality disagree. One says simple int8 "costs about 7 points (0.661 → 0.594)" and a finer int8 keeps 0.667. One says int8 loses 1.6 points on news topics (92.8% to 91.2%) and 5.8 points on emotions (54.0% to 48.2%). One says int8 "visibly degrades" yes/no answers and uses fp32. One says a Q8_0 GGUF agrees with fp32 on 144 of 144 decisions. (Tier P, conf 0.5) — [osamabinIaggin/laya-micro](https://github.com/osamabinIaggin/laya-micro); [yzfly/edgejev](https://github.com/yzfly/edgejev); [trinacria-tech/laya-pi](https://github.com/trinacria-tech/laya-pi); [m0rphtail/papaya](https://github.com/m0rphtail/papaya)

#### Laya: calibration (are its scores real probabilities?)

- The maker says no, not as shipped: "Both ship over-confident". After a temperature is refit, the average calibration error (ECE) falls from 0.466 to 0.081 on `laya` and from 0.314 to 0.106 on `laya-multilingual`. (Tier A, author-reported, conf 0.85) — [Laya BENCHMARKS.md](https://github.com/NandhaKishorM/laya/blob/main/BENCHMARKS.md)
- "`laya-multilingual` ships with no fitted temperatures at all". Its config stores temperatures of 1.0, 1.0, 1.0. (Tier A, conf 0.95) — [Laya BENCHMARKS.md](https://github.com/NandhaKishorM/laya/blob/main/BENCHMARKS.md); [multilingual/rl_agent_config.json](https://huggingface.co/convaiinnovations/laya/raw/main/multilingual/rl_agent_config.json)
- On one routing task the model was under-confident instead. The maker's own words: "the direction of the miscalibration depends on the task, and a temperature fit on your own data is the right fix either way." (Tier A, conf 0.9) — [Laya BENCHMARKS.md](https://github.com/NandhaKishorM/laya/blob/main/BENCHMARKS.md)
- An independent paper says the same, harder: "Laya is confident but not calibrated, and in no consistent direction... its own shipped temperatures make them worse in both directions". (Tier A, independent preprint, conf 0.85) — [arXiv 2612.00235](https://arxiv.org/abs/2612.00235)
- A second independent paper found the fine-tuned typed-decisions checkpoint "uniformly under-confident". One temperature (T = 0.469) cut its held-out ECE from 0.204 to 0.037. (Tier A, independent preprint, conf 0.85) — [arXiv 2609.33843](https://arxiv.org/abs/2609.33843)
- A third found that a fix per kind of question works "with 10 labelled items per bucket", and that the 12-option questions were over-confident by 0.22. (Tier A, independent preprint, conf 0.8) — [arXiv 2611.16499](https://arxiv.org/abs/2611.16499)
- The "act or escalate" output (`action.act_probability`) "carries no usable signal yet" (AUROC 0.30). (Tier A, author-reported, conf 0.9) — [Laya README](https://github.com/NandhaKishorM/laya/blob/main/README.md)

#### Laya: published accuracy

- Typed-decisions test (2,000 decisions): the fine-tuned `laya-typed-decisions` scores 0.766. Jev 1.13.0's published score is 0.727. The base `laya` scores 0.362 and `laya-multilingual` 0.352, both below always guessing the most common answer (0.461). The maker: "All of the capability on this benchmark comes from fine-tuning." (Tier A, author-reported, conf 0.85) — [Laya BENCHMARKS.md](https://github.com/NandhaKishorM/laya/blob/main/BENCHMARKS.md)
- The maker's own summary: "Laya is a fast base to specialise, not a zero-shot decision engine". (Tier A, conf 0.95) — [Laya model card](https://huggingface.co/convaiinnovations/laya)
- The 0.766 was reproduced by an outside author (0.767). The same author found "no zero-shot transfer (accuracy 0.617)" on data outside the training set. (Tier A, independent preprint, conf 0.85) — [arXiv 2609.33843](https://arxiv.org/abs/2609.33843)
- Other author-reported scores: AG News (4 labels) 0.950 on `laya` and 0.930 on `laya-multilingual` (Jev 0.910). Banking77 (77 labels) 0.425 on both (Jev 0.870). Support triage (10 queues) 0.502 and 0.522. (Tier A, conf 0.8) — [Laya BENCHMARKS.md](https://github.com/NandhaKishorM/laya/blob/main/BENCHMARKS.md)
- The maker's own overall files: accuracy 0.753 with ECE 0.030 on tasks seen in training, and accuracy 0.651 with ECE 0.204 on unseen tasks. (Tier A, conf 0.8) — [eval/results.md](https://huggingface.co/convaiinnovations/laya/blob/main/eval/results.md)
- A helper for long label lists (`predict_tournament`) lifts BANKING77 from 0.430 to 0.610 and CLINC150 from 0.625 to 0.876. It costs more passes. (Tier A, author-reported, conf 0.75) — [Laya README](https://github.com/NandhaKishorM/laya/blob/main/README.md)
- One claim did not reproduce. The Laya README says Laya beats Jev on DAIR Emotion (0.595 against 0.480). A community test on 400 rows measured Laya multilingual at 54.0% and the hosted Jev at 61.5% to 62.7%, and says the claimed direction "was not reproduced" (translated from Chinese). (Tier P, conf 0.5) — [yzfly/edgejev](https://github.com/yzfly/edgejev)

#### Laya: known failures (written by the maker or in open issues)

- It ignores "not". Open issue 377: "do NOT cancel" is answered `cancel_account` at 0.9998 confidence on `laya-multilingual`. (Tier A, conf 0.9) — [Laya issue 377](https://github.com/NandhaKishorM/laya/issues/377)
- An open issue reports that the multilingual checkpoint never picks the first level of a `score` question. (Tier A, conf 0.85) — [Laya issue 131](https://github.com/NandhaKishorM/laya/issues/131)
- Its safety guard misses instructions hidden inside documents. (Tier A, conf 0.85) — [Laya issue 781](https://github.com/NandhaKishorM/laya/issues/781)
- The order of the options changes answers: "only 28% of items keep their answer across 11 orderings". Accuracy "falls from 79% to 46% between 20 and 40 options". (Tier A, independent preprint, conf 0.85) — [arXiv 2612.00235](https://arxiv.org/abs/2612.00235)
- The English checkpoint fails outside English and stays sure of itself. The maker's words: "it collapses, and stays confident doing so. Khmer: **0.000 accuracy at 0.952 confidence**". (Tier A, author-reported, conf 0.9) — [Laya BENCHMARKS.md](https://github.com/NandhaKishorM/laya/blob/main/BENCHMARKS.md)
- An independent paper adds that Laya "fails silently in low-resource languages (17% accuracy at 69% confidence on Khmer)". (Tier A, independent preprint, conf 0.85) — [arXiv 2612.00235](https://arxiv.org/abs/2612.00235)

#### A note on ARM chips

- Arm's Neoverse N1 server core was "derived from the Cortex-A76". The Raspberry Pi 5 uses the Cortex-A76. So the Pi 5 is the closest chip with published timings to an N1-class ARM server. (Tier C, a tertiary page, conf 0.8) — [Wikipedia: ARM Neoverse](https://en.wikipedia.org/wiki/ARM_Neoverse); [m0rphtail/papaya](https://github.com/m0rphtail/papaya)

### Inferences

- By size alone, three models fit the target machine: Laya multilingual (322M), Laya English (421M) and Kev-0.8B (873M-parameter base). Each used 1 to 3.3 GB of RAM in the tests above, far under 24 GB. Kev-4B (4.66B) is over the owner's 4B ceiling. Kev-9B and Kev-27B are out.
- The owner's rule "one third of GPU speed" is too kind for these models. On a 4-core x86 server, Laya multilingual is about 6 times slower than on a T4 GPU (193 ms against 32.8 ms), and Laya English is about 15 times slower (580 ms against 39.5 ms).
- A 4-core ARM server is likely slower again than that x86 server. If its cores are of the Neoverse N1 kind (the brief does not name the chip), the honest range is "between the 4-core x86 numbers and the Raspberry Pi 5 numbers". Nobody has measured it. It must be measured on the box before any promise.
- Input length decides the CPU time more than anything else. The same model took 35 ms at 61 tokens and 454 ms at 1,024 tokens on one laptop. A short chat message plus one question is the cheap case. Long JSON states are the slow case (9 to 55 seconds for five questions on a Pi 5).
- On a CPU every extra question is another full pass. Five questions cost about five times one question. A design for the box should ask one or two questions per call.
- On ARM the safe builds are fp32 or 8-bit integer (Q8_0 in llama.cpp). The official Laya files are stored in 16 bits, and 16-bit math was about 100 times slower on the Pi 5. So the loader must run them as fp32.
- Hinglish is written in Latin letters. The router bug with short German text (issue 54) suggests Hinglish may also be sent to the English checkpoint, which cannot read Hindi. For Hindi and Hinglish the `multilingual` checkpoint should be pinned by hand, then tested.
- Kev is a poor fit for Hindi or Hinglish messages as shipped: English only, no CPU number from its maker, and its small size trusts itself on only about one decision in seven.
- Neither model's confidence number is a real probability until a temperature is refit on the business's own labelled rows. Ten labelled rows per kind of question were enough in one study.

### Gaps

- Kev has no CPU speed number from its maker. The only CPU numbers are for a fine-tuned Kev-0.8B on a laptop chip and a 16-thread cloud VM, from one person.
- No source timed Laya on a 4-core ARM server (Graviton, Ampere or similar). Repo and issue searches for those names returned nothing.
- One README quotes Raspberry Pi 5 numbers from a repo called `navopw/laya-onnx` (English checkpoint: 234 ms for one question, 1,015 ms for four, 1,077 MiB of RAM). That repo returned "404 not found" on 10 Dec 2026. These numbers are UNVERIFIED, and they do not match the other Pi 5 report unless the inputs were much shorter.
- Most timings do not state the input length in tokens. That makes them hard to compare.
- The long-input table from the Apple M5 Max report does not restate the device. I read it as a CPU run because the whole report is about CPU changes.
- Neither maker has a Hinglish test. Kev has no Hindi test at all.
- The 0.460 Hindi score is for 20-way intent on MASSIVE (voice-assistant commands). No source tested food-delivery messages.
- I did not read the Kev-4B card or the typed-decisions card in full.

## 3. Fine-tuning: is there a training script, how much labelled data, how long, can it run on a free Colab or Kaggle GPU, what comes out?

### Takeaway

Both have a real training script, and fine-tuning is where almost all of their accuracy comes from. Laya has a maker-written notebook for Kaggle's free two-T4 GPUs (minutes for a few thousand rows, 4 to 5 hours for about 30,000). Kev's written path uses paid H100 GPUs on Modal, and about 1,000 labelled rows is the smallest set that showed a clear gain.

### Cited Findings

#### Kev

- Script: `kev.train`. It starts from a released checkpoint with `--init_from jaredpalmer/kev-4b`. The data is a JSONL file: the same shape as an API request, plus a `label`. (Tier A, conf 0.9) — [Kev fine-tune guide](https://github.com/jaredpalmer/kev/blob/main/skills/kev-finetune/README.md)
- How much data: in the maker's example, 1,050 generated records lifted Kev-4B from 67.7% to 73.6% in 15 minutes on an H100, and the share of decisions safe to automate at 5% error went from 34% to 48%. "With 400 records the same gain was inside the noise". (Tier A, author-reported, conf 0.8) — [Kev README](https://github.com/jaredpalmer/kev/blob/main/README.md)
- On real data, 5,219 complaints and one epoch moved accuracy from 0.804 to 0.904. (Tier A, author-reported, conf 0.8) — [Kev-0.8B model card](https://github.com/jaredpalmer/kev/blob/main/docs/model-cards/kev-0.8b.md)
- How long: the base recipe for Kev-0.8B takes "about 20 minutes on one NVIDIA H100". (Tier A, conf 0.85) — [Kev-0.8B model card](https://github.com/jaredpalmer/kev/blob/main/docs/model-cards/kev-0.8b.md)
- Hardware: "`--batch 1 --accum 8` in bf16 fits the 0.8B model on a 4 GB GPU". (Tier A, conf 0.8) — [Kev README](https://github.com/jaredpalmer/kev/blob/main/README.md)
- The written path runs on Modal, a paid cloud: "about $1 per Kev-4B run on an H100". Making practice data with gpt-4.1-mini is an extra cost of about $0.25 per 1,000 records. Colab and Kaggle are not mentioned. (Tier A, conf 0.85) — [Kev fine-tune guide](https://github.com/jaredpalmer/kev/blob/main/skills/kev-finetune/README.md)
- What comes out: a folder with the new adapter, the head and one fitted temperature. (Tier A, conf 0.85) — [Kev fine-tune guide](https://github.com/jaredpalmer/kev/blob/main/skills/kev-finetune/README.md)
- The maker's argument for self-hosting: "A hosted model cannot be recalibrated to your data". (Tier A, the maker's opinion, conf 0.9 that it says so) — [Kev fine-tune guide](https://github.com/jaredpalmer/kev/blob/main/skills/kev-finetune/README.md)
- One outside project fine-tuned Kev-0.8B on about 4,000 simulated support records (4 epochs, plus 1,000 Kev replay records, on an H100). Accuracy on its own test went from 44.7% to 96.3% on familiar data and from 43.0% to 88.4% on changed data. On long chat histories it stayed poor: 206 of 459 right (44.9%). The labels came from rule code, so this shows the model can learn rules, not that it beats rules. (Tier P, 0 stars, conf 0.5) — [turbo998/AIPC-Decision-Model-Finetune](https://github.com/turbo998/AIPC-Decision-Model-Finetune)

#### Laya

- Scripts: a `laya-train` command and a Python call (`laya.train.finetune`). The data is a CSV or JSONL file. (Tier A, conf 0.9) — [Laya docs/finetune.md](https://github.com/NandhaKishorM/laya/blob/main/docs/finetune.md)
- Free GPU: the maker ships a Kaggle notebook for the free two-T4 machine. It takes "about 4–6 minutes for the demo's 6,000 decisions, and roughly 4–5 hours for four epochs over ~30k questions". (Tier A, author-reported, conf 0.85) — [Laya docs/finetune.md](https://github.com/NandhaKishorM/laya/blob/main/docs/finetune.md)
- The fine-tuned `laya-typed-decisions` checkpoint was trained on that benchmark's 1,200-case training split (6,000 decisions), "about 4–5 hours on Kaggle's free 2xT4". That is how 0.362 became 0.766. (Tier A, author-reported, conf 0.85) — [laya-typed-decisions card](https://huggingface.co/convaiinnovations/laya-typed-decisions)
- A cheaper mode, `--freeze-encoder`, "trains the decision head only; fits a small GPU or a CPU, but gains much less than a full fine-tune". (Tier A, conf 0.85) — [Laya docs/finetune.md](https://github.com/NandhaKishorM/laya/blob/main/docs/finetune.md)
- Small sets are quick: "Fine-tuning the classic encoder on the same 300 rows takes 89 s on a GPU with 9 GB and rewrites all 421M weights." (Tier A, author-reported, conf 0.8) — [Laya model card](https://huggingface.co/convaiinnovations/laya)
- What comes out: a checkpoint folder and one temperature per question type. It can be pushed to Hugging Face. (Tier A, conf 0.85) — [Laya docs/finetune.md](https://github.com/NandhaKishorM/laya/blob/main/docs/finetune.md)
- A warning from the maker about its own notebook: the calibration temperatures were fitted "on a slice of the same items it had just trained on". Honest calibration needs rows the model has not seen. (Tier A, conf 0.85) — [laya-typed-decisions card](https://huggingface.co/convaiinnovations/laya-typed-decisions)
- The newer "vegaml" engine can learn on a CPU with no GPU: "laya learns from 300 answers in 34 s on 8 CPU threads, with no GPU (0.72 s an answer, 6.4 GB of RAM)". But the maker's tests of that engine were all in English ("Every record was English."), and "Continuous learning is not part of this package". (Tier A, author-reported, conf 0.75) — [Laya model card](https://huggingface.co/convaiinnovations/laya); [Laya README](https://github.com/NandhaKishorM/laya/blob/main/README.md)
- The one Hinglish fine-tune found: 2,078 made-up training commands, 230 calibration rows, 3,443 seconds of training (57 minutes). Hinglish went from 31.1% to 71.1% and Hindi script from 31.6% to 76.3% on 135 held-out commands. (Tier P, conf 0.5) — [dockndevai eval.json](https://raw.githubusercontent.com/dockndevai/pi-meeting-assistant/HEAD/arm/eval.json)

#### What a plain fine-tuned classifier does with the same labels

- An independent paper compared them. "With task labels, a fine-tuned DeBERTa-v3-large has the highest observed accuracy on every labeled benchmark but one": 0.793 on typed-decisions and 0.953 on CLINC-150, against the hosted Jev's 0.732 and 0.913. On Banking77, fine-tuned DeBERTa scored 0.950 and a tiny embedding model with logistic regression scored 0.937. (Tier A, independent preprint, conf 0.85) — [arXiv 2610.00346](https://arxiv.org/abs/2610.00346)

### Inferences

- Fine-tuning is not optional for either model. Laya's base checkpoints score below a "guess the most common answer" baseline on the typed-decisions test. Kev-0.8B scored 43% to 67% as released on one outside test and 88% to 100% after fine-tuning.
- A realistic first data target is about 1,000 to 2,000 labelled rows per decision job. Kev showed no clear gain at 400 rows. The Hinglish fine-tune used about 2,000 rows. A separate, unseen set of a few hundred rows is needed for calibration and for the test.
- Laya fits the owner's "fine-tune on Colab or Kaggle, never on the laptop" rule as written by its maker. Kev does not: its written path is paid. Kev-0.8B may fit a free T4, since it fits a 4 GB GPU, but nobody has shown that.
- The labels in most of these tests came from rules or from another model. If a rule can make the label, the rule can also make the decision for free. The model earns its place only on messy text where rules fail.
- If the business has labels, a plain fine-tuned encoder classifier is a serious rival to both decision models. It won on accuracy in the one independent head-to-head. It gives up the "new question with no retraining" feature.

### Gaps

- No source says how many labelled rows a Hinglish task needs. The only data point is 2,078 synthetic rows for an 11-way choice.
- No source timed a Kev fine-tune on a free Colab or Kaggle T4.
- No source fine-tuned any of these models on food-delivery messages.
- The "vegaml" learning path has no Hindi or Hinglish result.
- Julia-1's card says "The training pipeline is not included in this repository". The d1-omni-600M card gives no fine-tuning steps. So the two smallest open rivals (question 6) have no written fine-tuning path that I found.

## 4. Maintenance and risk: last commit, releases, open issues, contributors, stars, who the author is, what the author sells, any paid service needed?

### Takeaway

Both projects are 12 weeks old, very active, and each rests on one person. Neither needs a paid service to run on your own server. The biggest risks are speed of change (Laya shipped 91 releases in 12 weeks and flipped its default engine twice) and one-person control of the weights; the best safety net is that llama.cpp, a large separate project, can now serve both models.

### Cited Findings

#### Kev

- Created 17 Sep 2026. Last push 10 Dec 2026. Not archived. 10,663 stars and 745 forks. (Tier A, conf 0.98) — [GitHub API: jaredpalmer/kev](https://api.github.com/repos/jaredpalmer/kev)
- 3 releases. The weights were last trained for Kev 1.0 on 1 Oct 2026. (Tier A, conf 0.9) — [Kev releases](https://github.com/jaredpalmer/kev/releases); [Kev 1.0 release notes](https://github.com/jaredpalmer/kev/blob/main/docs/releases/kev-1.0.md)
- 27 open and 28 closed issues. 21 open and 227 closed pull requests. (Tier A, conf 0.9) — [Kev issues](https://github.com/jaredpalmer/kev/issues); [Kev pull requests](https://github.com/jaredpalmer/kev/pulls)
- 16 contributors. The owner wrote 327 commits, and 80 of the last 100. A coding bot (`devin-ai-integration[bot]`) wrote 20. (Tier A, conf 0.9) — [Kev contributors](https://api.github.com/repos/jaredpalmer/kev/contributors)
- The author is Jared Palmer. His GitHub profile says "VP Engineering @ Cognition". (Tier A, conf 0.95) — [GitHub API: jaredpalmer](https://api.github.com/users/jaredpalmer)
- What he sells here: nothing. The repo has no paid plan. The written fine-tune and deploy steps use Modal, a paid cloud, and serving is built for GPUs. (Tier A, conf 0.85) — [Kev fine-tune guide](https://github.com/jaredpalmer/kev/blob/main/skills/kev-finetune/README.md)
- A model size between 0.8B and 4B has been asked for and is still open (issue 275, "Expect the Qwen3.5-2B-based Kev."). Support for small devices is also an open request (issue 71, "Embedded Device Support (Jetson) and Profiling"). (Tier A, conf 0.9) — [Kev issue 275](https://github.com/jaredpalmer/kev/issues/275); [Kev issue 71](https://github.com/jaredpalmer/kev/issues/71)

#### Laya

- Created 18 Sep 2026. Last push 9 Dec 2026. Not archived. 36,288 stars and 3,244 forks. (Tier A, conf 0.98) — [GitHub API: NandhaKishorM/laya](https://api.github.com/repos/NandhaKishorM/laya)
- Releases: 91 versions on PyPI since 0.1.0 on 18 Sep 2026. The latest is v0.6.0 of 9 Dec 2026. (Tier A, conf 0.95) — [PyPI: laya](https://pypi.org/pypi/laya/json)
- 286,061 PyPI downloads in the last month. (Tier A for the count, conf 0.9. It includes robots and build servers.) — [pypistats: laya](https://pypistats.org/api/packages/laya/recent)
- 64 open and 177 closed issues. 71 open and 1,273 closed pull requests. (Tier A, conf 0.9) — [Laya issues](https://github.com/NandhaKishorM/laya/issues); [Laya pull requests](https://github.com/NandhaKishorM/laya/pulls)
- 175 contributors. The owner wrote 1,239 commits, and 80 of the last 100. The next two wrote 532 and 318. (Tier A, conf 0.9) — [Laya contributors](https://api.github.com/repos/NandhaKishorM/laya/contributors)
- The weights come from one person. His funding file says: "Both are built and maintained by me, and every checkpoint and benchmark run is paid for out of my own pocket." (Tier A, conf 0.95) — [Laya funding.json](https://github.com/NandhaKishorM/laya/blob/main/funding.json)
- The author is Nandakishor M, in Kerala, India. His GitHub profile says "CEO Embedding Space || Convai Innovations. Former Principal investigator IIT Palakkad Technology IHUB foundation. Udemy AI teacher". (Tier A, conf 0.95) — [GitHub API: NandhaKishorM](https://api.github.com/users/NandhaKishorM)
- What he sells: no paid plan was seen on his company page. He asks for sponsors: $3,000 a month for his time, $1,500 a month for GPU time, and $15,000 once for "Indian and low-resource languages". That last item admits the Indian-language work is not yet funded. (Tier A, conf 0.85) — [Laya funding.json](https://github.com/NandhaKishorM/laya/blob/main/funding.json); [embedding.in](https://embedding.in/)
- A paid hosted Laya exists on a reseller: `convaiinnovations/laya` at $0.0105 per 1M input tokens. (Tier A for "the listing exists", conf 0.9) — [Vercel AI Gateway model list](https://ai-gateway.vercel.sh/v1/models)
- A learning feature is held back from the open package: "Continuous learning (not in this package)". (Tier A, conf 0.9) — [laya-typed-decisions card](https://huggingface.co/convaiinnovations/laya-typed-decisions)
- The default engine changed twice in a few weeks. Version 0.5 added a new LLM-based engine. Version 0.6.0 made the old English encoder the default again. (Tier A, conf 0.85) — [Laya README](https://github.com/NandhaKishorM/laya/blob/main/README.md)
- The Python package now pulls in a second package from the same author (`vegaml>=0.20.8`), plus `torch` and `transformers`. (Tier A, conf 0.9) — [PyPI: laya](https://pypi.org/pypi/laya/json)
- A new version made things worse for some users: open issue 1058 reports more false alarms on harmless and Spanish inputs since v0.4.0. (Tier A, conf 0.85) — [Laya issue 1058](https://github.com/NandhaKishorM/laya/issues/1058)
- Neither Laya nor Kev is peer reviewed. Laya's own paper is a preprint ("From Laya to Vega"). (Tier A, conf 0.85) — [preprints.org 202611.0781](https://www.preprints.org/manuscript/202611.0781/v1)

#### What lowers the risk

- llama.cpp (MIT licence, 138,595 stars, pushed 10 Dec 2026) merged a `/v1/systemone` server for "laya, julia-1, lev, openjev, kev" on 2 Oct 2026. So both models can be served without their authors' Python code. (Tier A, conf 0.95) — [llama.cpp PR 29818](https://github.com/ggml-org/llama.cpp/pull/29818); [GitHub API: llama.cpp](https://api.github.com/repos/ggml-org/llama.cpp)
- The weights are Apache-2.0 files that anyone may copy and keep. (Tier A, conf 0.97) — [Hugging Face API: convaiinnovations/laya](https://huggingface.co/api/models/convaiinnovations/laya); [Hugging Face API: kev-0.8b](https://huggingface.co/api/models/jaredpalmer/kev-0.8b)
- Four outside papers have already audited Laya. Their numbers match the maker's on GPU speed (32 ms), on the 0.766 score (0.767) and on Hindi accuracy (0.43 to 0.47). (Tier A, conf 0.85) — [arXiv 2609.33843](https://arxiv.org/abs/2609.33843); [arXiv 2610.00346](https://arxiv.org/abs/2610.00346); [arXiv 2612.00235](https://arxiv.org/abs/2612.00235); [arXiv 2611.16499](https://arxiv.org/abs/2611.16499)

#### What each main source sells

- Kev's author's profile names his employer as Cognition. He sells nothing in this repo. — [GitHub API: jaredpalmer](https://api.github.com/users/jaredpalmer)
- Laya's author runs two small AI companies, teaches paid courses, asks for sponsors, and has a paid hosted listing. — [GitHub API: NandhaKishorM](https://api.github.com/users/NandhaKishorM); [Laya funding.json](https://github.com/NandhaKishorM/laya/blob/main/funding.json)
- The author of one audit paper states "no affiliation with the model's publisher". — [arXiv 2609.33843](https://arxiv.org/abs/2609.33843)
- Vercel AI Gateway resells model calls by the token. Its list is good proof of a price, not of quality. — [Vercel AI Gateway model list](https://ai-gateway.vercel.sh/v1/models)
- Liquid AI (maker of d1-omni-600M) sells "custom solutions with edge deployment". — [d1-omni-600M card](https://huggingface.co/LiquidAI/d1-omni-600M)
- The Raspberry Pi and laptop reports come from single hobby or personal repos with 0 to 49 stars. One states it is "an independent runtime project, not an official Convai Innovations release". — [m0rphtail/papaya](https://github.com/m0rphtail/papaya)

### Inferences

- Bus factor is one for both. Kev: one person and a coding bot. Laya: many helpers on the code, but one person trains every checkpoint and pays for it himself.
- Stars are a weak sign here. Laya has 36,288 stars after 12 weeks, and its Hugging Face page shows 5,894 likes for 18,820 downloads. That looks like hype more than use. The PyPI download count and the four outside audits are better signs that people really run it.
- The practical risk with Laya is change, not neglect. 91 releases in 12 weeks means an upgrade can change answers. A business should pin one version and one checkpoint file, keep its own copy of the weights, and re-run its own test set before any upgrade.
- The practical risk with Kev is that it is a GPU-first, English-first project. Nothing in its plan points at small CPU servers or Indian languages.
- Neither model needs a paid service to run. The only paid step in either written path is Kev's fine-tuning on Modal.
- Kev's author's employer makes an AI coding agent, and a coding bot is a listed contributor. A likely motive for the repo is to show that agent's work. This is my reading, not a fact from a page read today.

### Gaps

- The Laya README claims use inside big projects (Microsoft PyRIT, NVIDIA, LiteLLM, Unsloth, Ollama). I did not verify any of these. UNVERIFIED.
- I did not see what the "Refund policy" link on embedding.in is for, or what the held-back "continuous learning" feature will cost.
- I did not review the security of `laya-serve` beyond the note that it has no password by default.
- No source says whether Kev will get new weights after 1.0, or a Hindi version.
- An earlier note of mine said the Kev README carries the words "Built with Devin". I could not find those words in my saved copy. Treat as UNVERIFIED.

## 5. How do the open models compare with hosted decision APIs sold per million input tokens? What do the open ones lack?

### Takeaway

Hosted decision APIs are already very cheap (about $0.01 to $0.14 per million input tokens, output free) and the best of them are far more accurate with no training than any small open model. The open models win only on things a host cannot give: your own fine-tuning and calibration, data that never leaves your server, and no vendor to depend on. Neither Laya nor Kev is on the Artificial Analysis decision index, so there is no neutral score for them.

### Cited Findings

#### What the hosted ones cost and how fast they are

- Artificial Analysis runs a "Decision Index v2.1" for this model class. It mixes six tests: AA-Paperclip 30%, EvalSafe-O*NET-AA 15%, AA-Omniscience-Decision 15%, HLE-MultiChoice 15%, AA-Symmetry 15% and When2Call 10%. (Tier B, conf 0.9) — [Artificial Analysis Decision Index](https://artificialanalysis.ai/evaluations/artificial-analysis-decision-index)
- Laya, Kev, Julia-1 and d1-omni-600M do not appear on that page (0 matches in the page data). NOT FOUND. (Tier B, conf 0.9) — [Artificial Analysis Decision Index](https://artificialanalysis.ai/evaluations/artificial-analysis-decision-index)
- Jev 1.14 on that index: score 66.2, cost $156.2 per 1 million tasks, median time 92 ms per task. Its picks are not well calibrated either: where its mean confidence was 0.849, its accuracy was 0.696. (Tier B, conf 0.85) — [Artificial Analysis Decision Index](https://artificialanalysis.ai/evaluations/artificial-analysis-decision-index)
- The top of the same index: SubQ Snap 1.3 scores 76.9 ($136.9 per 1M tasks, 138 ms). Liquid d1.3-ultra scores 76.4 ($133.0, 191 ms). The cheapest listed is Celeris-1.1 Decision: 62.0 at $13.7 per 1M tasks and 61 ms. (Tier B, conf 0.85) — [Artificial Analysis Decision Index](https://artificialanalysis.ai/evaluations/artificial-analysis-decision-index)
- Ordinary LLMs on the same index reach the same scores but cost and wait far more: Claude Haiku 5.5 (Max) scores 76.5 at $6,218 per 1M tasks and 32 seconds per task. (Tier B, conf 0.85) — [Artificial Analysis Decision Index](https://artificialanalysis.ai/evaluations/artificial-analysis-decision-index)
- Prices on one public reseller list, per 1M input tokens, output free: Jev (`typesafe-ai/jev-1.13.0` and `jev-1.14.0`) $0.042. Hosted Laya $0.0105. Baseten Joey-1 $0.01. Perplexity Decider Flash v1.3 $0.01. Liquid d1.2 $0.02. Microsoft Decision 1.1 $0.042. Google Gemini Decision 1 $0.10. OpenAI GPT-6 Luna Decisions $0.10. HeyGen Decision 1 $0.14. (Tier A for "this reseller lists this price", conf 0.9) — [Vercel AI Gateway model list](https://ai-gateway.vercel.sh/v1/models)
- The requester's "$0.042 per 1M input tokens" for Jev is confirmed on that reseller list. It is NOT confirmed on OpenRouter: OpenRouter's public model list showed only `typesafe/jev-router`. (Tier A, conf 0.85) — [Vercel AI Gateway model list](https://ai-gateway.vercel.sh/v1/models); [OpenRouter model list](https://openrouter.ai/api/v1/models)
- TypeSafe's own API page lists the question types (`noul`, `choice` with 1 to 255 options, `score` with 1 to 10 levels, `box` for images) and says "Output tokens are currently free of charge". It shows no price, no speed, no languages and no fine-tuning. (Tier A, conf 0.9) — [TypeSafe API docs](https://docs.typesafe.ai/api)
- The requester's "70 to 300 ms" for Jev is UNVERIFIED as a range. Measured values found: 92 ms per task (Artificial Analysis), 138 ms median and 183 ms p95 (an independent paper), 236 to 276 ms p50 (quoted by Laya's maker), 314 ms median with the network trip (a community test). (Tier B, A, A, P; conf 0.7 that real use lands between 90 and 320 ms) — [Artificial Analysis Decision Index](https://artificialanalysis.ai/evaluations/artificial-analysis-decision-index); [arXiv 2610.00346](https://arxiv.org/abs/2610.00346); [Laya BENCHMARKS.md](https://github.com/NandhaKishorM/laya/blob/main/BENCHMARKS.md); [yzfly/edgejev](https://github.com/yzfly/edgejev)
- Laya's maker says Jev took "364 ms a request from India". A rival measured this, so treat it with care. (Tier A, a rival's own measure, conf 0.5) — [Laya model card](https://huggingface.co/convaiinnovations/laya)

#### Head to head

- One independent paper ran them side by side on the typed-decisions test with a rented L4 GPU. Cost per 1,000 decisions and median time: Jev 1.13.0 API $0.0079 and 138 ms. Laya English $0.0016 and 60 ms. Laya multilingual $0.0009 and 32 ms. Kev-0.8B $0.0025 and 84 ms. Kev-9B $0.0147 and 590 ms. (Tier A, independent preprint, conf 0.85) — [arXiv 2610.00346](https://arxiv.org/abs/2610.00346)
- Accuracy with no training, same paper: Jev 0.732, Kev-9B 0.712, Kev-0.8B 0.451, "both Laya checkpoints near 0.366". And "Both Laya checkpoints stay near chance on Banking77". (Tier A, independent preprint, conf 0.85) — [arXiv 2610.00346](https://arxiv.org/abs/2610.00346)
- Even the hosted leader has clear limits. "A guaranteed 5 percent risk leaves Jev 0.528 of the intent decisions, and an in-scope threshold still accepts 0.310 of out-of-scope requests". Swapping the yes and no wording flipped 50.5 answers per hundred for Jev. (Tier A, independent preprint, conf 0.85) — [arXiv 2610.00346](https://arxiv.org/abs/2610.00346)

#### What the open ones lack, and what the hosted ones lack

- Open models lack accuracy without training. Kev-0.8B is 28 points behind Jev zero-shot and Laya is about 37 points behind (0.451 and 0.366 against 0.732). (Tier A, independent preprint, conf 0.85) — [arXiv 2610.00346](https://arxiv.org/abs/2610.00346)
- Open models lack trust at a fixed error budget. Kev-0.8B can automate 0.14 of decisions at 5% error; Jev can automate 0.70. (Tier A, author-reported by Kev's maker, conf 0.8) — [Kev README](https://github.com/jaredpalmer/kev/blob/main/README.md)
- Open models lack long lists and long inputs. Jev takes 1 to 255 options and a 32,000-token state on the reseller listing. Laya works best under about 20 options and reads 512 or 1,024 tokens by default. Kev-0.8B is validated to 8,192 tokens. (Tier A, conf 0.85) — [TypeSafe API docs](https://docs.typesafe.ai/api); [Vercel AI Gateway model list](https://ai-gateway.vercel.sh/v1/models); [Laya BENCHMARKS.md](https://github.com/NandhaKishorM/laya/blob/main/BENCHMARKS.md); [Kev-0.8B model card](https://github.com/jaredpalmer/kev/blob/main/docs/model-cards/kev-0.8b.md)
- Open Laya and Kev lack image input. The hosted Jev listing is text plus image. (Tier A, conf 0.85) — [Vercel AI Gateway model list](https://ai-gateway.vercel.sh/v1/models)
- Hosted models lack teaching. Kev's guide: "A hosted model cannot be recalibrated to your data". Laya's card: "Jev cannot be taught, only prompted". Both lines come from makers of open rivals. (Tier A, a rival's opinion, conf 0.7) — [Kev fine-tune guide](https://github.com/jaredpalmer/kev/blob/main/skills/kev-finetune/README.md); [Laya model card](https://huggingface.co/convaiinnovations/laya)

### Inferences

- Cost is not a reason to self-host at small volume. Worked example with an assumed 300 input tokens per decision: at $0.042 per 1M tokens, one decision costs about $0.0000126, so 100,000 decisions a month cost about $1.26. The independent paper's $0.0079 per 1,000 decisions gives the same size of number (about $0.79 per 100,000).
- The honest reasons to self-host are different: customer text stays on the business's own server, the model can be fine-tuned and recalibrated on the business's own labels, there is no network trip, and there is no vendor who can change the model or the price.
- A hosted call from India adds a network trip that a self-hosted model does not. But on a 4-core CPU the self-hosted model itself may take 200 ms or more, so self-hosting is not sure to be faster. Only a test on the box can say.
- Without labels, the hosted model is the more accurate choice by a wide margin. With a few thousand labels, a fine-tuned small model can match or beat it on that one job (0.766 and 0.793 against 0.727 to 0.732 on typed-decisions).
- There is no neutral scoreboard for the small open models. Every accuracy number for them comes from a maker, a preprint or a hobby repo.

### Gaps

- TypeSafe's own price page was not found. The $0.042 figure comes from a reseller's list.
- No source measured hosted-API speed from India except a rival's one line.
- Rate limits, uptime and data-retention terms of the hosted APIs were not checked here. A sibling notes file in this folder covers the hosted API.
- The hosted APIs' Hindi and Hinglish accuracy was not found.

## 6. Which alternatives are worth knowing for the same jobs (licence, size, CPU speed), and which have real Hindi or Hinglish results?

### Takeaway

The closest open rivals of the same kind are Julia-1 (144M, Apache-2.0, 75% on an 18-way Hindi test, about half a second on a Raspberry Pi 4) and d1-omni-600M (587M, free only under $10M yearly revenue). Among the classic tools, real Hinglish results exist only for HingBERT and MuRIL, and real Hindi results for mDeBERTa NLI, IndicBERT v2, MuRIL and GLiNER. Almost none of them publish a CPU speed.

### Cited Findings

#### Other open decision models of the same kind (choice, score, yes/no in one pass)

- **Julia-1** (Supersonic Labs): 144,292,870 parameters, Apache-2.0, built from mmBERT-small. Same three question types. 2 to 20 options per call. Up to 8,192 tokens (its tests used 1,024). Weights 550.5 MiB in fp32. (Tier A, conf 0.95) — [Julia-1 card](https://huggingface.co/SupersonicLabs/Julia-1); [Hugging Face API: Julia-1](https://huggingface.co/api/models/SupersonicLabs/Julia-1)
- Julia-1 quantized: the llama.cpp organisation hosts `ggml-org/Julia-1-GGUF` with a Q8_0 file of 168 MB. (Tier A, conf 0.95) — [ggml-org/Julia-1-GGUF](https://huggingface.co/api/models/ggml-org/Julia-1-GGUF/tree/main?recursive=true)
- Julia-1 accuracy, maker-reported: typed-decisions 73.15% (1,463 of 2,000; Jev reference 72.70%). AG News 94 of 100. Banking77 pilot 64 of 100 (Jev reference 87). MASSIVE "scenario" test with 18 labels: 71.50% across 52 languages. (Tier A, vendor-reported, conf 0.75) — [Julia-1 card](https://huggingface.co/SupersonicLabs/Julia-1)
- Julia-1 on Indian languages, same 18-label test, from its metrics file: Hindi 75.2% (2,237 of 2,974), Urdu 69.2%, Bengali 66.3%, Telugu 63.9%, Tamil 61.9%, Kannada 55.6%, Malayalam 55.6%, English 86.75%. (Tier A, vendor-reported, conf 0.75) — [Julia-1 metrics file](https://huggingface.co/SupersonicLabs/Julia-1/blob/main/metrics/accuracy-20260924.json)
- Julia-1 CPU speed, maker's own run: 2,000 questions in 601.7 seconds on 4 threads in fp32, which is about 0.30 seconds a question on long test cases. The CPU model is not named. (Tier A, vendor-reported, conf 0.7) — [Julia-1 CPU run file](https://huggingface.co/SupersonicLabs/Julia-1/blob/main/metrics/typed-cpu-20260926.json)
- Julia-1 on a Raspberry Pi 4 (Q8_0, llama.cpp): about 0.5 s for a short decision and about 2 s for an email with 3 questions, in about 0.7 GB of RAM. The same tester calls it the fastest but the least reliable of three: 8 of 12 test moves right, and it marked a real refund email as spam at 0.8. (Tier P, translated from Italian, conf 0.5) — [trinacria-tech/laya-pi](https://github.com/trinacria-tech/laya-pi)
- Julia-1 limits in its own card: it "cannot be counted on to supply missing facts, solve algebraic equations, or carry a long chain of calculations". And "The training pipeline is not included in this repository." (Tier A, conf 0.9) — [Julia-1 card](https://huggingface.co/SupersonicLabs/Julia-1)
- **d1-omni-600M** (Liquid AI): 587,161,089 parameters. Text, images and up to 30 s of speech. Context 16,384 tokens. 15 language tags, Hindi among them. Scores are calibrated "with per-type temperatures". (Tier A, conf 0.9) — [d1-omni-600M card](https://huggingface.co/LiquidAI/d1-omni-600M); [Hugging Face API: d1-omni-600M](https://huggingface.co/api/models/LiquidAI/d1-omni-600M)
- d1-omni-600M licence: "LFM Open License v1.0". Business use is allowed only while yearly revenue is under 10 million US dollars. (Tier A, conf 0.9) — [d1-omni-600M LICENSE](https://huggingface.co/LiquidAI/d1-omni-600M/blob/main/LICENSE)
- d1-omni-600M speed: the maker gives none ("We don't report inference numbers for d1-omni-600M as it is an early research release"). On a Raspberry Pi 4 it took about 3.5 s for a short decision and about 17 s for a 3-question email, in about 0.85 GB. That tester found it the most accurate of three and about 3 times slower than Laya. (Tier A and P, conf 0.5 for the Pi numbers) — [d1-omni-600M card](https://huggingface.co/LiquidAI/d1-omni-600M); [trinacria-tech/laya-pi](https://github.com/trinacria-tech/laya-pi)
- d1-omni-600M accuracy, maker-reported: MASSIVE intent 86.1, XNLI 74.7, BoolQ 77.7. On a broad "Decision Index 0.2.1" it scores only 15.95, against 28.97 for a 2B model and 48.57 for a 3B model. No Hindi-only number is given. (Tier A, vendor-reported, conf 0.7) — [d1-omni-600M card](https://huggingface.co/LiquidAI/d1-omni-600M)
- Larger open decision models exist but are LLM-sized: `baselabs/joey-1` (2.72B parameters, English), `LiquidAI/d1-Omni-2B` (2.17B, Hindi in its language tags, same revenue-capped licence) and `perplexity-ai/pplx-decider-flash-v1.3` (4.54B, Apache-2.0, over the 4B ceiling). No CPU speed was found for any of them. (Tier A, conf 0.9) — [joey-1](https://huggingface.co/api/models/baselabs/joey-1); [d1-Omni-2B](https://huggingface.co/api/models/LiquidAI/d1-Omni-2B); [pplx-decider-flash-v1.3](https://huggingface.co/api/models/perplexity-ai/pplx-decider-flash-v1.3)

#### ModernBERT and mmBERT fine-tuned as plain classifiers

- ModernBERT-base: Apache-2.0, 149,655,232 parameters, reads up to 8,192 tokens, ships ONNX files including an int8 one. ModernBERT-large: 395,881,664 parameters. (Tier A, conf 0.97) — [ModernBERT-base](https://huggingface.co/api/models/answerdotai/ModernBERT-base); [ModernBERT-large](https://huggingface.co/api/models/answerdotai/ModernBERT-large)
- ModernBERT was trained on 2 trillion tokens "of primarily English data". Its paper gives speed only on an RTX 4090 GPU. It gives no CPU speed. So it is not a Hindi model. (Tier A, conf 0.9) — [arXiv 2412.13663](https://arxiv.org/abs/2412.13663)
- mmBERT-base: MIT licence, 307M parameters (110M outside the word table). mmBERT-small: MIT, 140M (42M outside the word table). Trained on 1,800+ languages. XNLI: base 77.1 (XLM-R base 74.6), small 73.6. (Tier A, conf 0.9) — [arXiv 2509.06888](https://arxiv.org/abs/2509.06888); [mmBERT-base](https://huggingface.co/api/models/jhu-clsp/mmBERT-base); [mmBERT-small](https://huggingface.co/api/models/jhu-clsp/mmBERT-small)
- The mmBERT paper text has no Hindi-only score and no code-mixed or romanized test (0 matches for "Hindi", "code-mix", "transliter"). Its speed claim ("more than 2x faster") is for GPUs. (Tier A, conf 0.8) — [arXiv 2509.06888](https://arxiv.org/abs/2509.06888)
- Laya-multilingual and Julia-1 are both mmBERT with a decision head. So "mmBERT fine-tuned as a classifier" is the same engine with a fixed label list in place of free options. (Tier A, conf 0.9) — [multilingual/rl_agent_config.json](https://huggingface.co/convaiinnovations/laya/raw/main/multilingual/rl_agent_config.json); [Julia-1 card](https://huggingface.co/SupersonicLabs/Julia-1)

#### GLiClass (zero-shot classifier, labels given at run time)

- Apache-2.0. Four sizes in v3.0: edge (32.7M parameters, 131 MB), modern-base (151M, 606 MB), base (187M, 746 MB), large (439M, 1.75 GB). Average zero-shot F1: 0.4873, 0.5571, 0.6556, 0.7001. (Tier A, vendor-reported, conf 0.8) — [gliclass-edge-v3.0 card](https://huggingface.co/knowledgator/gliclass-edge-v3.0)
- Speed is given only on an A6000 GPU: 97.29 examples a second for edge, 25.22 for large. CPU speed is NOT FOUND. (Tier A, conf 0.8) — [gliclass-edge-v3.0 card](https://huggingface.co/knowledgator/gliclass-edge-v3.0)
- The small one is weak on many labels: zero-shot F1 on a banking set is 0.0272 for edge and 0.5574 for large. (Tier A, vendor-reported, conf 0.8) — [gliclass-edge-v3.0 card](https://huggingface.co/knowledgator/gliclass-edge-v3.0)
- A multilingual version exists (`gliclass-x-base`, 279,892,992 parameters). No Hindi-only number was found for it. (Tier A, conf 0.85) — [gliclass-x-base](https://huggingface.co/api/models/knowledgator/gliclass-x-base)
- The paper lists its own limits: "residual calibration differences across datasets, sensitivity under extreme label-text lengths, and variability on fine-grained taxonomies". It calls multilingual use future work. (Tier A, conf 0.85) — [arXiv 2508.07662](https://arxiv.org/abs/2508.07662)

#### GLiNER (pulls names and items out of text; not a classifier)

- `urchade/gliner_multi-v2.1`: Apache-2.0, 288,949,504 parameters. `knowledgator/gliner-x-small`: Apache-2.0, 23 languages with Hindi, has a quantized ONNX file. (Tier A, conf 0.9) — [gliner_multi-v2.1](https://huggingface.co/api/models/urchade/gliner_multi-v2.1); [gliner-x-small](https://huggingface.co/api/models/knowledgator/gliner-x-small)
- Real Hindi result: zero-shot F1 on MultiCoNER is 27.8 in Hindi (ChatGPT 27.3, a trained XLM-R 47.8). English is 41.7. So it works in Hindi but poorly without training. (Tier A, paper, conf 0.85) — [arXiv 2311.08526](https://arxiv.org/abs/2311.08526)

#### SetFit (few-shot classifier on a small sentence model)

- Apache-2.0, maintained (last push 17 Nov 2026). (Tier A, conf 0.95) — [GitHub API: huggingface/setfit](https://api.github.com/repos/huggingface/setfit)
- It needs very few labels: 8 labelled examples per class is the paper's headline setting. "SetFit MPNet takes approximately 30 seconds to train on a p3.2xlarge AWS instance (16GB GPU memory), at a cost of $0.025". (Tier A, paper, conf 0.85) — [arXiv 2209.11055](https://arxiv.org/abs/2209.11055)
- Its multilingual test covers English, German, Japanese, Chinese, French and Spanish. No Hindi. (Tier A, conf 0.85) — [arXiv 2209.11055](https://arxiv.org/abs/2209.11055)
- Small multilingual bodies it can use: `paraphrase-multilingual-MiniLM-L12-v2` (Apache-2.0, 117,654,272 parameters, 50 languages with Hindi, ships an int8 ONNX file built for ARM64) and `multilingual-e5-small` (MIT, about 118M, 94 languages with Hindi). (Tier A, conf 0.95) — [paraphrase-multilingual-MiniLM-L12-v2](https://huggingface.co/api/models/sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2); [multilingual-e5-small](https://huggingface.co/api/models/intfloat/multilingual-e5-small)
- A close cousin did very well in an independent test: a tiny embedding model (BGE-small) plus logistic regression scored 0.937 on Banking77. Laya's benchmark file quotes the hosted Jev at 0.870 on Banking77 with no training. (Tier A, independent preprint, conf 0.85) — [arXiv 2610.00346](https://arxiv.org/abs/2610.00346); [Laya BENCHMARKS.md](https://github.com/NandhaKishorM/laya/blob/main/BENCHMARKS.md)

#### Zero-shot NLI classifiers

- `MoritzLaurer/mDeBERTa-v3-base-mnli-xnli`: MIT licence, 278,812,163 parameters, ships ONNX and quantized ONNX files. Real Hindi result: XNLI accuracy 0.771 in Hindi (English 0.883, Urdu 0.740, average 0.808). (Tier A, model card, conf 0.85) — [mDeBERTa-v3-base-mnli-xnli](https://huggingface.co/MoritzLaurer/mDeBERTa-v3-base-mnli-xnli)
- A sister model trained on more data scores 0.769 in Hindi. Its speed is given only for an A100 GPU (1,115 texts a second). The card warns "mDeBERTa currently does not support FP16". CPU speed is NOT FOUND. (Tier A, model card, conf 0.85) — [mDeBERTa-v3-base-xnli-multilingual-nli-2mil7](https://huggingface.co/MoritzLaurer/mDeBERTa-v3-base-xnli-multilingual-nli-2mil7)
- A smaller one exists: `multilingual-MiniLMv2-L6-mnli-xnli`, MIT, 106,995,589 parameters. (Tier A, conf 0.95) — [multilingual-MiniLMv2-L6-mnli-xnli](https://huggingface.co/api/models/MoritzLaurer/multilingual-MiniLMv2-L6-mnli-xnli)

#### fastText

- MIT licence. The repo is archived. Last push 22 Mar 2024. (Tier A, conf 0.97) — [GitHub API: facebookresearch/fastText](https://api.github.com/repos/facebookresearch/fastText)
- It is the only tool here whose paper gives CPU numbers: "train fastText on more than one billion words in less than ten minutes using a standard multicore CPU, and classify half a million sentences among 312K classes in less than a minute". (Tier A, paper, conf 0.9) — [arXiv 1607.01759](https://arxiv.org/abs/1607.01759)
- Its language-detection model is tiny: 126 MB full or 917 kB compressed, licence CC BY-SA 3.0. The copy on Hugging Face (`facebook/fasttext-language-identification`) is CC-BY-NC-4.0, which is not for business use. (Tier A, conf 0.9) — [fastText language identification](https://fasttext.cc/docs/en/language-identification.html); [fasttext-language-identification](https://huggingface.co/api/models/facebook/fasttext-language-identification)
- No Hindi or Hinglish classification score for fastText was read. (Tier A, conf 0.8) — [arXiv 1607.01759](https://arxiv.org/abs/1607.01759)

#### IndicBERT, MuRIL and HingBERT (made for Indian languages)

- IndicBERT v2 (`ai4bharat/IndicBERTv2-MLM-only`): MIT licence, 278M parameters, 24 Indian languages. Results after fine-tuning, as averages over Indian languages with Hindi among them (IndicXTREME): sentiment 88.3, IndicXNLI 73.0, MASSIVE intent 78.8. MuRIL on the same tests: 85.1, 72.4, 77.2. XLM-R: 84.0, 69.7, 66.6. mBERT: 69.5, 54.7, 13.2. (Tier A, paper, conf 0.85) — [arXiv 2212.05409](https://arxiv.org/abs/2212.05409); [IndicBERTv2-MLM-only](https://huggingface.co/api/models/ai4bharat/IndicBERTv2-MLM-only)
- The IndicBERT v2 paper text has no code-mixed or romanized test (0 matches). Its repo was last pushed on 6 Apr 2025. (Tier A, conf 0.8) — [arXiv 2212.05409](https://arxiv.org/abs/2212.05409); [GitHub API: AI4Bharat/IndicBERT](https://api.github.com/repos/AI4Bharat/IndicBERT)
- MuRIL (`google/muril-base-cased`): Apache-2.0. It was trained on purpose with text typed in Latin letters. Real result on test sets rewritten into Latin letters (average over Indian languages, not Hindi alone): MuRIL 48.9 against mBERT 21.1 (XNLI 64.7 against 39.2). Its Hugging Face files were last changed in 2022. (Tier A, paper, conf 0.85) — [arXiv 2103.10730](https://arxiv.org/abs/2103.10730); [muril-base-cased](https://huggingface.co/api/models/google/muril-base-cased)
- HingBERT (`l3cube-pune/hing-bert`): CC-BY-4.0 licence (business use allowed with credit), 109,514,810 parameters, last changed 20 Jul 2023. It was pre-trained on 52.93 million real Hinglish tweets in Latin letters. (Tier A, conf 0.9) — [arXiv 2204.08398](https://arxiv.org/abs/2204.08398); [hing-bert](https://huggingface.co/api/models/l3cube-pune/hing-bert)
- HingBERT is the one real Hinglish result set found. GLUECoS sentiment F1 on Roman-script Hinglish: HingRoBERTa 66.43, HingBERT 63.72, XLM-R 61.57, plain BERT 59.16, mBERT 58.42. Named entities: HingBERT 81.80. (Tier A, paper by the model's makers, conf 0.8) — [arXiv 2204.08398](https://arxiv.org/abs/2204.08398)

#### Small rerankers (score how well a text fits a query; can act as a yes/no or a ranking step)

- `Alibaba-NLP/gte-multilingual-reranker-base`: Apache-2.0, 305,959,681 parameters, 8,192 tokens, 75 language tags with Hindi, last changed 21 Nov 2026. (Tier A, conf 0.95) — [gte-multilingual-reranker-base](https://huggingface.co/api/models/Alibaba-NLP/gte-multilingual-reranker-base)
- `BAAI/bge-reranker-v2-m3`: Apache-2.0, 567,755,777 parameters, multilingual, no ONNX file in its repo. (Tier A, conf 0.95) — [bge-reranker-v2-m3](https://huggingface.co/api/models/BAAI/bge-reranker-v2-m3)
- `jinaai/jina-reranker-v2-base-multilingual`: CC-BY-NC-4.0. That licence is NOT free for a business. (Tier A, conf 0.95) — [jina-reranker-v2-base-multilingual](https://huggingface.co/api/models/jinaai/jina-reranker-v2-base-multilingual)
- `cross-encoder/ms-marco-MiniLM-L6-v2`: Apache-2.0, 22,714,113 parameters, English only, ships an int8 ONNX file built for ARM64. Its speed is given for a V100 GPU (1,800 documents a second). (Tier A, conf 0.9) — [ms-marco-MiniLM-L6-v2](https://huggingface.co/cross-encoder/ms-marco-MiniLM-L6-v2)
- No Hindi reranking score and no CPU speed were found for any of these. NOT FOUND. (Tier A, conf 0.8) — [gte-multilingual-reranker-base](https://huggingface.co/api/models/Alibaba-NLP/gte-multilingual-reranker-base)

#### Which have real Hindi or Hinglish results (summary of the lines above)

- Real Hinglish (Latin-letter Hindi): HingBERT family on GLUECoS, and MuRIL on transliterated test sets. One hobby test of fine-tuned Laya (71.1% on 45 commands). Nothing else. — [arXiv 2204.08398](https://arxiv.org/abs/2204.08398); [arXiv 2103.10730](https://arxiv.org/abs/2103.10730); [dockndevai eval.json](https://raw.githubusercontent.com/dockndevai/pi-meeting-assistant/HEAD/arm/eval.json)
- Real Hindi (Devanagari): Laya-multilingual 0.43 to 0.47 on 20-way intent with no training. Julia-1 75.2% on 18-way scenario. mDeBERTa NLI 0.77 on XNLI. IndicBERT v2 and MuRIL after fine-tuning (averages over Indian languages). GLiNER 27.8 F1 for names. — [arXiv 2612.00235](https://arxiv.org/abs/2612.00235); [Julia-1 metrics file](https://huggingface.co/SupersonicLabs/Julia-1/blob/main/metrics/accuracy-20260924.json); [mDeBERTa-v3-base-mnli-xnli](https://huggingface.co/MoritzLaurer/mDeBERTa-v3-base-mnli-xnli); [arXiv 2212.05409](https://arxiv.org/abs/2212.05409); [arXiv 2311.08526](https://arxiv.org/abs/2311.08526)
- No Hindi-only or Hinglish number found: Kev, mmBERT itself, ModernBERT (English), GLiClass, SetFit, fastText, the rerankers, d1-omni-600M. — [Kev-0.8B model card](https://github.com/jaredpalmer/kev/blob/main/docs/model-cards/kev-0.8b.md); [arXiv 2509.06888](https://arxiv.org/abs/2509.06888); [arXiv 2508.07662](https://arxiv.org/abs/2508.07662); [arXiv 2209.11055](https://arxiv.org/abs/2209.11055)

### Inferences

- For a 4-core ARM box, size is the best guide we have. The models at or under about 150M parameters (Julia-1, the MiniLM bodies for SetFit, HingBERT, the small NLI model) are the ones likely to answer a short message in well under a second. This comes from parameter counts and the Raspberry Pi timings, not from a test on the box.
- The evidence points to a split by job. Where the labels are fixed and the business has examples (order status, refund, complaint type), a small fine-tuned classifier is the safest and fastest pick. Where the options change from call to call, a decision model (Julia-1 or Laya-multilingual) is the right shape.
- Zero-shot NLI runs the model once for each label. Ten labels mean ten passes. On a slow CPU that makes it the costliest zero-shot choice, even though its Hindi score is the best documented.
- fastText is the natural first filter on a small CPU: language and script detection, and very simple routing. Its code is frozen (archived), which also means it will not change under you.
- The models with real Hinglish data are old and no longer updated (MuRIL 2022, HingBERT 2023). The new, maintained ones (mmBERT, 2025) have no Hinglish numbers. So every candidate needs the business's own Hinglish test set before it is trusted.
- Three licence traps sit in this list: the Jina reranker (non-commercial), the Hugging Face copy of the fastText language model (non-commercial), and d1-omni (free only under $10M yearly revenue).
- Julia-1's Hindi score (75.2%, 18 labels) and Laya-multilingual's (0.46, 20 options) are from different tests. They cannot be compared directly.

### Gaps

- CPU speed is not published for GLiClass, the NLI models, SetFit bodies, the rerankers, IndicBERT v2, MuRIL or HingBERT in anything I read.
- No Hinglish result was found for mmBERT, GLiClass, SetFit, the NLI models or the rerankers.
- No source compares Julia-1, Laya-multilingual and a fine-tuned mmBERT or MuRIL classifier on one Hindi or Hinglish test.
- Julia-1's card does not say what data it was trained on, so its 73% and 75% may be on data like its training data. It also does not say who Supersonic Labs is or what it sells.
- I did not read the model cards of joey-1, d1-Omni-2B or pplx-decider-flash beyond their Hugging Face summary data.

## 7. The opposite view: where do small encoder classifiers and small decision models fail?

### Takeaway

Independent audits agree that these small models are fast but brittle: their confidence is not a probability, their answers change when the options are reordered or grow past about 20, they do not transfer to new tasks without labels, and they fail quietly on long inputs, on reasoning and on weak languages. They are safe only on short text with a few clear options, after fine-tuning and recalibration on the business's own data, with a fallback for the cases they are unsure of.

### Cited Findings

#### Credible critical sources

- An independent audit of Laya (one author, one laptop GPU, Laya 0.3.10): "Laya is confident but not calibrated, and in no consistent direction... its own shipped temperatures make them worse in both directions". (Tier A, independent preprint, conf 0.85) — [arXiv 2612.00235](https://arxiv.org/abs/2612.00235)
- Same audit: a general 8B LLM (Qwen3-8B) was "6 to 34 points more accurate" than Laya. Using Laya first and the LLM only when Laya is unsure "saves 11 to 49% of LLM compute", but "only where Laya is itself competent". On Hindi the saving was 11%. (Tier A, independent preprint, conf 0.8) — [arXiv 2612.00235](https://arxiv.org/abs/2612.00235)
- A second audit, by an author with "no affiliation with the model's publisher": the fine-tuned checkpoint shows "no zero-shot transfer (accuracy 0.617)" on data outside its training set, and its confidence gate "misses its 10% accepted-set error target". (Tier A, independent preprint, conf 0.85) — [arXiv 2609.33843](https://arxiv.org/abs/2609.33843)
- A third: "Without labels, no decision model is significantly more accurate than Jev", and with labels a plain fine-tuned DeBERTa-v3-large beats all of them on every labelled test but one. (Tier A, independent preprint, conf 0.85) — [arXiv 2610.00346](https://arxiv.org/abs/2610.00346)
- A fourth shows that one overall calibration number hides trouble: the pooled error was 0.073, but the average over question kinds was 0.143, and 12-option questions were over-confident by 0.22. (Tier A, independent preprint, conf 0.8) — [arXiv 2611.16499](https://arxiv.org/abs/2611.16499)
- A peer-reviewed study of the base models (IJCNLP-AACL 2025) found that the newer ModernBERT is not simply better: "the previous model generation [DeBERTaV3] remains superior in sample efficiency and overall benchmark performance, with ModernBERT's primary advantage being its support for long context, faster training, and inference speed." (Tier A, peer-reviewed paper, conf 0.9) — [arXiv 2504.08716](https://arxiv.org/abs/2504.08716)
- An older peer-reviewed paper (EMNLP 2020) names the root problem for all fine-tuned encoders: "Fine-tuned pre-trained language models can suffer from severe miscalibration for both in-distribution and out-of-distribution (OOD) data due to over-parameterization." (Tier A, peer-reviewed paper, conf 0.9) — [arXiv 2010.11506](https://arxiv.org/abs/2010.11506)

#### Long inputs

- With Laya-multilingual's default limit of 1,024 tokens, extra text is cut off and accuracy drops: 19 of 20 right on short requests, 13 of 20 with 1,000 filler tokens, 7 of 20 with 2,000 or more. (Tier A, a contributor's report in the repo, conf 0.75) — [benchmarks/results/cpu](https://github.com/NandhaKishorM/laya/blob/main/benchmarks/results/cpu/README.md)
- With the limit raised to 8,192 tokens it holds 16 to 18 of 20 up to about 4,000 tokens, then falls to 8 of 20 near 7,000 tokens. And it gets slow: 4.05 s at about 4,000 tokens and 10.8 s at about 7,000 tokens on a fast laptop CPU. (Tier A, same report, conf 0.75) — [benchmarks/results/cpu](https://github.com/NandhaKishorM/laya/blob/main/benchmarks/results/cpu/README.md)
- A fine-tuned Kev-0.8B that scored 88% to 100% on short inputs scored 44.9% (206 of 459) on long chat histories. (Tier P, conf 0.5) — [turbo998/AIPC-Decision-Model-Finetune](https://github.com/turbo998/AIPC-Decision-Model-Finetune)
- A separate study of long-text classification in five languages found "no particular advantage for the Longformer model", a long-input encoder. (Tier A, paper, conf 0.75) — [arXiv 2509.10199](https://arxiv.org/abs/2509.10199)

#### Reasoning over many facts, and knowledge

- Kev-0.8B scores 0.35 on date arithmetic (Jev 0.95), 0.422 on combining rules and 0.230 on MMLU-Pro. (Tier A, author-reported, conf 0.85) — [Kev-0.8B model card](https://github.com/jaredpalmer/kev/blob/main/docs/model-cards/kev-0.8b.md)
- Julia-1's makers say it "cannot be counted on to supply missing facts, solve algebraic equations, or carry a long chain of calculations". (Tier A, conf 0.9) — [Julia-1 card](https://huggingface.co/SupersonicLabs/Julia-1)
- Even the hosted leader is weak here. On the Artificial Analysis index Jev 1.14 gets 12.8% on the hard multiple-choice test (HLE) and 31.6% on the knowledge test. (Tier B, conf 0.85) — [Artificial Analysis Decision Index](https://artificialanalysis.ai/evaluations/artificial-analysis-decision-index)
- Laya ignores the word "not" in at least one reported case, at 0.9998 confidence. (Tier A, conf 0.9) — [Laya issue 377](https://github.com/NandhaKishorM/laya/issues/377)

#### New labels with no data

- Laya's base checkpoints score 0.362 and 0.352 on the typed-decisions test, below the 0.461 of always guessing the most common answer. (Tier A, author-reported, conf 0.85) — [Laya BENCHMARKS.md](https://github.com/NandhaKishorM/laya/blob/main/BENCHMARKS.md)
- With many labels they collapse: 0.425 on the 77-label Banking77 for Laya, 0.0272 F1 for the small GLiClass on a banking set, and 64 of 100 for Julia-1 even with a shortlist helper. (Tier A, maker-reported, conf 0.8) — [Laya BENCHMARKS.md](https://github.com/NandhaKishorM/laya/blob/main/BENCHMARKS.md); [gliclass-edge-v3.0 card](https://huggingface.co/knowledgator/gliclass-edge-v3.0); [Julia-1 card](https://huggingface.co/SupersonicLabs/Julia-1)
- Answers depend on the order of the options: "only 28% of items keep their answer across 11 orderings", and accuracy "falls from 79% to 46% between 20 and 40 options". (Tier A, independent preprint, conf 0.85) — [arXiv 2612.00235](https://arxiv.org/abs/2612.00235)

#### Calibration drift

- Kev's own card: "Accuracy and calibration shift under domain change, and more at this size than at larger ones." (Tier A, conf 0.9) — [Kev-0.8B model card](https://github.com/jaredpalmer/kev/blob/main/docs/model-cards/kev-0.8b.md)
- Laya's direction of error flips from task to task (over-confident on most, under-confident on a routing task and on the fine-tuned checkpoint). (Tier A, conf 0.85) — [Laya BENCHMARKS.md](https://github.com/NandhaKishorM/laya/blob/main/BENCHMARKS.md); [arXiv 2609.33843](https://arxiv.org/abs/2609.33843)
- Laya's built-in "this input looks unfamiliar" flag is not usable as an alarm: it "also fired on 71% of normal banking77 rows". (Tier A, author-reported, conf 0.85) — [laya-typed-decisions card](https://huggingface.co/convaiinnovations/laya-typed-decisions)
- Language makes it worse. On the same 20-way test, the multilingual checkpoint's calibration error is 0.368 in Hindi and 0.233 in English. (Tier A, author-reported, conf 0.8) — [Laya BENCHMARKS.md](https://github.com/NandhaKishorM/laya/blob/main/BENCHMARKS.md)

#### Where they do work (the other side of the opposite view)

- Short text with a few clear labels: Laya scores 0.950 on 4-label news topics, above the hosted Jev's 0.910. (Tier A, author-reported, conf 0.8) — [Laya BENCHMARKS.md](https://github.com/NandhaKishorM/laya/blob/main/BENCHMARKS.md)
- After fine-tuning on the business's own kind of data: 0.362 to 0.766 for Laya, and 43% to 88% for Kev-0.8B on changed data in one outside test. (Tier A and P, conf 0.7) — [Laya BENCHMARKS.md](https://github.com/NandhaKishorM/laya/blob/main/BENCHMARKS.md); [turbo998/AIPC-Decision-Model-Finetune](https://github.com/turbo998/AIPC-Decision-Model-Finetune)

### Inferences

- The safe zone is narrow and clear: a short message, one question, a handful of options with plain names, a model fine-tuned on the business's own labelled rows, and a temperature refit on rows it has not seen.
- The unsafe zone for a food-delivery business: long chat histories, anything that needs dates or sums (was the order late, how much to refund), a brand-new label with no examples, and any message with "not" or sarcasm. Facts like time and money should be checked by code. The model should only read the text.
- A confidence threshold set on English messages will not hold for Hindi or Hinglish messages. Each language needs its own threshold from its own test rows.
- Money decisions (refund, compensation) should not be automated on the model's confidence alone. Even the hosted leader can automate only about half of intent decisions at a 5% risk, and a small open model far fewer.
- Calibration is not a one-time job. New menus, new offers and new slang shift the inputs. The test set and the temperature need a re-check on a schedule, and after every model upgrade.
- The fairest summary of the critics: these models are a cheap first filter that hands the hard cases to a rule, a bigger model or a person. They are not a replacement for those.

### Gaps

- Every audit of these new decision models is a preprint, and most have one author. None is peer reviewed yet.
- No outside audit of Julia-1 or d1-omni-600M was found. Kev appears in only one outside paper.
- No critical source tested Hinglish, and none tested food-delivery or customer-support text in Indian languages.
- No first-hand report from a business running any of these models in production was found.
- How a fine-tuned small model's accuracy holds up over months of real traffic is not covered by any source read.
