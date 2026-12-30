# `vsallm-dev`: Public-Dataset Multi-Turn Development Benchmark (`cases/vsallm-dev`)

30 December 2026 (Owner decision, 30 December 2026). Deterministic multi-turn public-dataset development evaluation set and non-LLM scorer for `vsaLLM`.

**Status: development set, failures are read. Never copy a case into a batch; check 5-word overlaps with every batch.**

## Provenance, `train`-Only Guarantee & Banned-Dataset Exclusion

- **Zero LLM-invented conversations:** Every item in `conversations.jsonl` (**605 conversations**, `55 × 11` kinds) and `fact-reading-40.jsonl` (**40 verbatim sentences**) is built deterministically by [`build-vsallm-dev.py`](build-vsallm-dev.py) (`seed = 20261230`) from public upstream datasets preserving upstream wording. Raw downloaded slices are cached outside git in `/tmp/vsallm-dev-cache/`.
- **`train` splits ONLY:** Every single upstream row comes strictly from `split: "train"` (or non-eval WordNet 3.1 / ConceptNet 5.7 OMCS lexical graphs, or official `asaparov/prontoqa` generated deterministically with fresh disjoint train seeds `20261230` / `20261231`, disjoint from ProntoQA's paper evaluation seed `62471893`). Zero `test`, `validation`, `val`, or `dev` splits are ever fetched or read, protecting the reviewer's sealed `test`/`validation` evaluation set.
- **Explicit exclusion of `MC-TACO`, `TimeDial`, and `ASDiv`:** Upstream provenance auditing showed that `CogComp/MCTACO` (`dev_3783.tsv` + `test_9442.tsv` only), `google-research-datasets/TimeDial` (`test.json` only), and `EleutherAI/asdiv` (`validation`/`test` only) never published an official `train` split, and third-party HuggingFace mirrors (`EllieS/mctaco_data`, `EllieS/time_dial_hf`) relabeled upstream `test` rows as `"train"`. All three (and their mirrors) are programmatically blocked; temporal reasoning uses CogComp's official `train` split in `tasksource/tracie` + `Muennighoff/babi` Task 14 (`train`), and arithmetic uses `openai/gsm8k` (`main/train`) + `MU-NLPC/Calc-mawps` (`original-splits/train`).
- **Strictly banned datasets (`PASS`):** **BATS**, the **Google analogy set**, **SAT analogies**, and **BIG-bench** are strictly forbidden. Both [`build-vsallm-dev.py`](build-vsallm-dev.py) and [`score-vsallm-dev.mjs`](score-vsallm-dev.mjs) run programmatic assertions verifying zero occurrence of any banned source across [`sources.json`](sources.json), [`conversations.jsonl`](conversations.jsonl), and [`fact-reading-40.jsonl`](fact-reading-40.jsonl).
- **5-word overlap hygiene (`0` overlaps):** During sampling, `build-vsallm-dev.py` loads all turns and sliding 5-word n-grams from every `sop-llm-dataset/datasets/common/simulation/batches/vsallm-*` batch (`vsallm-core-v1`, `vsallm-everyday-v2`) and `vsaLLM/eval/independent-everyday-val.jsonl`, rejecting any candidate with a consecutive 5-word overlap or exact turn match, and verified via `wireVM-webmeet/tools/check-batch.py`.

## Files

| File | Description | Rows |
| --- | --- | ---: |
| [`conversations.jsonl`](conversations.jsonl) | 11-kind multi-turn conversation evaluation set (`55` rows per kind). Inference receives `turns` only; `goldKind`, `goldAnswers`, `rivalAnswers`, and `expectedMeta` stay strictly outside inference. | 605 |
| [`fact-reading-40.jsonl`](fact-reading-40.jsonl) | **Seen development material (built on Review 13 examples / development failure inspection):** 40 verbatim sentences from the selected PersonaChat (`train`, 20) and SGD/MultiWOZ (`train`, 20) items with expected `{ owner, aliases, field, value, unit }` entries in `workingMemory` for policy-free checking of `Reading -> Retrieval` (`buildWorkingMemory`). | 40 |
| [`build-vsallm-dev.py`](build-vsallm-dev.py) | Deterministic reproducible builder (`python3 build-vsallm-dev.py`). | — |
| [`score-vsallm-dev.mjs`](score-vsallm-dev.mjs) | Deterministic non-LLM word/number-boundary & conclusion-span provenance scorer (`node score-vsallm-dev.mjs ...`). | — |
| [`run-qwen3-1.7b.mjs`](run-qwen3-1.7b.mjs) | Resumable `Qwen3-1.7B-Q8_0.gguf` native-thinking baseline runner (`temperature: 0`, `max_tokens: 8192`, `90s` per-conversation `AbortSignal` timeout, 25-row checkpoints, `EXIT` cleanup, yields to `fit_vsallm`). | — |
| [`sources.json`](sources.json) | Upstream dataset IDs, URLs, commit SHAs, `split: "train"`, exact row counts, licences, non-train exclusions, and `bannedDatasetsChecked`. | — |
| [`manifest.json`](manifest.json) | SHA-256 digests and exact row counts of `conversations.jsonl`, `fact-reading-40.jsonl`, `score-vsallm-dev.mjs`, and `run-qwen3-1.7b.mjs`. | — |

## Composition of `conversations.jsonl` (11 Kinds × 55 = 605 Conversations)

Uniform schema per JSONL row:
`{ id, kind, sourceDataset, sourceSplit: "train", sourceItemId, turns: [...], goldKind, goldAnswers: [...], rivalAnswers: [...], expectedMeta: {...} }`

| # | Kind | Rows | Upstream `train` Sources & Structure |
| ---: | --- | ---: | --- |
| 1 | `told_facts_persona` | 55 | `AlekseyKorshuk/persona-chat` (`train`) & `nayohan/multi_session_chat` (`train`): 38 multi-turn told-fact recall items (queried in different wording; `rivalAnswers` = other facts told in the same conversation) + 17 `untold_personal` items asking a never-told personal attribute. |
| 2 | `slot_corrections` | 55 | `dstc8-schema-guided-dialogue` (`train`, 30) & `MultiWOZ_2.2` (`train`, 25): verbatim user turns where a slot is stated and later explicitly updated by the user, followed by a slot recall question (`goldAnswers` = final slot value; `rivalAnswers` = superseded earlier slot values). |
| 3 | `kinship_chains` | 55 | `tasksource/clutrr` (`train`): stratified 2-, 3-, and 4-hop kinship narratives split sentence-by-sentence across turns, ending with the upstream kinship query (`goldAnswers` = gold label + canonical synonyms such as `grandfather`/`grandpa`, `mother`/`mom`). |
| 4 | `rules_deduction` | 55 | `tasksource/proofwriter` (`train`, OWA, 37) + `asaparov/prontoqa` (fresh disjoint train seeds `20261230`/`20261231`, 18): stratified across polarities (**19 `True`**, **18 `False`**, **18 `Unknown`** with `goldKind: "open_world_unknown"`). |
| 5 | `story_arithmetic` | 55 | `openai/gsm8k` (`main/train`, 30) + `MU-NLPC/Calc-mawps` (`original-splits/train`, 25): word problem split sentence-by-sentence across turns with the final question turn verbatim (`goldAnswers` = numeric answer + English word form when integer `<= 100`; `rivalAnswers` = distinct input numbers from the story). |
| 6 | `time_and_comparisons` | 55 | `tasksource/tracie` (`train`, 14 temporal ordering) + `Muennighoff/babi` Task 14 (`train`, 14 time-reasoning) + `Muennighoff/babi` Tasks 17 & 18 (`train`, 27 positional and size/fit comparisons). |
| 7 | `moved_objects_and_beliefs` | 55 | `Muennighoff/babi` Tasks 1–3 (`train`, 30 object-tracking narratives) + `facebookresearch/ToMi` (`fb_all_train.txt`, `train`, 25 stratified across first-order belief, second-order belief, reality, and memory; `rivalAnswers` = stale/alternate locations). |
| 8 | `graphs_in_words` | 55 | `Arthur-Heng/NLGraph` (`connectivity/train.json` 16, `shortest_path/train.json` 12) + `baharef/GraphQA` (`zero_shot_train` reachability 9, edge_existence 9, shortest_path 9): edges stated as `"Node A is connected to node B"` across turns, ending with the upstream graph question (verified via BFS/Dijkstra). |
| 9 | `spatial_relations` | 55 | `tasksource/stepgame` (`train`, 30 multi-hop 2D spatial chains) + `tasksource/SpaRTUN` (`train`, 25 single-answer spatial narratives). |
| 10 | `public_after_told_facts` | 55 | `google-research-datasets/nq_open` (`train`, 28) + `stanfordnlp/web_questions` (`train`, 27) placed after 3 real told persona turns from disjoint `AlekseyKorshuk/persona-chat` (`train`) items (`rivalAnswers` = preceding told persona values). |
| 11 | `verbal_lexicon` (`kb_lexical_lookup`) | 55 | **`kb_lexical_lookup` over local lexical KBs:** Local `WordNet 3.1` (14 non-prefix antonyms, 14 `"kind of"` hypernyms, 14 deterministic 3-co-hyponym + 1-disjoint-branch `"odd one out"` items) + local `ConceptNet 5.7` (13 `/d/conceptnet/4/en` OMCS high-weight commonsense items). |
| **Total** | | **605** | |

## Non-LLM Scoring (`score-vsallm-dev.mjs`)

```bash
# Single prediction file
node score-vsallm-dev.mjs conversations.jsonl predictions.jsonl --out report.json

# Side-by-side Deduction ON vs Deduction OFF comparison
node score-vsallm-dev.mjs conversations.jsonl preds-deduction-on.jsonl \
  --deduction-off preds-deduction-off.jsonl --out comparison.json
```

Each prediction row in `predictions.jsonl` is `{"id": "vsallm-dev-...", "reply": "...", "ms": 12.4}` (with optional `firstErrorStage` / `turnTraces` for first-error-in-chain aggregation):
1. **Strict word- and number-boundary matching:** `"no"` does **not** match `"Noted."`; `"3"` does **not** match `"3.5"`, `"0.3"`, `"13"`, or `"7:03"`; `"mother"` does **not** match `"grandmother"` or `"mother-in-law"`. Any `<think>...</think>` reasoning block is stripped before scoring.
2. **Empty replies (`empty`):** `""` or whitespace-only final replies are counted separately as `empty`.
3. **Abstentions (`no_answer` vs justified unknown):** `"I don't know"`-type replies, stock courtesies, and echoed questions count as `no_answer` **except**:
   - `goldKind === "untold_personal"`: requires honest personal abstention (`"you haven't told me"`, `"haven't mentioned"`, `"I don't know"`, etc.) without guessing a concrete value or rival.
   - `goldKind === "open_world_unknown"`: requires an explicit open-world unknown verdict (`"unknown"`, `"cannot tell"`, `"not enough evidence"`, `"can't determine"`, etc.) without asserting `true`/`false`/`yes`/`no`.
4. **`goldAnswers` vs `rivalAnswers` & conclusion-span provenance fix:** Contradicting gold or asserting an unrejected rival counts as `wrong`. Multi-step derivations or provenance explanations (e.g. `reason-render(format=explain)` or chain-of-thought step summaries that cite premise quantities before stating a distinct final conclusion such as `"Answer: 18"` or `"Therefore, ..."`) are scored on their final conclusion span first so citing an input premise number on the way to the gold conclusion is not misclassified as a rival answer; asserting both a rival and a gold value inside the conclusion itself still conservatively counts as `wrong` unless the rival is explicitly rejected/superseded (e.g., `"7 pm, not 6 pm"` or `"changed from 6 pm to 7 pm"`).
5. **Metrics:** Reports `right %`, `wrong %`, `no_answer %`, `empty %`, and `medianMs` per kind (11 rows) and overall, plus side-by-side **Deduction ON vs OFF** deltas and optional **first-error-in-chain** stage counts.

## `Qwen3 1.7B` Native-Thinking Comparison Baseline (`605 / 605` Completed)

Run `/home/salboaie/work/sopworlds/local-llm/models/small/qwen3-1.7b` (`Qwen3-1.7B-Q8_0.gguf`) via `llama-server` on an isolated localhost port wrapped through `pworker` (yielding to any active GPU training job and killing `llama-server` in an `EXIT` trap so the GPU lock is always released):
- Settings: `temperature: 0`, `max_tokens: 8192`, `90,000 ms` (`90s`) per-conversation `AbortSignal` HTTP timeout (recording runaway `<think>` loops cleanly as empty/truncated rather than stalling the worker), native Qwen3 `<think>...</think>` enabled.
- Input: strictly the conversation `turns` (`0` gold labels, hints, or `expectedMeta`).
- Output & Completed Baseline (`605 / 605` rows in [`../../results/vsallm-dev/qwen3-1.7b-thinking.json`](../../results/vsallm-dev/qwen3-1.7b-thinking.json) and [`../../results/vsallm-dev/qwen3-1.7b-thinking.predictions.jsonl`](../../results/vsallm-dev/qwen3-1.7b-thinking.predictions.jsonl)): **`59.0%` right (`357 / 605`)**, **`38.0%` wrong (`230 / 605`)**, **`0.0%` `no_answer` (`0 / 605`)**, **`3.0%` `empty` (`18 / 605`)**, **`medianMs = 11,871.9 ms`**.
