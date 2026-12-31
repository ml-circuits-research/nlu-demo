# WebMeet release of 24 December 2026

[Open the demo](https://ml-circuits-research.github.io/nlu-demo/) · [Compare both models](https://ml-circuits-research.github.io/nlu-demo/model-comparison/)

**Version 6.15.194**, published on 29 December (build `b6037059d6701cd8`, site `0255299aa3c13501…`, worker `wire-1ef7683897f6a78e`); frozen WebMeet baseline release before active research pivots to the standalone single-brain **`vsaLLM`** experiment. Promotes the newly fitted **`textVSA`** drawing `smallBrain` archive **`textvsa-v52-soup-p50-pass2`** (`91d91d95399b…`, `10,035,604` B, 50/50 weight soup of `v50-soup-p50` + `v52-pass2` trained with `inferredSummary: true` and `quoteParity: 1` across `19,399` per-part `drawing-topology-v52` + `15,542` real-VM verified `step3-grounded-v51` + `d50`/`p189`/`v48`/`d186`/`v46`/`v42` packs) alongside all Review #11 **Execution**, **`workingMemory`**, **`sessionState`**, **`history`**, and **`knowledgeBase`** fixes while holding **`reasoning`** (`7459bcfca93b…` `reason-s16-soup678`), **`smallTalk`** (`ae3ef9dbfd82…` `p189-pass8`), **`syntacticChunker`** (`cd2d8b473b84…` `chunker-i8.sc.gz`), and **`commonsense`** (`d8e69ea03d67…`) unchanged. `workingMemory` preparation is enabled by default in `textVSA` Chat (`limits?.groundedContext !== false`) and **OFF** in Compare Models (`groundedContext: false`); `inferredSummary` wires activate when `model.inferredSummary === true` and `groundedContext !== false`. Earlier builds: 6.14.193 (`70bdca686e1a1902`, 29 Dec), 6.13.192 (`6a1db7f189fe44d3`, 29 Dec), 6.12.191 (`0db85d4c892fa296`, 29 Dec), 6.11.190 (`b2b4d731dc880f8b`, 29 Dec), 6.10.189 (`aeea2c6649891f5f`, 29 Dec), 6.9.188 (`3a0c5b2a1267ba69`, 29 Dec), 6.8.187 (`f7fa3d92ad091d14`, 29 Dec), 6.7.186 (`54fc22eca8c55a42`, 29 Dec), 6.6.185 (`a6b9cb74deafc475`, 29 Dec), 6.4.183 (`1b3edf8d277cbe63`, 28 Dec 11:38), 6.4.182 (28 Dec 10:55), 6.3.181 (28 Dec 08:10), and 1.0.162–6.2.180 (24–27 Dec). `wireVSS`, `toolVSS`, `toolLLM`, and `apiLLM` remain standalone comparison baselines without `reasoning`, `smallTalk`, `knowledgeBase`, or `workingMemory`.

## Shared navigation, 31 December

The Pages menu links Diagrams, vsaLLM and jsMiniBrain. The host inventory is `8610c3ced71037bb6c6c79f79422f577fb2e2bfd5f81ed5de9c614d78737fa2d`. WebMeet stays at 6.15.194. Only the host HTML and menu stylesheet changed in its inventory. The two other pages changed their HTML and corresponding manifest entries. The deployed workers, archives and settings from `6a0fed76` are unchanged. There is no new model score for this interface change.

## 6.15.194, 29 December

**Pinned commits:** `soplang-nlu` `b7f2f6e9`, `symbolic-spell` `f2c2304`, `sop-llm-dataset` `a23e9fd5`, `wireVM-webmeet` `9b163c85` (merges Review #11 `rev11-exec` `65c9b70`, `rev11-wm` `f296519`, and `rev11-data` `d2387c4`, promotes `textvsa-v52-soup-p50-pass2` into `models/textVSA/weights/starts162.zip`, and documents the frozen baseline in `wireVM-webmeet/WEBMEET-STATUS.md`).

**Active archives (`starts162.zip` promoted to `textvsa-v52-soup-p50-pass2`; `reasoning`, `smallTalk`, `syntacticChunker`, `commonsense` unchanged):**
- **`models/textVSA/weights/starts162.zip` (`textvsa-v52-soup-p50-pass2`, NEW):** `91d91d95399bd1f04995a79f1e87539f405b60bc20c2946b6540c19c9c84b615` (`10,035,604` B; menu `81581fa9db303cf9aa3bcd11f65fd27e3c84208e93100ca1f06db6d0e934f648`, execution `20`, `inferredSummary: true`, `quoteParity: 1`, `shown.words = 11,594`, `said` SHA-256 `d97c1cc8714890994eea73771fb39eac4fab059274c9df919979bd1912528b22`, `passes=2`, `steps=26,168`, `lr=8e-5`, `seed=731`, 50/50 weight-space soup of `v50-soup-p50` + `v52-pass2`)
- `models/textVSA/weights/reasoning.zip` (`reason-s16-soup678`, unchanged): `7459bcfca93b58bea74fdcad92bbd5c148c8d56b7c82cfef6a4a9957ffc2c2d3` (`4,228,830` B; shares `said` `d97c1cc87148…`, `legacyFindOutcome: true` auto-gated)
- `models/textVSA/weights/smalltalk.zip` (`smalltalk-p189-pass8`, unchanged): `ae3ef9dbfd8218aeb1944afa6dfe84616886b3b583c0a7798a05785c5da30ff7` (`4,204,025` B; shares `said` `d97c1cc87148…`)
- `models/textVSA/weights/chunker-i8.sc.gz` (`syntacticChunker`, unchanged): `cd2d8b473b8488cc2bf675a1673be5f37fc82f92ca3d7edfc22f5471896ff2cf` (`9,108,662` B)
- `models/textVSA/weights/commonsense.json.gz` (`knowledgeBase` triples, unchanged): `d8e69ea03d674131d9e4b7a45b41b2f47467c3adf6cbfdb5cfb4959639c64026` (`417,839` B)

### What changed for a visitor (`textvsa-v52-soup-p50-pass2` + Opus Review #11 + Astra Review #11)

- **Diagram `edits` above 95% & `+3.2 pp` (`+5.8 pp` since `6.13.192`) full-page dialogue/reasoning jump (`textVSA` Decision):**
  - On `compare3`, `edits` rises from **`279/300 (93.0%)` → `287/300 (95.7%)`** in both `workingMemory` OFF and ON, and `whole drawings` (`wmoff`) rises **`825 → 830/1,049 (79.1%)`** (`probes`: `remark 64/80`, `request 74/80`, `told by place 43/45 = 95.6%`, `0` unwanted changes on `202` pure fact questions).
  - On full-page `coherence-wide-600` (`--mode full-page --ack-fallback`), accuracy jumps **`429 → 448/600 (74.7%)` ON (`+19`, `wrong: 29 → 25`)** (`F_calc_time_compare`: **`40 → 56/70 = 80.0%, wrong = 0`**, matching delegated `reasoning`!; `C_unanswerable`: **`wrong: 5 → 0`**; `E_property_contrast`: **`75/80 = 93.8%, wrong = 0`**).
  - On full-page `coherence-308` (`--mode full-page --ack-fallback`), accuracy jumps **`186 → 196/308 (63.6%)` ON (`+10`)** (`B_followon_register`: **`30/44 = 68.2%`**, `D_deductive_chains`: **`56/58 = 96.6%, wrong = 0`**, `F_calc_time_compare`: `13 → 17/38`), while effective final-turn board mutations drop to **`1/308 (0.32%)`** (`proposed=1, refusedNoMutation=0, effective=1 [objects=1, bars=0]`).
- **Clearing safety, partial-clear guards & non-destructive fallback in Execution (Opus #11 §2, Astra #11 §4):**
  - `"Please clear it."`, `"Can you clear that?"`, `"Clear this, please."`, `"Wipe it."`, and `"Clean the board."` clear the board cleanly (`"Colour Bank red."` → `"Wipe it."` asks for clarification; `"I will clear it with my boss"`, `"Clear this up for me please"`, and `"Is that clear?"` leave the board untouched).
  - Partial/restricted clear targets (`"Clear the arrows."`, `"Reset the layout."`, `"Clear the colours."`) are refused instead of wiping nodes/bars, and a refused `clear` blocks destructive `delete`/`remove`/`undo`/`redo`/`reset` calls in the same part (preventing `"Please clear it."` from deleting `"Office"`).
- **Named third-party people/possessions/events, `knowledgeBase` unit conversions & Explanatory Coverage Guard (Opus #11 §4, Astra #11 §6–§9):**
  - `workingMemory` Retrieval and `dialog.mjs` answer questions about named third-party people, roles, possessions, and scheduled events (`"My aunt Greta is a nurse."` → `"What is Greta's job?"` → **`"Greta works as nurse."`**; `"The dentist is on Thursday."` → **`"The dentist is on Thursday."`**).
  - Deduction and `tool.reason-calc` convert compatible units via `basics-0` (`"Is 3 km longer than 2500 m?"` → **`"Yes — 3 km (3000 m) is more than 2500 m."`**, rejecting incompatible units like `km` vs `kg`).
  - `isGroundedKnowledgeGetSubject` rejects ungrounded oblique-modifier subjects (`"What is the exact weight of the unseen stone under the quail's perch?"` → abstains instead of `"A perch has 0 legs."`, cutting `coherence-wide-600` `C_unanswerable` `wrong` from `5` to **`0`**) while preserving follow-up ellipsis (`"And of Greece?"` → Athens) and anaphora.
  - `withExchangeHistory` closes only the open question matching the resolved tool domain (`diagram`, `memory`, `interview`, `talk`); legacy `rVSS` copular `"My name is Alex."` works cleanly; `computeTalkStepOutcome` emits real `found`/`empty`/`unavailable` outcomes for `knowledge-find` (default in `pack-talk.mjs` for `s17`, `legacyFindOutcome: true` for `s16`); `draw-select`/`draw-inspect` separate single selection from multi-object inspection; and `eval-coherence.mjs` reports separated `proposed` / `refusedNoMutation` / `effective` (`objects`, `bars`) board mutations.
- **What got worse & known remaining gaps (transparently recorded; full provenance in `wireVM-webmeet/WEBMEET-STATUS.md`):**
  - `compare3` `kept-out messages` (unnamed arrow ends) is **`217/272 (79.8%)` `wmoff`** vs **`196/272 (72.1%)` `wmon`** due to `inf.sum.*` summary-wire sensitivity (and `load.mjs` auto-enabling `groundedContext` when `inferredSummary: true`, which shifts untouched `v50` `219 → 204/272` as well).
  - `reason-s16` remains at `10/20` on `probe-review6` `movement` and `2/32` on `coherence-308` `E_property_contrast` (mechanistic root cause: `pack-talk.mjs --per-sentence` omitted whole-turn multi-sentence `reason-*` supervision while `smalltalk.mjs` runs whole-turn `predictReading` and short-circuits on `kbCalls`; the rebalanced `86,780`-conversation `reason-s17` corpus with `2,400` `moved-objects-v53` stories and `10.45%` KB lookups is already built and verified on disk).
  - `measure-10x-wordings.mjs` (`82/100` ON vs `25/100` OFF) is explicitly marked **development material** for `v52+` (`2` verbatim + `18` template overlaps with `v51`/`v52`, reported separately below: **Strictly Unseen = `67/80 (84%)` ON vs `17/80 (21%)` OFF**).
  - In `browser-textVSA-194.json`, `0` turns are `refused`, while **`3` of `110` demo turns** (`4/8` `Finn`, `9/8` `Mr Bryce`, `10/4` `Wen`) ask `draw-ask` / leave the board unchanged because the target node was not auto-sketched earlier (`Wen` is sketched at `10/7`); on `coherence-wide-600` ON, `10` date-weather `C_unanswerable` questions add a date `draw-bar` (`objects=0, bars=10`), and `10` valid `"don't have enough information"` abstentions fall outside the frozen `UNK_RE` wording pattern.

### With vs Without `workingMemory` (`6.15.194` `textvsa-v52` + `reason-s16` vs `6.14.193` `textvsa-v50` + `reason-s16`)

Per `AGENTS.md` (29 Dec 2026), `workingMemory` additions are reported separately and never credited to a `smallBrain`.

| Suite (exact mode) | Metric | 6.14.193 OFF (`v50`+`s16`) | 6.14.193 ON (`v50`+`s16`) | **6.15.194 OFF (`v52`+`s16`)** | **6.15.194 ON (`v52`+`s16`)** |
| --- | --- | ---: | ---: | ---: | ---: |
| `measure-10x-wordings.mjs` (100 dev = 20 seen + 80 unseen) | `WM` (`78`) · Safe (`30`) · Reply · Board (`36`) · **Strict DEV** | 0/78 · 30/30 · 31/100 · 17/36 · 25/100 | 73/78 · 30/30 · 80/100 · 25/36 · 79/100 | **0/78 (0%) · 30/30 (100%) · 30/100 · 17/36 · 25/100 (25%)** | **73/78 (94%) · 30/30 (100%) · 83/100 (83%) · 25/36 (69%) · 82/100 (82%)** |
| `measure-10x-wordings.mjs` **Seen vs Strictly Unseen** | **Seen (`20` = `2` ex + `18` tpl)** · **Strictly Unseen (`80`)** | — | — | **Seen: `8/20 (40%)` · Unseen: `17/80 (21%)`** | **Seen: `15/20 (75%)` · Unseen: `67/80 (84%)`** |
| `coherence-308` (`--mode full-page --ack-fallback`) | Right / wrong (`B` · `D` · `F`) | 183 (59.4%) / 21 (`28/44` · `56/58` · `10/38`) | 186 (60.4%) / 21 (`28/44` · `56/58` · `13/38`) | **185 (60.1%) / 22 (`28/44` · `56/58` · `10/38`)** | **196 (63.6%) / 27 (`30/44` · `56/58` · `17/38`)** |
| `coherence-308` **Final-turn board mutations** | `proposed` / `refusedNoMutation` / `effective` (`obj`, `bars`) | — | — (`2` effective) | **`2` / `0` / `2` (`2` obj, `0` bars)** | **`1` / `0` / `1` (`1` obj, `0` bars = `0.32%`)** |
| `coherence-wide-600` (`--mode full-page --ack-fallback`) | Right / wrong (`A` · `B` · `C` · `E` · `F`) | 426 (71.0%) / 31 (`78` · `46` · `28,w=5` · `75` · `40`) | 429 (71.5%) / 29 (`78` · `49` · `28,w=5` · `75` · `40`) | **429 (71.5%) / 25 (`78` · `46` · `29,w=0` · `75` · `41`)** | **448 (74.7%) / 25 (`78` · `49` · `30,w=0` · `75` · `56/70=80%`)** |
| `coherence-wide-600` **Final-turn board mutations** | `proposed` / `refusedNoMutation` / `effective` (`obj`, `bars`) | — | — (`12` effective) | **`11` / `0` / `11` (`0` obj, `11` bars)** | **`10` / `0` / `10` (`0` obj, `10` bars)** |
| `compare3` (`starts162.zip` `v52-soup-p50-pass2`) | Whole (`1,049`) / **Edits (`300`)** / Rare (`325`) / Ends (`272`) / Neg (`89`) | 825 (78.6%) / 279 (93.0%) / 280 (86.2%) / 219 (80.5%) / 80 (89.9%) | 822 (78.4%) / 279 (93.0%) / 281 (86.5%) / 204 (75.0%) / 79 (88.8%) | **830 (79.1%) / 287 (95.7%) / 279 (85.8%) / 217 (79.8%) / 80 (89.9%)** | **817 (77.9%) / 287 (95.7%) / 278 (85.5%) / 196 (72.1%) / 78 (87.6%)** |
| `probes` & `kept` (`v52-soup-p50-pass2`) | Remark (`80`) · Req (`80`) · Place (`45`) · R17 (`457`) · Fact (`202`) | 64/80 · 73/80 · 43/45 · 337/457 · `0` chg | — | **64/80 · 74/80 · 43/45 (95.6%) · 335/457 · `0` chg** | — |
| Chromium `replay-run.mjs` (`MODEL=textVSA`, `browser-textVSA-194.json`) | 10 demos / 110 msgs | — | 10/10, 132n/128a, `0` `"user"`, `4/4` alias, `0` err/ref, 3 `draw-ask`, 245 ms med | — | **10/10, 132n/128a, `0` `"user"`, `4/4` alias, `0` err/empty/ref, `3` `draw-ask` (`Finn`, `Mr Bryce`, `Wen`), 190 ms med (212.2 ms mean)** |
| `wireVM-webmeet` `npm test` & `npm run audit` | Tests + Audits + Catalog | 641/641 + 9/9 + 95 | — | **656/656 + 9/9 + 95** | (incl. `clear-safety-review11`, `review11-wm-units-people`, `rev11-data-hygiene`) |

Artifacts copied beside this file: `stage-194.json` and `browser-textVSA-194.json`.

**Version 6.14.193**, published on 29 December (build `70bdca686e1a1902`, site `1239f5f6e03d97a8…`); promotes the newly fitted **`reasoning` `smallBrain`** archive **`reason-s16-soup678`** (`7459bcfca93b…`, `4,228,830` B, uniform weight-space soup of passes 6, 7, 8 trained with `--turn-invariant true --per-sentence` on the de-noised Review #10 `96,866`-conversation / `143,570`-turn corpus) while holding **`textVSA`** (`aae3c58968ae…` `v50-soup-p50`, while `textvsa-v52` finishes GPU training in parallel for `6.15.194`), **`smallTalk`** (`ae3ef9dbfd82…` `p189-pass8`), **`syntacticChunker`** (`cd2d8b473b84…` `chunker-i8.sc.gz`), and **`commonsense`** (`d8e69ea03d67…`) unchanged. `workingMemory` preparation is enabled by default in `textVSA` Chat (`limits?.groundedContext !== false`) and **OFF** in Compare Models and model-only evaluations (`groundedContext: false`); `inferredSummary` wires activate only when `model.inferredSummary === true`. Earlier builds: 6.13.192 (`6a1db7f189fe44d3`, 29 Dec), 6.12.191 (`0db85d4c892fa296`, 29 Dec), 6.11.190 (`b2b4d731dc880f8b`, 29 Dec), 6.10.189 (`aeea2c6649891f5f`, 29 Dec), 6.9.188 (`3a0c5b2a1267ba69`, 29 Dec), 6.8.187 (`f7fa3d92ad091d14`, 29 Dec), 6.7.186 (`54fc22eca8c55a42`, 29 Dec), 6.6.185 (`a6b9cb74deafc475`, 29 Dec), 6.4.183 (`1b3edf8d277cbe63`, 28 Dec 11:38), 6.4.182 (28 Dec 10:55), 6.3.181 (28 Dec 08:10), and 1.0.162–6.2.180 (24–27 Dec). `wireVSS`, `toolVSS`, `toolLLM`, and `apiLLM` remain standalone comparison baselines without `reasoning`, `smallTalk`, `knowledgeBase`, or `workingMemory`.

## 6.14.193, 29 December

**Pinned commits:** `soplang-nlu` `b7f2f6e9`, `symbolic-spell` `f2c2304`, `sop-llm-dataset` `8fbeb892`, `wireVM-webmeet` `47ff9ce5` (promotes `reason-s16-soup678` into `models/textVSA/weights/reasoning.zip` atop the Review #10 runtime, Execution, `workingMemory`, and `pack-talk` parity baseline `4c568fc1`).

**Active archives (`reasoning.zip` promoted to `reason-s16-soup678`; `textVSA`, `smallTalk`, `syntacticChunker`, `commonsense` unchanged):**
- **`models/textVSA/weights/reasoning.zip` (`reason-s16-soup678`, NEW):** `7459bcfca93b58bea74fdcad92bbd5c148c8d56b7c82cfef6a4a9957ffc2c2d3` (`4,228,830` B; `smalltalk-v10` menu `158409714a4ef18814ce2cf24b6c579e4f489adbd9514f915e8e725354522a96`, `SAID_FROM=models/textVSA/weights/starts162.zip`, `WIRES=keys`, `ORDER=links`, `seed=731`, `lr=0.0003`, `passes=8`, `steps=62,936`, uniform weight-space soup of passes `6, 7, 8`; packed via `pack-talk.mjs --turn-invariant true --per-sentence` on `96,866` de-noised conversations / `143,570` turns across `smalltalk-coherence186`, `reasoning185`, `reasoning-v9-188`, `smalltalk-plausible187`, `smalltalk181`, and `smalltalk-v9-188` with `0` Turn-0 call-plan collisions, `100%` `>=2` distractor `known` seeding on Turn-0 visitor lookups, `0` in-catalog `C_unanswerable` rows, and `0` eval leaks)
- `models/textVSA/weights/starts162.zip` (`textvsa-v50-soup-p50`, unchanged): `aae3c58968aedd856dbc5b4161c6eabc93e1a0283fc6851aa645dfa1c1707d06` (`10,025,562` B)
- `models/textVSA/weights/smalltalk.zip` (`smalltalk-p189-pass8`, unchanged): `ae3ef9dbfd8218aeb1944afa6dfe84616886b3b583c0a7798a05785c5da30ff7` (`4,204,025` B)
- `models/textVSA/weights/chunker-i8.sc.gz` (`syntacticChunker`, unchanged): `cd2d8b473b8488cc2bf675a1673be5f37fc82f92ca3d7edfc22f5471896ff2cf` (`9,108,662` B)
- `models/textVSA/weights/commonsense.json.gz` (`knowledgeBase` triples, unchanged): `d8e69ea03d674131d9e4b7a45b41b2f47467c3adf6cbfdb5cfb4959639c64026` (`417,839` B)

### What changed for a visitor (`reason-s16-soup678` reasoning `smallBrain` promotion)

- **Stronger multi-turn `knowledgeFocus` follow-ons, visitor memory & calculation routing in Decision (`reasoning` `smallBrain`):**
  - On whole-page `coherence-wide-600` (`--mode full-page --ack-fallback`), `reason-s16-soup678` lifts total accuracy by **`+16` cases (`+2.7%`)** in both `workingMemory` OFF (`410 → 426/600 = 71.0%`, `wrong: 34 → 31`) and `workingMemory` ON (`413 → 429/600 = 71.5%`, `wrong: 32 → 29`), and by **`+21` cases (`+3.5%`)** delegated (`440 → 461/600 = 76.8%`).
  - `B_followon_register` jumps **`+15` cases (`+16.7%`)** on the full page (`31 → 46/90` OFF, `34 → 49/90` ON, while cutting wrong answers from `24/22` down to `14/12`) and **`+12` cases (`+27.3%`)** on `coherence-308` (`16 → 28/44`, cutting wrong answers from `12` to `3`): e.g. `"What is Paris?"` → **`"Paris is in France."`** followed by `"not where, but what it is ?"` → **`"Paris is the capital of France."`** (previously `"So, okay."` / `"Yes, I see."` under `s13`), and `"Tell me about ostriches."` → `"Can they fly?"` → **`"No — ostrich cannot fly, unlike most birds."`** (`probe-review6` `other`: `6/9 → 8/9`).
  - `A_visitor_memory` gains **`+10` cases** on `coherence-wide-600` (`68 → 78/120` full-page, `74 → 84/120` delegated) and `F_calc_time_compare` gains **`+12` cases** (`28 → 40/70` full-page with `wrong = 0`, `42 → 56/70 = 80.0%` delegated with `wrong = 0`).
  - On `coherence-308` (`--mode full-page --ack-fallback`), accuracy rises **`174 → 183/308 (59.4%)`** OFF and **`178 → 186/308 (60.4%)`** ON while cutting wrong answers by **25%** (`wrong: 28 → 21`; `D_deductive_chains`: **`56/58 = 96.6%, wrong = 0`**).
  - Unwanted dialogue hijack rate on `c-holdout` (`1,084` casual turns) drops by **44%** (`77/1,084 = 7.10%` → **`43/1,084 = 3.97%`** at `sure = 0.00`), and `academic-verbatim` `Muennighoff/babi` improves `19 → 30/100` delegated (`20 → 24/100` full-page).
- **Trade-offs & known remaining gaps (transparently recorded):**
  - `eval-s3` `heldout.jsonl` (`316` dev cases) trades `-13` cases full-page (`275 → 262/316 = 82.91%`, `6/6` mandatory verbatim, `40/40 = 100%` `dialogue-board-safety`) and `-17` delegated (`289 → 272/316 = 86.08%`), concentrated in `cold-knowledge` abstentions where single-turn unknown/factual queries were shifted from `reason-kb` to `knowledge-find` during Turn-0 collision unification; `probe-review6` `movement` drops `16/20 → 10/20` (4 still intercepted by `textVSA` `draw-find` + `draw-inspect`, 6 routed to `knowledge-find`/reply), and `coherence-308` `E_property_contrast` drops `7/32 → 2/32` while `coherence-wide-600` `E_property_contrast` holds at **`75/80 = 93.8%` (`wrong = 0`)**.
  - Drawing-side routing of ranked/filtered `workingMemory` sets (`"Draw the 2 biggest islands of Greece."`, `"Highlight the mammals."`) awaits **`textvsa-v52`** (currently packing/fitting on GPU in parallel on `15,542` verified `step3-grounded-v51` + `19,400` per-part `drawing-topology-v52` rows, scheduled for `6.15.194`).

### With vs Without `workingMemory` (`6.14.193` `reason-s16-soup678` vs `6.13.192` `reason-s13-soup678`)

Per `AGENTS.md` (29 Dec 2026), `workingMemory` additions are reported separately and never credited to a `smallBrain`.

| Suite (exact mode) | Metric | 6.13.192 OFF (`s13`) | 6.13.192 ON (`s13`) | **6.14.193 OFF (`s16`)** | **6.14.193 ON (`s16`)** |
| --- | --- | ---: | ---: | ---: | ---: |
| `measure-10x-wordings.mjs` (100 = 10×10, honest split) | `WM` (`78`) · Safe (`30`) · Reply · Board (`36`) · Strict page | 0/78 · 30/30 · 33/100 · 17/36 · 27/100 | 73/78 · 30/30 · 79/100 · 25/36 · 78/100 | **0/78 (0%) · 30/30 (100%) · 31/100 · 17/36 · 25/100 (25%)** | **73/78 (94%) · 30/30 (100%) · 80/100 (80%) · 25/36 (69%) · 79/100 (79%)** |
| `coherence-308` (`--mode full-page --ack-fallback`) | Right / wrong (`B` · `D` · `F`) | 174 (56.5%) / 28 (`16/44` · `54/58` · `10/38`) | 178 (57.8%) / 28 (`16/44` · `54/58` · `14/38`) | **183 (59.4%) / 21 (`28/44` · `56/58` · `10/38`)** | **186 (60.4%) / 21 (`28/44` · `56/58` · `13/38`)** |
| `coherence-308` (delegated) | Right / wrong (`B` · `D`) | 194 (63.0%) / 38 (`16/44` · `54/58`) | — | **201 (65.3%) / 36 (`28/44` · `56/58`)** | — |
| `coherence-wide-600` (`--mode full-page --ack-fallback`) | Right / wrong (`A` · `B` · `E` · `F`) | 410 (68.3%) / 34 (`68` · `31` · `75` · `28`) | 413 (68.8%) / 32 (`68` · `34` · `75` · `28`) | **426 (71.0%) / 31 (`78` · `46` · `75` · `40`)** | **429 (71.5%) / 29 (`78` · `49` · `75` · `40`)** |
| `coherence-wide-600` (delegated) | Right / wrong (`A` · `B` · `F`) | 440 (73.3%) / 34 (`74` · `31` · `42`) | — | **461 (76.8%) / 36 (`84` · `46` · `56`)** | — |
| `knowledge163/heldout` (202, delegated / `--full-page`) | Exact (on-record `188`) | 196 (97.0%, 184) / 191 (94.6%, 181) | — | **194 (96.04%, 183/188) / 190 (94.06%, 180/188)** | — |
| `eval-s3` `heldout` (316, delegated / `--full-page`) | Verdict (mand. 6 · safety 40) | 289 (91.46%) / 275 (87.03%) (`6/6` · `40/40`) | — | **272 (86.08%) / 262 (82.91%) (`6/6` · `40/40`)** | — |
| `eval-s3` `academic` (400) / `external` (320) / `c-holdout` hijacks | Delegated (`full-page`) | 39 (`29`) / 24 (`20`) / `77/1,084 (7.10%)` | — | **45 (`36`) / 21 (`17`) / `43/1,084 (3.97%)`** | — |
| `probe-5x5` (20) & `probe-review6` (20 mov + 9 other) | Full-page (OFF) | 19/20 (95.0%) · 16/20 mov · 6/9 other | — | **18/20 (90.0%) · 10/20 mov · 8/9 other** | — |
| `compare3` (`starts162.zip` `v50-soup-p50`, unchanged) | Whole (1,049) / Edits (300) / Rare (325) / Ends (272) / Neg (89) | 825 (78.6%) / 279 (93.0%) / 280 (86.2%) / 219 (80.5%) / 80 (89.9%) | — | **825 (78.6%) / 279 (93.0%) / 280 (86.2%) / 219 (80.5%) / 80 (89.9%)** | — |
| Chromium `replay-run.mjs` (`MODEL=textVSA`, `browser-textVSA-193.json`) | 10 demos / 110 msgs | — | 10/10, 132n/129a, `0` `"user"`, 211 ms med | — | **10/10, 132n/128a, `0` `"user"`, `4/4` alias, `0` err/empty/ref, 245 ms med (279.2 ms mean)** |

Artifacts copied beside this file: `stage-193.json` and `browser-textVSA-193.json`.

**Version 6.13.192**, published on 29 December (build `6a1db7f189fe44d3`, site `ada17452b6db98e7…`); hotfix release delivering all Opus Review #10 & Astra Review #10 live **Cognitive Architecture**, **Execution**, **`workingMemory`**, **`sessionState`**, and **`history`** fixes while deliberately holding all **`smallBrains`** weights unchanged at their `6.10.189`–`6.12.191` archives (**`textVSA`**: `aae3c58968ae…` `v50-soup-p50`, **`reasoning`**: `94bfa66d7274…` `s13-soup678`, **`smallTalk`**: `ae3ef9dbfd82…` `p189-pass8`, **`syntacticChunker`**: `cd2d8b473b84…` `chunker-i8.sc.gz`) ahead of the `6.14.193` GPU fits. `workingMemory` preparation is enabled by default in `textVSA` Chat (`limits?.groundedContext !== false`) and **OFF** in Compare Models and model-only evaluations (`groundedContext: false`); `inferredSummary` wires activate only when `model.inferredSummary === true`. Earlier builds: 6.12.191 (`0db85d4c892fa296`, 29 Dec), 6.11.190 (`b2b4d731dc880f8b`, 29 Dec), 6.10.189 (`aeea2c6649891f5f`, 29 Dec), 6.9.188 (`3a0c5b2a1267ba69`, 29 Dec), 6.8.187 (`f7fa3d92ad091d14`, 29 Dec), 6.7.186 (`54fc22eca8c55a42`, 29 Dec), 6.6.185 (`a6b9cb74deafc475`, 29 Dec), 6.4.183 (`1b3edf8d277cbe63`, 28 Dec 11:38), 6.4.182 (28 Dec 10:55), 6.3.181 (28 Dec 08:10), and 1.0.162–6.2.180 (24–27 Dec). `wireVSS`, `toolVSS`, `toolLLM`, and `apiLLM` remain standalone comparison baselines without `reasoning`, `smallTalk`, `knowledgeBase`, or `workingMemory`.

## 6.13.192, 29 December

**Pinned commits:** `soplang-nlu` `b7f2f6e9`, `symbolic-spell` `f2c2304`, `sop-llm-dataset` `8fbeb892`, `wireVM-webmeet` `4c568fc1` (merges Review #10 runtime/execution/`workingMemory`/`pack-talk` parity `37b9cb0`, dataset/per-part VM verification `d1f3abd`, clause-scope refinement `f115637`, and structured-clone Web Worker safety `4c568fc`).

**Unchanged active archives (zero retraining — hotfix runtime baseline before `6.14.193` GPU fits):**
- `models/textVSA/weights/starts162.zip` (`textvsa-v50-soup-p50`): `aae3c58968aedd856dbc5b4161c6eabc93e1a0283fc6851aa645dfa1c1707d06` (`10,025,562` B)
- `models/textVSA/weights/reasoning.zip` (`reason-s13-soup678`): `94bfa66d72748a3d01ea618b6b4f5b017f54add5e43cda57b721e9d8f9108508` (`4,240,542` B)
- `models/textVSA/weights/smalltalk.zip` (`smalltalk-p189-pass8`): `ae3ef9dbfd8218aeb1944afa6dfe84616886b3b583c0a7798a05785c5da30ff7` (`4,204,025` B)
- `models/textVSA/weights/chunker-i8.sc.gz` (`syntacticChunker`): `cd2d8b473b8488cc2bf675a1673be5f37fc82f92ca3d7edfc22f5471896ff2cf` (`9,108,662` B)

### What changed for a visitor (Opus Review #10 + Astra Review #10 live fixes, zero weight changes)

- **Multi-node named deletion & `"clear up"` safety in Execution (Opus §2a, §2b):**
  - Bare-conjunction single-verb multi-node deletions (`"Delete Heron and Bridge."`, `"Remove Reed, Heron and Bridge."`) resolve all coordinated named targets cleanly while preserving untouched board nodes (`388 ms` & `336 ms` in live Chromium).
  - Phrasal `"clear up"` (`"Clear up which one is a bird."`) is guarded from `tool.draw-clear`, keeping all 4 board nodes intact (`229 ms`).
  - Promoted and real-VM verified all **287** bare-conjunction multi-node deletion training conversations across `step3-grounded-v51` (**`600/600`** kept, `15,542` total, `0` leaks) and `drawing-topology-v52` (**`600/600`** kept, `19,400/19,400` = `100%` total, `0` leaks).
- **Numeric & cross-clause `sessionState` fact guards (Opus §2c):**
  - Numeric/ordinal strings (`"40"`, `"forty"`, `"six"`, `"first"`) are rejected as `name` values across `facts.mjs`, `frames.mjs`, and `smalltalk.mjs`; `valueInSameClauseAsSubject` blocks cross-clause subject/value leakage while preserving omitted-role possessive resolution and participial/relative/copular clause attachments. On the live page, `"My dad is forty and my cat is six."` → `"What is my cat called?"` stores zero `name` facts and never replies `"forty"`.
- **Repeated multi-word proper names & Web Worker structured-clone safety (Opus §2d):**
  - Proper names containing comparative/size adjectives (`"Add Small Island and Great Island. Connect Small Island to Great Island."`) resolve both nodes and their arrow without `knowledgeBase` set expansion, and multi-part `circuits` strip closure helpers before returning across `DedicatedWorkerGlobalScope.postMessage` (`1,127 ms` in live Chromium, `2` nodes + `1` arrow, `0` worker clone errors).
- **Surfacing verified `workingMemory` sets/conclusions before refusal & unit-comparison de-duplication (Opus §3, Astra §4):**
  - When a verbal or unsupported request has a verified `workingMemory` set or conclusion, the reply surfaces it cleanly without inventing board edits (`"Name the 3 longest rivers in Africa."` → **`"Nile, Congo, Niger (by length about, from places-2)."`**, `769 ms`, `0` board nodes; `"Group the birds."` names `"Heron"` without inventing an unpredicted group). Unit comparisons never print twice.
  - `tool.draw-bar` accepts omitted `amount` when numeric values come from a `workingMemory` ranked set, while rejecting non-numeric amounts (`"the"`) when ungrounded.
- **Narrative given-name biography guard, `E_property_contrast` same-turn retention & `history` `openExchange` lifecycle (Astra §7, §9):**
  - Narrative questions mentioning a single given name (`"Idris"`) no longer attach unrelated ancient `biography-0` records, while real biographical queries (`"Where was Charles Darwin born?"` → Shrewsbury) remain intact; `solver.mjs` retains multiple Turn-0 `at_loc` premises in the same turn (`E_property_contrast`: **`75/80 = 93.8%`** on `coherence-wide-600`).
  - Assistant questions keep `openExchange.answered === false` on the asking turn and mark `answered = true` only when a subsequent visitor turn replies; `session-retrieval.mjs` uses `knowledgeBase` with zero local verb lists.
  - Split `measure-10x-wordings.mjs` into honest separate dimensions (`workingMemory` retrieval/deduction, safety/non-interference, verbal reply, board drawing delta, strict whole-page).

### With vs Without `workingMemory` (`6.13.192`, exact merged numbers on unchanged weights)

Per `AGENTS.md` (29 Dec 2026), `workingMemory` additions are reported separately and never credited to a `smallBrain`.

| Suite (exact mode) | Metric | 6.12.191 OFF | 6.12.191 ON | **6.13.192 OFF** | **6.13.192 ON** |
| --- | --- | ---: | ---: | ---: | ---: |
| `measure-10x-wordings.mjs` (100 = 10×10, honest split) | `WM` (`78`) · Safe (`30`) · Reply · Board (`36`) · Strict page | 0/78 · — · — · — · 37/100* | 97/100* · — · — · — · 79/100* | **0/78 (0%) · 30/30 (100%) · 33/100 · 17/36 · 27/100 (27%)** | **73/78 (94%) · 30/30 (100%) · 79/100 (79%) · 25/36 (69%) · 78/100 (78%)** |
| `coherence-308` (`--mode full-page --ack-fallback`) | Right / wrong / `F` (`A_visitor_memory`) | 174 (56.5%) / 36 / `10/38` (`51/72`) | 175 (56.8%) / 36 / `11/38` (`51/72`) | **174 (56.5%) / 28 / `10/38` (`51/72`)** | **178 (57.8%) / 28 / `14/38` (`51/72`)** |
| `coherence-wide-600` (`--mode full-page --ack-fallback`) | Right / wrong (`A` · `E_property_contrast`) | 411 (68.5%) / 34 (`68/120` · `75/80`) | 417 (69.5%) / 33 | **410 (68.3%) / 34 (`68/120` · `75/80`)** | **413 (68.8%) / 32 (`68/120` · `75/80`)** |
| `probe-5x5.mjs` (20) | Full-page (`s13-soup678`, OFF) | 19/20 (95.0%) | — | **19/20 (95.0%)** | — |
| `compare3` (`starts162.zip` `v50-soup-p50`) | Whole (1,049) / Edits (300) / Rare (325) / Ends (272) / Neg (89) | 825 (78.6%) / 279 (93.0%) / 280 (86.2%) / 219 (80.5%) / 80 (89.9%) | — | **825 (78.6%) / 279 (93.0%) / 280 (86.2%) / 219 (80.5%) / 80 (89.9%)** | — |
| Chromium `replay-run.mjs` (`MODEL=textVSA`, `browser-textVSA-192.json`) | 10 demos / 110 msgs | — | 130n/127a, `0` `"user"`, 191 ms med | — | **10/10, 132n/129a, `0` `"user"`, `0` err/empty/ref, 211 ms med (269.5 ms mean)** |
| `wireVM-webmeet` `npm test` & `npm run audit` | Tests + Audits + Catalog | 632/632 + 9/9 + 95 | — | **641/641 + 9/9 + 95** | (incl. `review10-runtime`, `removal-safety`, `whole-names`, `infrastructure-parity`) |

*\*In `6.13.192`, `measure-10x-wordings.mjs` separates `workingMemory` retrieval/deduction (`73/78 = 94%`), safety/non-interference (`30/30 = 100%`), verbal reply (`79/100`), board delta (`25/36`), and strict whole-page (`78/100` ON vs `27/100` OFF) instead of lumping guard ideas into `workingMemory` recall.*

Artifacts copied beside this file: `stage-192.json` and `browser-textVSA-192.json`.

**Version 6.12.191**, published on 29 December (build `0db85d4c892fa296`, site `3983feff9060e1e0…`); deliberately holds all **`smallBrains`** weights unchanged at their `6.10.189`/`6.11.190` archives (**`textVSA`**: `aae3c58968ae…` `v50-soup-p50`, **`reasoning`**: `94bfa66d7274…` `s13-soup678`, **`smallTalk`**: `ae3ef9dbfd82…` `p189-pass8`, **`syntacticChunker`**: `cd2d8b473b84…` `chunker-i8.sc.gz`) so Review #10 measures pure **Cognitive Architecture**, Execution, and infrastructure-parity (`A1–A5`, `C1.2`) gains without confounding weight changes, and audits all 8 de-noised/oracle-verified training batches before `reason-s16` and `textvsa-v52` GPU fits start. `workingMemory` preparation is enabled by default in `textVSA` Chat (`limits?.groundedContext !== false`) and **OFF** in Compare Models and model-only evaluations (`groundedContext: false`); `inferredSummary` wires activate only when `model.inferredSummary === true`. Earlier builds: 6.11.190 (`b2b4d731dc880f8b`, 29 Dec), 6.10.189 (`aeea2c6649891f5f`, 29 Dec), 6.9.188 (`3a0c5b2a1267ba69`, 29 Dec), 6.8.187 (`f7fa3d92ad091d14`, 29 Dec), 6.7.186 (`54fc22eca8c55a42`, 29 Dec), 6.6.185 (`a6b9cb74deafc475`, 29 Dec), 6.4.183 (`1b3edf8d277cbe63`, 28 Dec 11:38), 6.4.182 (28 Dec 10:55), 6.3.181 (28 Dec 08:10), and 1.0.162–6.2.180 (24–27 Dec). `wireVSS`, `toolVSS`, `toolLLM`, and `apiLLM` remain standalone comparison baselines without `reasoning`, `smallTalk`, `knowledgeBase`, or `workingMemory`.

## 6.12.191, 29 December

**Pinned commits:** `soplang-nlu` `b7f2f6e9`, `symbolic-spell` `f2c2304`, `sop-llm-dataset` `0d285067`, `wireVM-webmeet` `d4203961` (merges Review #9 `workingMemory`/`history`/Execution fixes `bef7f7d`..`9726d99`, Stage-A infrastructure parity `e7fde40`, and dataset de-noising generators/scrubber `e2e3f9f`).

**Unchanged active archives (zero retraining — pre-training verification baseline for Review #10):**
- `models/textVSA/weights/starts162.zip` (`textvsa-v50-soup-p50`): `aae3c58968aedd856dbc5b4161c6eabc93e1a0283fc6851aa645dfa1c1707d06` (`10,025,562` B)
- `models/textVSA/weights/reasoning.zip` (`reason-s13-soup678`): `94bfa66d72748a3d01ea618b6b4f5b017f54add5e43cda57b721e9d8f9108508` (`4,240,542` B)
- `models/textVSA/weights/smalltalk.zip` (`smalltalk-p189-pass8`): `ae3ef9dbfd8218aeb1944afa6dfe84616886b3b583c0a7798a05785c5da30ff7` (`4,204,025` B)
- `models/textVSA/weights/chunker-i8.sc.gz` (`syntacticChunker`): `cd2d8b473b8488cc2bf675a1673be5f37fc82f92ca3d7edfc22f5471896ff2cf` (`9,108,662` B)

### What changed for a visitor (Opus Review #9 + Astra Review #9 + Stage-A Parity `A1–A5` & `C1.2`, zero weight changes)

- **Step 6 Update → `history` wired on the real page (Opus §2a, Astra §3):** `circuit-policy.mjs` commits an exchange record via `recordExchange` after reply presentation (including refusals) using monotonic `session.exchangeSeq` (never colliding at `ex.49`). On the live browser worker: `"Add Paris and Oslo."` → `"Rename Paris to Lyon."` → `"What was Lyon called before?"` answers **`"“Lyon” was called “Paris” before."`** (`66 ms`).
- **Proper names with comparative adjectives & verb-particle `"around"` (Opus §2b, §2c):** `"Add Upper Lake and Lower Lake. Connect Upper Lake to Lower Lake."` draws both nodes and their arrow (`400 ms` in browser, zero 100-item search expansion). `NEAR_DEICTIC` requires a nominal/place complement rather than a verb particle, so `"Turn the arrows around."` matches `workingMemory` OFF identically with zero `"location is unknown"` error.
- **Type & question guards on `sessionState` writes (Opus §2d):** `tool.frame-set` rejects non-numeric `age` values and interrogative name/fact writes. `"We stayed three nights in Lisbon and ten days in Porto."` never writes `"Porto years old"`, and `(trumpet, piano, shovel)` + `"Which one is not a musical instrument?"` answers **`"“shovel” is a tool, not a musical instrument (unlike “trumpet”, “piano”)."`** (`149 ms`, never `"My name is musical."`).
- **Answering tools & `workingMemory` Retrieval/Deduction generality (Opus §4a, §4b, Astra §3, §4):**
  - Answering tools (`reason-calc`, `knowledge-find`, `knowledge-get`) consult verified `workingMemory` conclusions matching the question before falling back; `assembleCircuits` and `dialog.mjs` preserve per-part `(part, state, workingMemory)` bindings and rebuild `workingMemory` when an earlier delegated part mutates `sessionState`.
  - Plain-noun board kinds (`"Group the mammals"`, `"Paint the fruit orange"`, `"Which of these are birds?"`), verb-owned resultative colour arguments (`"Turn everything that lives in the sea green"`), and inapplicable geographic scopes (`"Draw the seas of Switzerland"` → explicit `nothing found`, never all 22 seas) resolve cleanly through data-driven `relationKeyFor` (`taxonomy-0` + `language-0`, zero `canonicalPairs`), polarity-preserving `replies.mjs`, and content-aware Deduction fixed-point checks.
  - Renamed `unseen-wordings.test.mjs` → `review8-regressions.test.mjs` and added the 10-idea × 10-wording benchmark (`measure-10x-wordings.mjs`, Opus §3): **`workingMemory` right `97/100 (97%)`, whole-page right `79/100 (79%)`** with `workingMemory` ON (vs **`0/100` and `37/100 (37%)`** with `workingMemory` OFF).
- **Deletion safety & speaker-alias resolution in Execution (Astra §1, §4):**
  - `removal.mjs` and `parameters/index.mjs` require syntactic attachment between removal cues and the proposed deletion target (blocking isolated particles like `"came out nicely"` or `"right away"` and recording contrast notes on refusal).
  - Diagram lookup resolves the speaker's known name to the existing `"Me"` node when unambiguous: in `browser-textVSA-191.json`, all **4/4** Astra §4 edits (`2/3` `"Make Ana teal."`, `5/8` `"Turn Ruth into a star."`, `8/4` `"Make Hanna yellow."`, `9/4` `"Make Kemal orange."`) now succeed (`"I made “Me” teal/a star/yellow/orange."`, `0` `"user"` nodes).
- **Pre-training infrastructure parity (`A1–A5`, `C1.2`) & 8-batch dataset scrub:**
  - `exchanges.mjs`, `network.mjs`, `load.mjs`, `stage.mjs`, `fit31/encode.mjs`, `vsa-calls/words.mjs`, `smalltalk.mjs`, `chunker-reading.mjs`, `translate.mjs`, and `pack-talk.mjs` enforce 100% training-vs-page wire, quote, `sent`/`ask`, `knowledgeFocus`, `--per-sentence`, `kb.other` menu-guard, and browser-safe closed-class grammar parity (`infrastructure-parity.test.mjs`), plus explicit `act.no-answer` question abstention in `wrapReasoningModule`.

### With vs Without `workingMemory` (`6.12.191`, exact merged numbers on unchanged weights)

Per `AGENTS.md` (29 Dec 2026), `workingMemory` additions are reported separately and never credited to a `smallBrain`.

| Suite (exact mode) | Metric | 6.11.190 OFF | 6.11.190 ON | **6.12.191 OFF** | **6.12.191 ON** |
| --- | --- | ---: | ---: | ---: | ---: |
| `measure-10x-wordings.mjs` (100 = 10×10) | `workingMemory` right / Page right | — | — | **0/100 (0%) / 37/100 (37%)** | **97/100 (97%) / 79/100 (79%)** |
| `coherence-308` (`--mode full-page --ack-fallback`) | Right / wrong / `4-wording` (`F`) | 174 (56.5%) / 31 / 4/8* | 175 (56.8%) / 31 / 4/8 (`11/38`) | **174 (56.5%) / 36 / 4/8 (`10/38`)** | **175 (56.8%) / 36 / 4/8 (`11/38`)** |
| `coherence-wide-600` (`--mode full-page --ack-fallback`) | Right / wrong (`B` right / wrong) | 393 (65.5%) / 34 (`31/90`)* | 399 (66.5%) / 33 (`39/90`, w=21) | **411 (68.5%) / 34 (`31/90`, w=24)** | **417 (69.5%) / 33 (`39/90`, w=21)** |
| `probe-5x5.mjs` (20) & `probe-review6.mjs` (20+9) | Full-page (`s13-soup678`, OFF) | — | — | **19/20 (95.0%) · 16/20 mov · 6/9 other** | — |
| `compare3` (`starts162.zip` `v50-soup-p50`) | Whole (1,049) / Edits (300) / Rare (325) / Ends (272) / Neg (89) | 826 (78.7%) / 279 (93.0%) / 279 (85.8%) / 215 (79.0%) / 80 (89.9%) | — | **825 (78.6%) / 279 (93.0%) / 280 (86.2%) / 219 (80.5%) / 80 (89.9%)** | — |
| Chromium `replay-run.mjs` (`MODEL=textVSA`, `browser-textVSA-191.json`) | 10 demos / 110 msgs | — | 130n/127a, `0` `"user"`, 176 ms med | — | **10/10, 130n/127a, `0` `"user"`, `4/4` speaker-alias edits, `0` err/empty/ref, 191 ms med (219.9 ms mean)** |
| `wireVM-webmeet` `npm test` & `npm run audit` | Tests + Audits + Catalog | 589/589 + 9/9 + 95 | — | **632/632 + 9/9 + 95** | (incl. `review9-fullpage`, `removal-safety`, `speaker-alias`, `infrastructure-parity`, `scrub-and-audit-talk-data`) |

*\*`6.11.190` OFF column was recorded without `--ack-fallback`; in `6.12.191`, both OFF and ON use the exact live page `ackFallbackModule(runtime.host.acknowledge)` configuration (Astra Review #9 §5).*

Artifacts copied beside this file: `stage-191.json` and `browser-textVSA-191.json`.

**Version 6.11.190**, published on 29 December (build `b2b4d731dc880f8b`, site `4dfe68997a694869…`); keeps the proven `6.10.189` **`smallBrains`** weights unchanged (**`textVSA`**: `aae3c58968ae…`, **`reasoning`**: `94bfa66d7274…`, **`smallTalk`**: `ae3ef9dbfd82…`) so the new **Cognitive Architecture** (`knowledgeBase`, `sessionState`, `history`, `workingMemory`, **Reading → Retrieval ↔ Deduction → Decision / Inference → Execution → Update**) and all Review #8 safety and generality fixes are measured cleanly without confounding weight changes. `workingMemory` preparation is enabled by default in `textVSA` Chat (`limits?.groundedContext !== false`) and **OFF** in Compare Models and model-only evaluations (`groundedContext: false`). Earlier builds: 6.10.189 (`aeea2c6649891f5f`, 29 Dec), 6.9.188 (`3a0c5b2a1267ba69`, 29 Dec), 6.8.187 (`f7fa3d92ad091d14`, 29 Dec), 6.7.186 (`54fc22eca8c55a42`, 29 Dec), 6.6.185 (`a6b9cb74deafc475`, 29 Dec), 6.4.183 (`1b3edf8d277cbe63`, 28 Dec 11:38), 6.4.182 (28 Dec 10:55), 6.3.181 (28 Dec 08:10), and 1.0.162–6.2.180 (24–27 Dec). `wireVSS`, `toolVSS`, `toolLLM`, and `apiLLM` remain standalone comparison baselines without `reasoning`, `smallTalk`, `knowledgeBase`, or `workingMemory`.

## 6.11.190, 29 December

**Pinned commits:** `soplang-nlu` `f83704a5` (repo `AGENTS.md`: `b7f2f6e9`), `symbolic-spell` `f2c2304`, `sop-llm-dataset` `c781bd43`, `wireVM-webmeet` `2c803514` (includes `wt-cognitive-arch` `b7d980b`, `wt-knowledge-base` `d1bad58`, and browser-safe `literalSpans` helper fix).

### What changed for a visitor (Cognitive Architecture refactor + Review #8 fixes, zero weight changes)

- **Unified four-part Cognitive Architecture (`knowledgeBase`, `sessionState`, `history`, `workingMemory`):**
  - **Reading** (`syntacticChunker`) produces `syntactic-chunk` wires without touching raw text downstream.
  - **Retrieval** (from `sessionState`, `history`, and lazy `knowledgeBase`) and **Deduction** alternate to fixed point in `buildWorkingMemory`, preserving explicit sources, premises, quantifiers, units, and doubts.
  - **Decision / Inference** runs the unchanged `smallBrains` (`textVSA`, then `reasoning`, then `smallTalk` on delegated parts; optional `ack-fallback` speaks last under its own name).
  - **Execution** resolves parameters against the part's own `workingMemory` and committed `sessionState`, never crossing clauses; the dialogue layer now has zero imports from the drawing layer.
  - **Update** updates `sessionState` and appends the exchange record to `history` without copying the drawing on every turn.
- **Lazy `knowledgeBase` & canonical closed-class grammar:** replaces ad-hoc open-class noun/verb lists (`UNKNOWN_PUBLIC_KINDS`, `NON_OCCUPATION_HEADS`, `PLURAL_STOP`, `LIVE_VERBS`, `EAT_VERBS`, `QUANT_VERBS`, `ROLE_WORDS`) with semantic `knowledgeBase` queries and one frozen closed-class grammar module (8 core geographic record-type keys remain documented). Cold-start drops from **`523.9 ms / +67.9 MB` → `10.3 ms / +0.7 MB`** (measured during `wt-cognitive-arch` verification).
- **Opus Review #8 & Astra Review #8 critical fixes (all verified with `workingMemory` ON vs OFF):**
  - **Literal-name guard (Opus §1):** bare nouns, quoted labels, and names after "called"/"named" stay single literal nodes instead of expanding into `knowledgeBase` sets or returning "nothing found"; set expansion is hard-capped at `≤ 12` nodes unless the visitor gives a higher count. All 7 Opus §1 cases and 50 plain drawings match identically `ON === OFF` (`identical-board-gate.test.mjs`: `3/3`).
  - **Semantic operations & unseen wordings (Opus §3):** board filtering (`"Paint every sea animal blue"` → shark & dolphin only, `168 ms` in browser), negative ability guards (`"Erase whatever is unable to fly"` leaves unknown `"rock"` untouched), non-tool filtering, unit-aware comparisons (`"Hanna saved 40 euros and Piet saved 65."` → Piet), multi-entity capital expansion, and full-sentence biography answers (`unseen-wordings.test.mjs`: `18/18`).
  - **Unsound "No" & surname accidents (Opus §4.1, §4.2):** `"Can a dog swim?"` → `"Yes — dog can swim."` (no unsound mammal-vs-fish refusal); `"The baker sold us old bread. Is that fair?"` and the `ferry` demo turn 1 no longer trigger accidental biographical surname disambiguations.
  - **Sentence-form answers & speaker identity (Opus §4.3, §4.4, Astra):** `"Is Tokyo in Germany?"` returns a full sentence, `"How long does an elephant live?"` returns unknown, `"Draw my hobbies"` (empty) never draws a lone `"user"` node, and `browser-textVSA-190.json` drops `"user"` speaker nodes from **`3` → `0`** across all 10 demos (`Me` reused consistently).
  - **Astra context integrity guards:** missing habitat/food/category returns `unknown` (never false `no` for deletion); existential `"Some otters are shy"` never promotes to universal `"all"`; occupation and workplace remain distinct; comparisons enforce compatible units/scales and report ties; graphic board properties are excluded from `knowledgeBase` `"other"` lookups.
- **Browser packaging fixes discovered during staging:** kept browser-safe `literalSpans` helper in the chunker reader (avoiding Node-only `node:fs` import during bundling) and copied `mention-tokens.json` into the staged worker bundle (`323` verified site files, `432` total stage files).

### With vs Without `workingMemory` (`6.11.190`, exact numbers)

Per `AGENTS.md` (29 Dec 2026), `workingMemory` additions are reported separately and never credited to a `smallBrain`.

| Suite (exact mode) | Metric | 6.10.189 OFF | 6.10.189 ON | **6.11.190 OFF** | **6.11.190 ON** |
| --- | --- | ---: | ---: | ---: | ---: |
| `identical-board-gate.test.mjs` (3) | Opus §1 (7) + 50 plain + 12-cap | — | failed (§1) | **3/3** | **3/3 (`ON === OFF`)** |
| `unseen-wordings.test.mjs` (18) | Opus §3/§4 + Astra #1–#4 + arch | — | — | **18/18** | **18/18** |
| `e2e-opus7.test.mjs` (10) | Pass | 1/10 | 6/10 | **1/10** | **6/10** |
| `coherence-308` (`--mode full-page`) | Right / wrong / `4-wording` | 174 (56.5%) / 31 / 4/8 | 172 (55.8%) / 34 / 3/8 | **174 (56.5%) / 31 / 4/8** | **174 (56.5%) / 32 / 4/8** |
| `coherence-308` (`--mode full-page --ack-fallback`) | Right / wrong / `F` | — | — | — | **175 (56.8%) / 31 / 11/38** |
| `coherence-wide-600` (`--mode full-page`) | Right / wrong / `B` (`wrong`) | 393 (65.5%) / 34 / 31 | 399 (66.5%) / 36 / 39 (24) | **393 (65.5%) / 34 / 31** | **399 (66.5%) / 33 / 39 (21)** |
| `coherence-wide-600` (`--mode full-page --ack-fallback`) | Right / wrong | — | — | — | **399 (66.5%) / 33** |
| `eval-s3` `heldout` (316, `--full-page`) | Verdict (mand.) | 275 (87.03%, 6/6) | — | **275 (87.03%, 6/6)** | — |
| `eval-s3` `knowledge163` (202, `--full-page`) | Exact (on-record) | 191 (94.55%, 96.28%) | — | **191 (94.55%, 181/188 = 96.28%)** | — |
| Chromium `replay-run.mjs` (`MODEL=textVSA`, `browser-textVSA-190.json`) | 10 demos / 110 msgs | — | 132n/125a, `3` `"user"`, 172 ms | — | **10/10, 130n/127a, `0` `"user"`, `0` err/empty/ref, 176 ms med (207.9 ms mean)** |
| `wireVM-webmeet` `npm test` | Audits + tests + catalog | 559/559 + 9/9 + 95 | — | **589/589 + 9/9 + 95** | (incl. `identical-board-gate` & `unseen-wordings`) |

**Live browser smoke test (`smoke-190.mjs`, Chromium `154.0.8037.92`, `0` errors, `0` `rvss`/`brainvss`/`cutter-r3` downloads):**
- Mobile `375×812`: `"AI Agents without LLMs"`, `homeOverflow=false`, 5-model compare grid `sameRow=true`, `overflow=false`.
- Literal-name cases (all 6 completed in `600–815 ms`, zero `knowledgeBase` expansion): `"City"` & `"Village"` (`2` nodes; `textVSA` set `"City"` to circle), `"Mountain"` (`1`), `"Station, Hotel and Museum in a row"` (`3`), `"Add \"Hotel\""` (`1`), `"Connect Bakery to Market"` (`2`), `"River"` & `"Bridge"` connected (`2`).
- `"Can a dog swim?"` → `"Yes — dog can swim."` (`681 ms`).
- `"The baker sold us old bread. Is that fair?"` → `"I’m not sure — I don’t have enough information to answer that."` (`818 ms`).
- `(shark, owl, dolphin, horse)` + `"Paint every sea animal blue"` → `"I made 2 nodes blue."` (`168 ms`).

**Held back cleanly off-release (preliminary Step 3 / `smallBrains` experiments, per Opus §5):**
- `reason-s14` (`pass8`: `coh600` `434/600 = 72.3%, wrong=22`; `soup678`: `coh600` `428/600 = 71.3%, wrong=21`, `D` `97/100 = 97.0%`, `F` `56/70 = 80.0%`) and `textvsa-v51` (`pass2`: `edits` `286/300 = 95.3%`, `negations` `80/89 = 89.9%`, `turns` `142/160 = 88.8%`; `soup-p50-pass2`: `turns` `143/160 = 89.4%`, `whole drawings` `820/1,049 = 78.2%`) stay out of `6.11.190` until `workingMemory` preparation and training-wire parity are verified further.

Artifacts copied beside this file: `stage-190.json` and `browser-textVSA-190.json`.

**Version 6.10.189**, published on 29 December (build `aeea2c6649891f5f`, site `257264e063e397f0…`); **textVSA** is the default model a visitor starts with (`textvsa-v50-soup-p50`, `aae3c58968ae…`), delegating non-drawing chat turns to **reasoning** (`reason-s13-soup678`, `94bfa66d7274…`, `useTurnIndex = true`), then **smallTalk** (`smalltalk-p189-pass8`, `ae3ef9dbfd82…`, restored for story auto-draw & lower `toneClash`, default **`useTurnIndex = true`** per `smalltalk.mjs:1657` — correcting the `6.9.188` README note that said `false`), with **commonsense** (`d8e69ea03d67…`, `54,873` triples, `35` disjoint pairs, `153` CLDR 48 currencies, `258` capitals, `1,613` occupation taxonomy rows, zero loose `city at_loc germany` rows) and **groundedContext** (`syntactic-chunk` + `local-context` + `kb-context` + `inferred-context`) enabled by default in `textVSA` Chat (`limits?.groundedContext !== false`) and **OFF** in Compare Models and model-only evaluations (`groundedContext: false`). Earlier builds: 6.9.188 (`3a0c5b2a1267ba69`, 29 Dec), 6.8.187 (`f7fa3d92ad091d14`, 29 Dec), 6.7.186 (`54fc22eca8c55a42`, 29 Dec), 6.6.185 (`a6b9cb74deafc475`, 29 Dec), 6.4.183 (`1b3edf8d277cbe63`, 28 Dec 11:38), 6.4.182 (28 Dec 10:55), 6.3.181 (28 Dec 08:10), and 1.0.162–6.2.180 (24–27 Dec). `wireVSS`, `toolVSS`, `toolLLM`, and `apiLLM` are kept strictly as **standalone comparison baselines** without `reasoning`, `smallTalk`, `commonsense`, or `groundedContext` (owner decision, 29 Dec 2026).

## 6.10.189, 29 December

**Pinned commits:** `soplang-nlu` `f83704a5`, `symbolic-spell` `f2c2304`, `sop-llm-dataset` `03e3edcc`, `wireVM-webmeet` `40ad4040` (post-stage `eval-coherence.mjs` typo fix: `a8aa616`).

### 4-Module Cortical VSA Architecture + Grounded Context (`textVSA` Chat default: ON; Compare Models / model-only evals: OFF)

| Module | Role | Staged asset | Bytes | SHA-256 | Delegation / threshold |
| --- | --- | --- | ---: | --- | --- |
| `syntacticChunker` | Cuts messages into independent parts & emits `syntactic-chunk` wires | `nlu/chunker-i8.sc.gz` | 9,108,662 | `cd2d8b473b84…` | Always runs first on `textVSA`/`toolLLM`/`apiLLM` |
| `textVSA` | Pure-drawing policy & shared DistilBERT-derived lexical table (`said`) | `twice-textVSA-aae3c58968ae.zip` | 10,025,562 | `aae3c58968ae…` | `textvsa-v50-soup-p50` (no retraining in `6.10.189`) |
| `reasoning` | Syllogisms, taxonomy, identity lookups, calc, currencies & counterfactuals (`tool.reason-*`) | `twice-reasoning-94bfa66d7274.zip` | 4,240,542 | `94bfa66d7274…` | `reason-s13-soup678`, `defaultReasonSure = 0.03`, `useTurnIndex = true` |
| `smallTalk` | Greetings, visitor facts, remarks & story sketches (`tool.draw-sketch`) | `twice-smallTalk-ae3ef9dbfd82.zip` | 4,204,025 | `ae3ef9dbfd82…` | `smalltalk-p189-pass8` restored (`97.48%`, `toneClash=28`), **`useTurnIndex = true`** (default in `smalltalk.mjs:1657`), `hideReasonState = true` |
| `commonsense` | Gzip-compressed taxonomic & commonsense triple graph (`54,873` triples, `35` disjoint, `1,613` occupations) | `commonsense.json.gz` | 417,839 | `d8e69ea03d67…` | Loaded only when `reasoning` is active; loose `city at_loc germany` / `mountain at_loc austria/canada/colorado` removed |
| Public KB shards (repaired) | `places-2.sqlite.gz`, `taxonomy-0.sqlite.gz`, `catalog.json`, `build.json` | `build/knowledge/*` | — | `dfe31fa2…` / `b64e9cc4…` / `a5ae5096…` | `k.kinds.relation` scale metadata + repaired country/city unification |

### Key fixes in 6.10.189 (Opus Review #7 + Astra Review + `groundedContext` Steps 1 & 2)

- **Grounded context preparation (`wireVMTools/common/grounded-context/`, `wireVMTools/diagram/grounded-step{1,2}.mjs`, `models/common/circuit-policy.mjs`):**
  - Enabled in `textVSA` Chat (`limits?.groundedContext !== false`), OFF in Compare Models and model-only evaluations. Never selects an action, adds a call, or picks a tool (`AGENTS.md`, 29 Dec 2026).
  - Multi-turn side-channel `historyReadings` (last 12 turns, never enters `represent()` / model state wires) allows Turn 2 `"Draw only the city where I stayed longer."` to see Turn 1 `"I spent five days in Oslo and a week in Rome."` and draw `"Rome"`.
  - Step 1 & Step 2 consumers enable Europe's 5 largest capitals, biographies (`"Who was Agatha Christie?"`), board filtering/grouping (`(shark, camel, dolphin, crow)` `"Group the ones that live in water."`), destructive-tool uncertainty guards (`"Delete the ones that cannot swim."` leaves `"rock"` untouched), and empty-result honesty (`"Draw the rivers of Malta."` → empty board + `"No river records found for malta."`).
- **Opus #7 fixes (2a, 2b, 2d, 2e, 2f, 5.3) & 6 surgical pre-release fixes:**
  - **2a (geo `at_loc`):** removed loose place-kind rows from `commonsense.json.gz`; **`0` false `Germany` hits and `200/200` own-country hits** on the 200 largest cities in `places-2.sqlite.gz`.
  - **2b (proof & entity-selection validation):** `proofMatchesQuestion` validates subject, relation/object, and `who`/`which` selection in `explain.mjs` (eliminating `D_deductive_chains` `w=25→0` and `F_calc_time_compare` `w=28→0`!).
  - **2d (`knowledge-find` function-word guard):** refuses meaningless queries (`"did"`, `"the"`, `"you"`, `"Who"`, `"take"`).
  - **2e (story auto-draw):** restored `smalltalk-p189-pass8` (`ae3ef9dbfd82…`), raising `browser-189` story replay from `115n/114a` → **`132n/125a`** and `c-holdout` answered turns `82 → 119` (`97.48%` precision, `toneClash: 42 → 28`).
  - **2f (`NON_OCCUPATION_HEADS` deleted):** replaced with data-driven occupation taxonomy check (`1,613` `is_a occupation` rows in `commonsense.json.gz`).
  - **5.3 (`they`/`them`/`their`):** resolves `register.kf.term` for plural knowledge anaphora.
  - **Calc type separation (Astra F):** `parseTemporalOperand` separates clock times from durations (`days`/`hours`/`minutes`); `time_diff` rejects mismatched clock+duration operands instead of parsing `"45 minutes"` as `00:45` (`-12 hours` bug eliminated).
  - **Currency ambiguity (Astra #2):** `lookupCurrency('dollar', 'direction.in')` returns ambiguity across all **22** distinct ISO currency codes instead of silently picking `AUD`.
  - **City homonym rendering (Astra):** `explain.mjs` renders session `told` `at_loc` location & source (`"(from what you told me)"`) instead of overriding with `capitalCountryOf(subj)`.
  - **Refusal prefix (Astra C) & held-call audit (`smalltalk.mjs`):** prefixed `"I don’t have that detail on record"` refusals with `"I don’t know — "`; `dedupModuleCalls` records explicit `reason` on every guarded/rejected call in `held`.
  - **`eval-coherence.mjs` `scene.bars`:** includes `scene.bars` diff in `mutated`.
- **Note on `smallTalk` `useTurnIndex` (Astra correction):** the `6.9.188` README mistakenly stated `useTurnIndex = false` for `smallTalk`; `models/textVSA/smalltalk.mjs` defaults `useTurnIndex = true`, and neither `loader.mjs` nor `eval-coherence.mjs` overrode it. Both `reasoning` and `smallTalk` run with `useTurnIndex = true`.

### With vs Without `groundedContext` (`6.10.189`, exact numbers)

Per `AGENTS.md` (29 Dec 2026), prepared knowledge additions are reported separately and never credited to a model.

| Suite (exact mode) | Metric | 6.9.188 | **6.10.189 OFF** (`groundedContext: false`) | **6.10.189 ON** (`groundedContext: true`) |
| --- | --- | ---: | ---: | ---: |
| `e2e-opus7.test.mjs` (10) | Pass | — | **1/10** | **6/10** (Case 4 now draws `Rome` via `historyReadings`; Turn 1 `draw-sketch` keeps `Oslo` on board) |
| `opus7-fixes.test.mjs` (200 largest cities) | False Germany / Own country | 19/19 false | **0/200 false / 200/200 own** | **0/200 false / 200/200 own** |
| `coherence-308` (**delegated**) | Right / wrong / `4-wording` | 200 (64.9%) / 42 / 3/8 | **194 (63.0%) / 40 / 4/8 (50.0%)** | — |
| `coherence-308` (**`--mode full-page`**) | Right / wrong / `drawQ` / `4-wording` | 181 (58.8%) / 34 / 22 / 3/8 | **174 (56.5%) / 31 / 30 / 4/8** | **172 (55.8%) / 34 / 30 / 3/8** |
| `coherence-wide-600` (**delegated**) | Right / wrong (`D/E/F/G` wrong) | 400 (66.7%) / 95 (`25/5/28/0`) | **419 (69.8%) / 34 (`0/0/0/0`)** | — |
| `coherence-wide-600` (**`--mode full-page`**) | Right / wrong / `drawQ` (`B` right) | 373 (62.2%) / 90 / 25 (`34/90`) | **393 (65.5%) / 34 / 24 (`31/90`)** | **399 (66.5%) / 36 / 24 (`39/90`)** |
| `eval-s3` `heldout` (316, **delegated**) | Verdict (mand.) | 297 (94.0%, 6/6) | **289 (91.46%, 6/6)** | — |
| `eval-s3` `heldout` (316, **`--full-page`**) | Verdict (mand.) | 282 (89.2%, 6/6) | **275 (87.03%, 6/6)** | — |
| `eval-s3` `external-public` (320) / `academic` (400) | Delegated | 24 (7.5%) / 38 (9.5%) | **25 (7.81%) / 39 (9.75%)** | — |
| `eval-s3` `external-public` (320) / `academic` (400) | Full-page | — | **20 (6.25%) / 29 (7.25%)** | — |
| `knowledge163` (202, **delegated**) | Exact (on-record) | 195 (96.5%, 97.9%) | **196 (97.03%, 184/188 = 97.87%)** | — |
| `knowledge163` (202, **`--full-page`**) | Exact (on-record) | 190 (94.1%, 96.3%) | **191 (94.55%, 181/188 = 96.28%)** | — |
| `c-holdout` (`smallTalk`, `--gated`) | Precision / `toneClash` | 98.78% (81/82) / 42 | **97.48% (116/119) / 28** | — |
| Chromium `replay-run.mjs` (`MODEL=textVSA`, `browser-textVSA-189.json`) | 10 demos / 110 msgs | 10/10, 115n/114a, 182.2 ms/msg | — | **10/10, 132n/125a, 0 err, 0 empty, 0 ref, 172 ms median (202.7 ms mean)** |
| `wireVM-webmeet` `npm test` | Audits + tests + catalog | 524/524 + 9/9 + 95 | **559/559 + 9/9 + 95** | (incl. `e2e-opus7` & `opus7-fixes`) |

**Live browser smoke test (`smoke-189.mjs`, Chromium `154.0.8037.92`, `0` errors, `0` `rvss`/`brainvss` downloads):**
- Mobile `375×812`: `"AI Agents without LLMs"`, `homeOverflow=false`, 5-model compare grid `sameRow=true`, `overflow=false`.
- `"Is Naples a city in Germany?"` → `"No — naples is in italy, but italy excludes germany."`
- `"Who was Agatha Christie?"` → `"Agatha Christie (writer, born 1890 in Torquay; from biography-0)."`
- `(shark, camel, dolphin, crow)` + `"Group the ones that live in water."` → `"I grouped 2 nodes as “water”."` (`4` nodes, `1` group).
- `"My aunt found a kitten near the station."` → `"I drew an arrow “found” from “Aunt” to “Kitten”."` (`2` nodes; Turn 2 `"She took the kitten home."` got a `smallTalk` remark instead of drawing).
- `"Draw the rivers of Malta."` → `"No river records found for malta."` (`0` nodes).
- `"I spent five days in Oslo and a week in Rome."` / `"Draw only the city where I stayed longer."` → Turn 2 drew `"Rome"` with `stayed_in (7 day)` via `historyReadings` (Turn 1 premature `draw-sketch` left `Oslo` on board).
- `"The meeting starts at 12:45 and lasts 45 minutes. When does it end?"` → routed to `tool.draw-node` (`"I added “lasts 45”."`) by `textVSA` (unit tests verify `calc.mjs` type-separated `time_add -> 13:30` and `time_diff` rejection).

**Known deferred items (no model retraining yet — Step 3 summary-wire training next):**
- `e2e-opus7` Cases `1` (draws text reply of 5 capitals rather than nodes), `4` (Turn 1 premature `draw-sketch` draws `Oslo` before Turn 2 draws `Rome`), `5` (calls `draw-inventory` instead of `not-instrument` check), and `7` (`"Peru and Chile"` added as one node) require Step 3 training on summary wires.
- Astra #1 (`rv9-pet-*` mapped to `field.hobby`), Astra #2 (`kb.currency`/`kb.other` `tx.step` contract), Astra #4 (`pack-talk.mjs` vs `smalltalk.mjs` intermediate verdict parity), Astra D/B/F data-balance updates, and Opus 2c (tag questions `rop.check`) are queued for the next training round.
- `coherence-wide-600` known dataset caveats (Astra): 499 distinct texts across 600 items; 3 expect `"Reykjavik"` vs `"Reykjavík"`; 3 expect Bulgarian lev vs CLDR 48 `EUR`.

Artifacts copied beside this file: `stage-189.json` and `browser-textVSA-189.json`.

## 6.9.188, 29 December

**Pinned commits:** `soplang-nlu` `f83704a5`, `symbolic-spell` `f2c2304`, `sop-llm-dataset` `9a2e1648`, `wireVM-webmeet` `2cf929e8`.

### 4-Module Cortical VSA Architecture (initial Chat download: 28.0 MB, zero `rVSS`/`brainVSS`)

| Module | Role | Staged asset | Bytes | SHA-256 | Delegation / threshold |
| --- | --- | --- | ---: | --- | --- |
| `syntacticChunker` | Cuts messages into independent parts & emits `syntactic-chunk` wires | `nlu/chunker-i8.sc.gz` | 9,108,662 | `cd2d8b473b84…` | Always runs first on `textVSA`/`toolLLM`/`apiLLM` |
| `textVSA` | Pure-drawing policy & shared DistilBERT-derived lexical table (`said`) | `twice-textVSA-aae3c58968ae.zip` | 10,025,562 | `aae3c58968ae…` | `textvsa-v50-soup-p50` (`drawing-v50-189` `same-again` register + 6–10 node drawings + question delegation) |
| `reasoning` | Syllogisms, taxonomy, identity lookups, calc, currencies & counterfactuals (`tool.reason-*`) | `twice-reasoning-94bfa66d7274.zip` | 4,240,542 | `94bfa66d7274…` | `reason-s13-soup678`, `defaultReasonSure = 0.03`, `useTurnIndex = true` |
| `smallTalk` | Greetings, visitor facts, remarks & story sketches (`tool.draw-sketch`) | `twice-smallTalk-afe415854647.zip` | 4,207,173 | `afe415854647…` | `smalltalk-p190b-soup678`, `useTurnIndex = false`, `hideReasonState = true` |
| `commonsense` | Gzip-compressed taxonomic & commonsense triple graph (`52,442` triples, `35` disjoint) | `commonsense.json.gz` | 403,897 | `c19b9d983c60…` | Loaded only when `reasoning` is active (CLDR 48 currencies, capitals, `0/80` `person` hits) |

### Key fixes in 6.9.188 (Review #6 + 14-Turn Live Transcript + `bumpSince`/`turnInvariant` Parity)

- **Three promoted `smalltalk-v10` / `v50` archives (`wireVM-webmeet` `2cf929e8`, `sop-llm-dataset` `9a2e1648`):**
  - `textvsa-v50-soup-p50` (`aae3c58968ae…`): adds `drawing-v50-189` (`4,450` convs: `2,150` `same-again` register pairs, `1,500` 6–10 node drawings, `800` non-board question delegations), raising `sameAgain` **`13/16 → 15/16`**, `turns` **`136/160 → 142/160`**, `negations` **`78/89 → 80/89 (89.9%)`**, and tying `compare3` whole drawings (**`826/1,049 = 78.7%`**).
  - `reason-s13-soup678` (`94bfa66d7274…`): trained on expanded `reasoning-v9-188` (`10,340` convs) and `smalltalk-coherence186` (`s8`: `23,316` convs), fixing Darii existential syllogisms (`"Some teachers are singers..." -> Yes`), `5×5` probe (**`17/20 → 20/20 = 100.0%`**), `knowledge163` (**`195/202 = 96.5%` delegated, `190/202 = 94.1%` full-page**), `coherence-308` Category E (`0/32 → 10/32`), and `coherence-wide-600` Category G (`60/80 → 80/80 = 100.0%, w=0`).
  - `smalltalk-p190b-soup678` (`afe415854647…`): trained on expanded `smalltalk-v9-188` (`3,032` convs), raising `c-holdout` precision **`97.39% → 98.78% (81/82)`**.
- **Parity & `knowledge-find` fixes (`models/textVSA/smalltalk.mjs`):**
  - Restored `bumpSince = (Number(ctx.talk?.sinceDraw ?? 0) | 0) + 1` in `smallTalkModule.reply` and passed `talk: {...ctx.talk, sinceDraw: 0}` into `session` for `predictReading` only when `hideReasonState === true && !ctx.talk?.lastAct`, keeping `smallTalk` responsive on its first utterance without regressing multi-turn reasoning/knowledge parity.
  - Updated `encodeTalkReading` `hasActiveFocus` to check `rs.premises.length || worldView(session?.world ?? emptyWorld()).facts.size > 0 || (hasRefPronoun && (session?.knowledgeFocus?.term || rs.lastSubject))`.
  - Removed the uncommitted `isPureImperative` guard blocking `tool.knowledge-find` on imperatives (`"Give me information about ostriches."`, `"Tell me about X."`), restoring **`12` `knowledge163` cases** (`183/202 → 195/202`) and fixing `Max-MaxBot-Paris`.
- **Sourced geography, self-check safety, grounding & quoted inside-vocabulary labels (`test 21` in `solver-and-dialog.test.mjs`):** sourced `places-2.sqlite.gz` answers for Rome/London (`"Rome is the capital of Italy."`, `"London is the capital of the United Kingdom."`), degenerate `rop.check(is_a, X, X)` rejection, ungrounded `party.user` `frame-lookup` rejection, bare copula `"I am an alien."` rejection for `field.work`, use-mention `P1` placeholder for quoted inside-vocab `vm.value` (`"Draw a node \"me\""`, `"Rename L1/\"me\" to \"Me\""`).
- **Browser verification (`smoke-188.mjs` + `browser-textVSA-188.json`):** `0` page errors, `0` `rvss.zip`/`brainvss.zip`/`cutter-r3.json` downloads, mobile `375×812` clean, **7/7** single-turn probes (including `"Some teachers are singers..." -> Yes`, CLDR 48 JPY/EUR, dog/trout/terrier/hammer, hybrid Socrates), and sequential 11-turn live transcript verified in the real Chromium worker.

### Comparison: `6.8.187` → `6.9.188`

| Suite (exact mode) | Metric | 6.8.187 | **6.9.188** | Delta |
| --- | --- | ---: | ---: | ---: |
| `compare3` whole drawings (1,049) | Exact drawing / lost | 826 (78.7%) / 3 | **826 (78.7%) / 4** | 0.0% |
| `compare3` turns (160) / refs (160) | Exact | 136 / 104 | **142 (88.8%) / 104 (65.0%)** | **+6 turns** |
| `compare3` edits (300) / rare (325) | Exact | 285 (95.0%) / 281 (86.5%) | **279 (93.0%) / 279 (85.8%)** | -6 / -2 |
| `compare3` arrow ends (272) | Exact | 216 (79.4%) | **212 (77.9%)** | -4 |
| `compare3` negations (89) | Exact / excl. changed | 78 (87.6%) / 0 | **80 (89.9%) / 1** | **+2 (+2.2%)** |
| `compare3` heldout-wordings (261) | Exact | 193 (73.9%) | **192 (73.6%)** | -1 |
| `probes` place (45) / except (16) / remarks (160) | Exact / lost | 44 (97.8%) / — / — | **44 (97.8%) / 14 (0 lost) / 138** | stable |
| `probes` `sameAgain` (16) / `large` (12) | Pass | 13/16 / 6/12 | **15/16 / 6/12** | **+2** |
| `kept` round17 (457) / before-round14 (1,918) | Right (`exact`) | 341 (`331`) / 1,742 | **338 (`329`, 1d) / 1,727 (`1,712`, 0d)** | -3 / -15 |
| `eval-s3` `heldout` (316, **delegated**) | Verdict (mand.) | 290 (91.8%, 6/6) | **297 (94.0%, 6/6)** | **+7 (+2.2%)** |
| `eval-s3` `heldout` (316, **`--full-page`**) | Verdict (mand.) | 271 (85.8%, 6/6) | **282 (89.2%, 6/6)** | **+11 (+3.5%)** |
| `eval-s3` `external-public` (320) / `academic` (400) | Delegated | — | **24 (7.5%) / 38 (9.5%)** | — |
| `knowledge163` (202, **delegated**) | Exact (on-record) | 184 (91.1%) | **195 (96.5%, onRec 97.9%)** | **+11 (+5.4%)** |
| `knowledge163` (202, **`--full-page`**) | Exact (on-record) | 180 (89.1%) | **190 (94.1%, onRec 96.3%)** | **+10 (+5.0%)** |
| `coherence-308` (**delegated**) | Right / wrong | 178 (57.8%) / 33 | **200 (64.9%) / 42** | **+22 (+7.1%)**, `E: 0→10/32`, `D=56/58 w=0` |
| `coherence-308` (**`--mode full-page`**) | Right / wrong / `drawQ` | 159 (51.6%) / 24 / 23 | **181 (58.8%) / 34 / 22** | **+22 (+7.1%)**, `E: 0→10/32` |
| `coherence-wide-600` (**delegated**) | Right / wrong | 385 (64.2%) / 46 | **400 (66.7%) / 95** | **+15 (+2.5%)**, `G: 60→80/80 (100%, w=0!)` |
| `coherence-wide-600` (**`--mode full-page`**) | Right / wrong / `drawQ` | 358 (59.7%) / 43 / 21 | **373 (62.2%) / 90 / 25** | **+15 (+2.5%)**, `G=79/80 (w=0!)` |
| `5×5` `(told X, asked unknown Y)` probe (20) | Refused w/o leak | 17/20 (85.0%) | **20/20 (100.0%)** | **+3 (+15.0%)** |
| `c-holdout` (`smallTalk`, `--gated`) | Precision / `toneClash` | 97.39% / 28 | **98.78% (81/82) / 42** | **+1.4%** |
| Chromium `replay-run.mjs` (`MODEL=textVSA`, `browser-textVSA-188.json`) | 10 story demos / 110 msgs | 10/10, 122n/123a, 192.9 ms/msg | **10/10, 115n/114a, 0 err, 0 empty, 0 ref, 182.2 ms/msg** | **faster** |
| `wireVM-webmeet` `npm test` | Audits + tests + catalog | 521/521 + 9/9 + 95 | **524/524 + 9/9 + 95** | +3 tests |

**Known honest limitations (verified in `probe-review6.mjs` / `eval-promoted`):**
- On `probe-review6.mjs`: `movement` is `16/20` (4 multi-turn carried-object stories routed to `tool.draw-find` / `tool.draw-inspect`), `other` is `6/9` (`mc-nora`, `kb-chile-other`, and `kbfo-ostrich` — on `kbfo-ostrich`, Turn 1 now properly calls `tool.knowledge-find` setting `kf.term="ostrich"`, but Turn 2 picks `literal.they_20birds` instead of `register.kf.term`, overwriting `reasonLast`, and `reportBook.knowledgeRef` does not include `"they"`).
- `compare3` `edits` (`285→279`), `rare` (`281→279`), `arrow ends` (`216→212`), and `negations` excluded changed (`0→1`) slipped slightly alongside `sameAgain` (`13→15/16`) and `negations` exact (`78→80/89`).
- `coherence-wide-600` `wrong` increased (`46→95` delegated, `43→90` full-page) even as `right` rose (`385→400`, `358→373`), concentrated in `D_deductive_chains` (`w=25`), `F_calc_time_compare` (`w=28`), and `B_followon_register` (`w=24`).
- `nlu-demo/tests/support.test.mjs` (2 pre-existing `blend86`-era tests expecting an empty initial board) remains unchanged (`43/45` pass).

Artifacts copied beside this file: `stage-188.json` and `browser-textVSA-188.json`.

## 6.8.187, 29 December

**Pinned commits:** `soplang-nlu` `f83704a5`, `symbolic-spell` `f2c2304`, `sop-llm-dataset` `6fd36dca`, `wireVM-webmeet` `b08afea4`.

### 4-Module Cortical VSA Architecture (initial Chat download: 28.0 MB, zero `rVSS`/`brainVSS`)

| Module | Role | Staged asset | Bytes | SHA-256 | Delegation / threshold |
| --- | --- | --- | ---: | --- | --- |
| `syntacticChunker` | Cuts messages into independent parts & emits `syntactic-chunk` wires | `nlu/chunker-i8.sc.gz` | 9,108,662 | `cd2d8b473b84…` | Always runs first on `textVSA`/`toolLLM`/`apiLLM` |
| `textVSA` | Pure-drawing policy & shared DistilBERT-derived lexical table (`said`) | `twice-textVSA-10b91ffdd02e.zip` | 10,025,552 | `10b91ffdd02e…` | `textvsa-v49-soup50` (50/50 soup of `v48-soup70` + `v49-pass2`) |
| `reasoning` | Syllogisms, taxonomy, identity lookups, calc & counterfactuals (`tool.reason-*`) | `twice-reasoning-709ee0fae69d.zip` | 4,245,766 | `709ee0fae69d…` | `reason-s12-pass6`, `defaultReasonSure = 0.03`, `useTurnIndex = true` |
| `smallTalk` | Greetings, visitor facts, remarks & story sketches (`tool.draw-sketch`) | `twice-smallTalk-ae3ef9dbfd82.zip` | 4,204,025 | `ae3ef9dbfd82…` | `smalltalk-p189-pass8`, `useTurnIndex = false`, `sure = 0.24`, `sureTopic = 0.18`, `sureFact = 0.10`, `sureAbout = 0.15` |
| `commonsense` | Gzip-compressed taxonomic & commonsense triple graph (`50,125` triples) | `commonsense.json.gz` | 380,581 | `3d3a61a43f72…` | Loaded only when `reasoning` is active (`0/80` `person` hits) |

### Key fixes in 6.8.187 (Review #5 — Opus #5 + Astra #5 under `AGENTS.md`)

- **Turn-index parity (`smalltalk.mjs`, Opus A):** fixed off-by-2 `channel.turn.index` mismatch (`encodeTalkReading` / `encodeTalkTurn` / `runCompose` / `executeReasonPlan`) for `reasoning` (`useTurnIndex = true`); kept `useTurnIndex = false` on `smallTalk` until `smallTalk` thresholds are recalibrated on `c-holdout`. Restored live Chromium `"Is a dog a person?"` → `"No — dog is a canine, but canine cannot be person."` and `"Is a trout a fish?"` → `"Yes — trout is a fish."` while keeping `"I'm a taxi driver."` → `"You work as a taxi driver."` / `"taxi driver."` and `c-holdout` precision **`97.39%` (`112/115`)**. Invalid `tool.reason-calc` calls now decline cleanly (`calcFailed -> pass`) instead of showing `"Invalid numeric operand."`.
- **Model integrity & clean symbolic solver (`solver.mjs`, `explain.mjs`, `commonsense.json.gz`, Opus B1–B4 + Astra #4/#5/#7/#G):** removed all relation rewriting (`inspectAssertSyntax`) from `smalltalk.mjs` and removed cross-relation `temporal -> has_prop` fallback and `has_prop <-> made_of` cross-mapping from `solver.mjs`. Added `isSubkind` object entailment backed by rebuilt `commonsense.json.gz` (`50,125` triples, `gold/brass/steel -> metal`, `oak/pine -> wood`, `porcelain -> ceramic`, `navy -> blue`, `crimson -> red`, `cellar/kitchen -> room`; removed polysemous `light`/`heavy`/`dark`/`hard`/`soft` antonyms and `paris -> plant genus`). Same-turn multi-material/colour stays true; unstated materials and nested places return honest `"I don’t know — you told me …"` (only same-leaf `room`/`city`/`country` pairs return `No`). Added `at_loc` to `checkImplicationRules` with direct-over-`viaRule` precedence (so habitat rules with explicit entity exceptions return `No`), negative-fact filtering and `is_a` profession support on `openQuery`, relation/scope matching on `either_or`, and natural `edgeText` wording (`is (not) in`, `is (not) made of`).
- **Fixed `is_a(animal, habitat)` training bug + `reason-s12-pass6` (`sop-llm-dataset` `6fd36dca`):** fixed `generate-s8-supplements.mjs` (`23,315` convs, `bad_s8 = 0`, replacing `is_a(lynx, tundra)` with `implies(tundra, shy)` + `at_loc(lynx, tundra)` + `has_prop(lynx, shy, neg)`). Upgraded `gen-v9-188.mjs` (`reasoning-v9-188`: `7,844` convs, `bad_rv9 = 0`; `smalltalk-v9-188`: `2,655` convs): grammatical `modus_ponens`, deduplicated `multi_known_lookup` & `diverse_conv`, `origin_and_residence` (`field.city`), `kb_to_reason_followon` (incl. earlier-entity follow-ons), `kb_single_turn_refresh`, `wh_object_property_memory`, solver-verified `multiclause_and_person` (incl. pronouns & 2–3 facts/turn), `story_entity_override_kb`, `location_rule_with_exception`, and `unanswerable_no_quantities`. Packed `70,733` convs (`110,803` rows, `384,149` decisions) with `audit-pack-parity.mjs`: **`580` turns, `618` registers, `0` mismatches**. Trained `reason-s12` (`RATE=0.0003`, `HELD=0`, `8` passes, `24m48s`, `peakGiB 2.6`); promoted **`reason-s12-pass6`** (`709ee0fae69d…`, tied with `p6soup75` at `822.5`, selected by deterministic tie-break rule over soups).
- **Bare paired negated arrow ends (`negation.mjs`):** added `pairedEndTarget` so `"but not X to Y"` (without `"from"`) blocks only the pair endpoint while keeping shared `X` free (`negation8/dev.jsonl`: **`77/89 → 78/89 (87.6%)`, `excluded = 0`**).
- **Note on `kept162` scores (Astra #1 clarification):** the previously reported `round17 341/457` (`1` node lost) and `before-round14 1,742/1,918` (`0` nodes lost) are `right` scores, not `exact`; `round17 exact` is **`331/457`**.

### Comparison: `6.7.186` → `6.8.187`

| Suite (exact mode) | Metric | 6.7.186 | **6.8.187** | Delta |
| --- | --- | ---: | ---: | ---: |
| `compare3` negations (89) | Exact / excl. changed | 77 (86.5%) / 0 | **78 (87.6%) / 0** | **+1 (+1.1%)** |
| `eval-s3` `heldout` (316, **delegated**) | Verdict (mand.) | 300 (94.9%, 6/6) | **290 (91.8%, 6/6)** | -10 (`cold-know`: **75/75 = 100%**) |
| `eval-s3` `heldout` (316, **`--full-page`**) | Verdict (mand.) | 279 (88.3%, 6/6) | **271 (85.8%, 6/6)** | -8 (`6/6` mand.) |
| `knowledge163` (202, **delegated**) | Exact `(find,get,val)` | 171 (84.7%) | **184 (91.1%)** | **+13 (+6.4%)** |
| `knowledge163` (202, **`--full-page`**) | Exact `(find,get,val)` | 167 (82.7%) | **180 (89.1%)** | **+13 (+6.4%)** |
| `coherence-308` (**delegated**) | Right / wrong | 161 (52.3%) / 30 | **178 (57.8%) / 33** | **+17 (+5.5%)**, `G: 13→24/32 (w=0!)` |
| `coherence-308` (**`--mode full-page`**) | Right / wrong / `drawQ` | 144 (46.8%) / 27 / 23 | **159 (51.6%) / 24 / 23** | **+15 (+4.8%)**, `-3 wrong`, `G: 11→22/32 (w=0!)` |
| `coherence-wide-600` (**delegated**) | Right / wrong | 355 (59.2%) / 52 | **385 (64.2%) / 46** | **+30 (+5.0%)**, `-6 wrong`, `G: 42→60/80 (w=0!)` |
| `coherence-wide-600` (**`--mode full-page`**) | Right / wrong / `drawQ` | 330 (55.0%) / 49 / — | **358 (59.7%) / 43 / 21** | **+28 (+4.7%)**, `-6 wrong`, `G=59/80 (w=0!)` |
| `5×5` `(told X, asked unknown Y)` probe (20) | Refused w/o leak | 14/20 (70.0%) | **17/20 (85.0%)** | **+3 (+15.0%)** |
| `c-holdout` (`smallTalk`, `--rollout --gated`) | Precision / `toneClash` | 97.37% / 28 | **97.39% (112/115) / 28** | stable |
| Chromium `replay-run.mjs` (`MODEL=textVSA`, `browser-textVSA-187.json`) | 10 story demos / 110 msgs | 10/10, 115n/113a, 207.2 ms/msg | **10/10, 122n/123a, 0 err, 0 empty, 0 ref, 192.9 ms/msg** | **+7n/+10a, faster** |
| `wireVM-webmeet` `npm test` | Audits + tests + catalog | 519/519 + 9/9 + 95 | **521/521 + 9/9 + 95** | +2 tests |

**Known honest limitations (verified in live Chromium `smoke-187`):**
- On the single-turn prompt `"Some teachers are singers. All singers are artists. Are some teachers artists?"`, `textVSA` / `reasoning` returned `"Continue when you like."` (it worked on `6.7.186` and needs attention alongside `eval-s3` `identity-and-anaphora` `27/40`).
- `coherence-308` Category E (multi-turn session property memory) remains `0/32` because `textVSA` / `reasoning` still routes most property questions to `knowledge-find` or the board (see Astra #8 / Opus D; targeted next in `textvsa-v50`).
- Drawing gaps flagged by Opus #5 & Astra #5 (`same-again` last-action register, `chains`, `nodes-then-arrows`, non-board object colour/property questions, ambiguous edge deletion, `pairs.mjs` weak swap) are queued next for **`textvsa-v50`**.
- `tests/support.test.mjs` (pre-existing `blend86`-era test expecting an empty initial board) remains unchanged.

Artifacts copied beside this file: `stage-187.json` and `browser-textVSA-187.json`.

## 6.7.186, 29 December

**Pinned commits:** `soplang-nlu` `f83704a5`, `symbolic-spell` `f2c2304`, `sop-llm-dataset` `2042e871`, `wireVM-webmeet` `71949c9c`.

### 4-Module Cortical VSA Architecture (initial Chat download: 28.0 MB, zero `rVSS`/`brainVSS`)

| Module | Role | Staged asset | Bytes | SHA-256 | Delegation / threshold |
| --- | --- | --- | ---: | --- | --- |
| `syntacticChunker` | Cuts messages into independent parts & emits `syntactic-chunk` wires | `nlu/chunker-i8.sc.gz` | 9,108,662 | `cd2d8b473b84…` | Always runs first on `textVSA`/`toolLLM`/`apiLLM` |
| `textVSA` | Pure-drawing policy & shared DistilBERT-derived lexical table (`said`) | `twice-textVSA-10b91ffdd02e.zip` | 10,025,552 | `10b91ffdd02e…` | `textvsa-v49-soup50` (50/50 soup of `v48-soup70` + `v49-pass2`) |
| `reasoning` | Syllogisms, taxonomy, identity lookups, calc & counterfactuals (`tool.reason-*`) | `twice-reasoning-b2ec34ef3bda.zip` | 4,271,659 | `b2ec34ef3bda…` | `reason-s11-soup35` (65% `s9` + 35% `s11-p6`), `defaultReasonSure = 0.03` |
| `smallTalk` | Greetings, visitor facts, remarks & story sketches (`tool.draw-sketch`) | `twice-smallTalk-ae3ef9dbfd82.zip` | 4,204,025 | `ae3ef9dbfd82…` | `smalltalk-p189-pass8`, `sure = 0.24`, `sureTopic = 0.18`, `sureFact = 0.10`, `sureAbout = 0.15` |
| `commonsense` | Gzip-compressed taxonomic & commonsense triple graph (`50,020` triples) | `commonsense.json.gz` | 379,847 | `ebba6fb35093…` | Loaded only when `reasoning` is active (`0/80` `person` hits) |

### Key fixes in 6.7.186 (Review #4)

- **Commonsense taxonomy hygiene (`build-commonsense.py`, `solver.mjs`):** broadened `HUMAN_SINKS` (`artist`, `musician`, `actress`, `painter`, `writer`, `conductor`, `inventor`, etc.), removed wrong-sense WordNet/ConceptNet homonym edges (`("wood","actress")`, `("wood","conductor")`, `("wood","writer")`, `("thrush","singer")`, `("singer","inventor")`, `("hawk","militarist")`, `("bear","investor")`, `("substance","capital")`, `("capital","character")`), and added biological disjointness pairs (`bird/fish/reptile/plant/insect/canine/feline/equine/bovine/ungulate` vs `human/person`). Everyday non-human taxonomy test dropped from `36/80` to **`0/80` classified as `person`** (`>=66/80` right kind, `dog`/`bus` → `no`, `trout` → `yes`). Also stopped stemming known `cs.terms` (`hammer → ham`), superseded earlier-turn `made_of`/`at_loc` facts on updates, prioritized session `at_loc` over generic habitat, and worded `wt.some`/`wt.most` accurately (`"some bakers are rich"`, `"Yes, probably"`).
- **Comma-safe paired negated arrow ends (`negation.mjs`):** propagated negation across bare markers in paired `"not from Harbor to Intake"` phrases so `Intake` is blocked while shared `Harbor` stays free, guarded by pause/comma boundaries so `"Connect from Cache, not from Harbor, to Intake."` keeps `Intake` free.
- **`pack-talk.mjs` Astra §1 parity fix + `reason-s11-soup35`:** fixed `resolveReasonCalls` to pass raw `wireText(...)` into `applyReasonAssert` and advance `lastSubject` across `reason-assert`/`kb`/`query`; fixed `advanceSession` with `ensureReasonState`. Audited across `200` multi-turn conversations (`592` turns, `630` `register.reason.*` registers): **`0` mismatches**. Regenerated `reasoning-v9-188` (`5,227` convs, `480` distinct Category E property-memory, `360` multiclause/named-person, `1,500` unasked-field-lookup + `300` multi-known-lookup, `0` eval overlap). `reason-s11` trained at `RATE=0.0003`; promoting `reason-s11-soup35` (`65% s9 + 35% s11-p6`) raises `5×5` probe **`11/20 → 14/20`**, `heldout` **`295/316 → 300/316 (94.9%)`**, `coh308` wrong **`47 → 30`**, `D_deductive_chains` **`55/58 → 57/58 (98.3%)`**, `coh600-del` **`339/600 → 355/600 (59.2%)`** (`F`: `42 → 56`), while `knowledge163` delegated is `171/202` (vs `176/202`).
- **`textvsa-precision189` v2 + `textvsa-v49-soup50`:** fixed `all-except` encoding in `encode-precision189-draw.mjs` (`neg`: `959 → 1,179/1,200`, `0` `indexOf` crashes), verified shuffled board IDs (`obj1` share: `polite 23.0%`, `neg 20.1%`), removed `op_move_ask`, added `600` comparison/superlative delegation rows (`0` eval overlap). Promoting `textvsa-v49-soup50` (50/50 soup of `v48-soup70` + `v49-pass2`, identical `said.sha256` `d97c1cc87148…`) sets a new `compare3` whole-drawing record (**`826/1,049 = 78.7%`**), improves `edits` (`94.7% → 95.0%`), `heldout-wordings` (`72.8% → 73.9%`), `place` (`95.6% → 97.8%`), `eval-s3 heldout --full-page` (**`269/316 → 279/316 = 88.3%, 6/6 mandatory`** — fixing `"Can a terrier photosynthesize?"`), and keeps `0/89` excluded nodes changed on negations.

### Comparison: `6.6.185` → `6.7.186`

| Suite (exact mode) | Metric | 6.6.185 | **6.7.186** | Delta |
| --- | --- | ---: | ---: | ---: |
| `compare3` whole drawings (1,049) | Exact drawing | 821 (78.3%) | **826 (78.7%)** | **+0.5%** |
| `compare3` a node lost (1,049) | Lost | 3 (0.3%) | **3 (0.3%)** | 0.0% |
| `compare3` edits (300) | Exact | 284 (94.7%) | **285 (95.0%)** | **+0.3%** |
| `compare3` rare ops (325) | Exact | 282 (86.8%) | **281 (86.5%)** | -0.3% |
| `compare3` arrow ends (272) | Exact | 219 (80.5%) | **216 (79.4%)** | -1.1% |
| `compare3` negations (89) | Exact / excl. changed | 77 (86.5%) / 0 | **77 (86.5%) / 0** | 0.0% |
| `compare3` heldout-wordings (261) | Exact | 190 (72.8%) | **193 (73.9%)** | **+1.1%** |
| `compare3` turns (160) / refs (160) | Exact | 135 / 102 | **136 / 104** | **+1 / +2** |
| `probes` place (45) / all-but-one (16) | Exact / lost | — | **44 (97.8%) / 0 lost** | — |
| `kept` round17 (457) / before-round14 (1,918) | Exact | 346 / 1,745 | **341 / 1,742** (`0` destr.) | -5 / -3 |
| `eval-s3` `heldout` (316, **delegated**) | Verdict (mand.) | 298 (94.3%) | **300 (94.9%, 6/6)** | **+0.6%** |
| `eval-s3` `heldout` (316, **`--full-page`**) | Verdict (mand.) | 269 (85.1%, 5/6) | **279 (88.3%, 6/6)** | **+3.2%** |
| `knowledge163` (202, **delegated**) | Exact `(find,get,val)` | 177 (87.6%) | **171 (84.7%)** | -2.9% |
| `knowledge163` (202, **`--full-page`**) | Exact `(find,get,val)` | 167 (82.7%) | **167 (82.7%)** | 0.0% |
| `coherence-308` (**delegated**) — Cat E is **session property memory** | Right / wrong | 164 (53.2%) / 47 | **161 (52.3%) / 30** | **-17 wrong** (`D=57/58=98.3%`, `E=0/32`) |
| `coherence-308` (**`--mode full-page`**) — Cat E is **session property memory** | Right / wrong / `drawQ` | 144 (46.8%) / 34 / 24 | **144 (46.8%) / 27 / 23** | **-7 wrong**, `A=52/72`, `D=57/58` |
| `coherence-wide-600` (**delegated**) — Cat E is **KB lookup** | Right / wrong | 339 (56.5%) / 65 | **355 (59.2%) / 52** | **+2.7%**, `F=56/70`, `E=75/80` |
| `coherence-wide-600` (**`--mode full-page`**) — Cat E is **KB lookup** | Right / wrong | — | **330 (55.0%) / 49** | `E=75/80 (93.8%)` |
| `5×5` `(told X, asked unknown Y)` probe (20) | Refused w/o leak | 11/20 (55.0%) | **14/20 (70.0%)** | **+15.0%** (`s11-p6` raw: `17/20`) |
| Chromium `replay-run.mjs` (`MODEL=textVSA`, `browser-textVSA-186.json`) | 10 story demos / 110 msgs | 10/10, 115n/113a, 0 err | **10/10, 115n/113a, 0 err, 0 empty, 0 ref, 207.2 ms/msg** | clean |
| `wireVM-webmeet` `npm test` | Audits + tests + catalog | 517/517 + 9/9 + 95 | **519/519 + 9/9 + 95** | +2 tests |

**Note on Category E:** `coherence-308` Category E (`0/32`) tests multi-turn **session property memory** (different objects/materials/locations updated across turns), whereas `coherence-wide-600` Category E (`75/80 = 93.8%`) tests **KB lookup** (legs/young of animals). They measure distinct capabilities and are reported separately.

**Known honest limitations (verified in live Chromium `smoke-186b`):**
- On single-turn `"Is a dog a person?"` and `"Is a trout a fish?"`, `reasoning` deferred (`opMargin < 0.03` / `frame-confirm`), so live chat returned `"I don’t know that yet."` via `smallTalk:tool.frame-confirm`, even though `commonsense.json.gz` + `solver.mjs` return `No` / `Yes` on all 24/24 unit tests (`Is a bus a person?`, `Can a terrier photosynthesize?`, `Is a hammer a tool?`, and `teachers/singers/artists` all pass live).
- `reason-s11-pass6` alone reached `17/20` on the `5×5` probe (`85.0%`), but regressed `knowledge163` (`176 → 158/202`); `reason-s11-soup35` balances `14/20` (`70.0%`, `job → city` among the 6 remaining pairs) with `300/316` `heldout` and `355/600` `coh600`.
- `coherence-308` Category E (session property memory) remains `0/32` under `reason-s11-soup35` (while `pass6` alone scored `1/32`).
- `tests/support.test.mjs` (pre-existing `blend86`-era test) still fails as noted in `6.6.185`.

Artifacts copied beside this file: `stage-186.json` and `browser-textVSA-186.json`.

## 6.6.185, 29 December

**Pinned commits:** `soplang-nlu` `f83704a5`, `symbolic-spell` `f2c2304`, `sop-llm-dataset` `edc4364a`, `wireVM-webmeet` `d164245d`.

### 4-Module Cortical VSA Architecture (initial Chat download: 28.0 MB, zero `rVSS`/`brainVSS`)

| Module | Role | Staged asset | Bytes | SHA-256 | Delegation / threshold |
| --- | --- | --- | ---: | --- | --- |
| `syntacticChunker` | Cuts messages into independent parts & emits `syntactic-chunk` wires | `nlu/chunker-i8.sc.gz` | 9,108,662 | `cd2d8b473b84…` | Always runs first on `textVSA`/`toolLLM`/`apiLLM` |
| `textVSA` | Pure-drawing policy & shared DistilBERT-derived lexical table (`said`) | `twice-textVSA-6317a9b64cd4.zip` | 10,025,946 | `6317a9b64cd4…` | Runs first on every turn; delegates non-drawing turns |
| `reasoning` | Syllogisms, taxonomy, identity lookups, calc & counterfactuals (`tool.reason-*`) | `twice-reasoning-96fff6b497cc.zip` | 4,253,922 | `96fff6b497cc…` | `defaultReasonSure = 0.03` (shared `said`) |
| `smallTalk` | Greetings, visitor facts, remarks & story sketches (`tool.draw-sketch`) | `twice-smallTalk-ae3ef9dbfd82.zip` | 4,204,025 | `ae3ef9dbfd82…` | `sure = 0.24`, `sureTopic = 0.18`, `sureFact = 0.10`, `sureAbout = 0.15` |
| `commonsense` | Gzip-compressed taxonomic & commonsense triple graph (`50,280` triples) | `commonsense.json.gz` | 380,907 | `83bf90992b82…` | Loaded only when `reasoning` is active |

**Comparison baselines (`settings.html`):** per owner decision (29 Dec), `wireVSS`, `toolVSS`, `toolLLM`, and `apiLLM` are not retrained and their model cards explicitly state *"Standalone comparison baseline: does not use the reasoning model, smallTalk or commonsense."* (Compare models orders engines `textVSA, wireVSS, toolVSS, toolLLM, apiLLM` and fits all 5 columns on one row at `375px` mobile width).

### Key fixes in 6.6.185

- **`smalltalk-p189-pass8` restores 10/10 homepage story demos:** fixed training starvation (only `1.6%` of `draw-sketch` rows previously had known visitor facts and `0.9%` were at `turn > 0`), added multi-subject `draw-sketch` deduplication and `canRescueSketch` margin rescue in `smalltalk.mjs`, and separated `sketchResponse` from `toolResponse` in `dialog.mjs`. On `c-holdout.jsonl` (1,084 turns, `--rollout --gated --sure 0.24`): `precisionWhenAnswering` **`94.70% → 97.37%`**, `toneClash` **`37 → 28`**, `fact precision` **`33.65% → 40.96%`**, `knownFactAsked` **`3/61 → 1/40`**.
- **Everyday `is_a` taxonomy backfill (`build-commonsense.py`, `solver.mjs`):** prioritized concrete WordNet noun synsets over act/attribute senses and backfilled ConceptNet/OpenCyc parents (`50,280` triples); verified `hammer → tool`, `chair → furniture`, `carrot → vegetable`, `rose → flower`, `dolphin → fish (no)`, `pig → fly (no)`.
- **No drawing on multi-part questions (`dialog.mjs`, `smalltalk.mjs`):** added wire-only `readingHasQuestion` / `messageQuestion` so declarative premises in a question turn never trigger `tool.draw-sketch` (`drewOnQuestion = 0` on both `coherence-308` and `coherence-wide-600`), while declarative stories still sketch even after speculative `reasoning` `prepare`.
- **Other fixes:** `hasLookupSyntax` stops spurious `"Tomasz."` declarative lookups; person-scoped `either_or` and open WH `has_prop` in `solver.mjs`; removed flowery `"stray hour"` line from `talk.json` and regenerated `talk-book.mjs`; `symbolic-spell` `f2c2304` protects repeated sentence-initial proper nouns (`Socrate... All Mans → All Men`).

### Verification & measured benchmarks

| Suite | Metric | Score |
| --- | --- | --- |
| `eval-s3` `heldout.jsonl` (316, delegated) | Verdict accuracy | **298/316 (94.3%)** |
| `eval-s3` `heldout.jsonl` (316, `--full-page`) | Verdict accuracy | **269/316 (85.1%)** (`5/6` mandatory) |
| `knowledge163/heldout.jsonl` (202, delegated) | Exact `(find, get, value)` | **177/202 (87.6%)** (on-record `90.4%`) |
| `knowledge163/heldout.jsonl` (202, `--full-page`) | Exact `(find, get, value)` | **167/202 (82.7%)** (on-record `86.2%`) |
| `coherence-308` (delegated, `reasonSure=0.03`) | 3-way right | **164/308 (53.2%)**, `D=55/58`, `drewOnQuestion=0` |
| `coherence-wide-600` (delegated, `reasonSure=0.03`) | 3-way right | **339/600 (56.5%)**, **`E=75/80 (93.8%, wrong=0)`**, `drewOnQuestion=0` |
| `c-holdout` (1,084 turns, `--rollout --gated`) | Precision when answering | **111/114 (97.37%)**, `toneClash=28`, `fact prec=40.96%` |
| Chromium `replay-run.mjs` (`MODEL=textVSA`, `browser-textVSA-185.json`) | 10 story demos / 110 msgs | **10/10 drawn: 115 nodes, 113 arrows, 0 errors, 0 empty, 0 refused, 172.2 ms/msg** |
| Playwright mobile (`375×812`) & desktop smoke check | UI, cards, live probes | **0 errors, 0 `rvss.zip` downloads, 5-column mobile grid (`375 === 375`)** |
| `wireVM-webmeet` `npm test` | Audits + tests + catalog | **517/517 pass + 9/9 audits + 95 tools** |
| `nlu-demo` `node --test tests/*.test.mjs` | Staging & UI tests | **43/45 pass** (`release184.test.mjs` 4/4, `release182`, `apillm`, `toolllm`) |

**Known issues & pre-existing notes:**
- `tests/support.test.mjs` (21 Dec `blend86` era, commit `e9065957`) fails for `toolVSS` & `wireVSS` (`['Alex']` vs `[]`) because `starts162` seeds `Client`/`API`/`Cache` in `session.mjs`; pre-existing since `6.0.178` and intentionally left untouched.
- `reason-s10` was **not** promoted because it ran at `lr=0.001` (`3.33×` above `reason-s9`'s `lr=0.0003`), regressing `knowledge163` (`87.6% → 68.3%`) despite boosting `C_unanswerable` (`16/32 → 23/32`). It is scheduled next as `reason-s10b` at `RATE=0.0003`.
- In live Chromium chat, `"Where do I live?"` after `"I'm a taxi driver. My boss lives in Oslo."` returned `"taxi driver."` (did not store city as Oslo, but `reason-s9` confused `field.city` with `field.work`), and `"Can a terrier photosynthesize?"` was intercepted by `textVSA` `tool.draw-examples` on `--full-page` (addressed next by `textvsa-v49` with `textvsa-precision189`).

Artifacts copied beside this file: `stage-185.json` and `browser-textVSA-185.json`.

## 6.4.183, 28 December, 11:38

**Diagram arrow & endpoint-node protection** (`wireVM-webmeet` `2b51c11`, `sop-llm-dataset` `da02b8c5`):

- **Typo recognition for long edge nouns (`described.mjs`, `delete.mjs`, `references.mjs`, `arrow.mjs`):** conservative 1-edit Damerau-Levenshtein check requiring the same starting letter and target length ≥ 5 (`arraw`, `arow`, `arrrow`, `arro`, `arorw`, `conection`, `connecion`), rejecting `narrow`, `marrow`, `barrow`, `allow`, `array`.
- **Syntactic object-vs-endpoint guard (`delete.mjs`):** `"remove the arraw between leo and Fog"` (and even an unknown non-node object followed by `between`/`from`/`to` endpoints) refuses deleting `Leo` and `Fog` and names the arrow short ID (`Say “delete a32” to remove the arrow.`).
- **Direction-reversal vs. duplicate arrow (`parameters/index.mjs`, `scene.mjs`):** `draw-arrow` refuses adding a duplicate opposite arrow when an opposite arrow exists and the request asks to reverse/change direction without an arrow-creation verb (`Say “reverse a32” to change its direction.`); `reverse`/`redirect`/`reconnect` forbid creating parallel duplicate arrows when `reuseArrows` is enabled.
- **Ambiguous arrow prompt (`arrow-phrase.mjs`, `draw.mjs`):** when two opposite arrows connect the same pair, singular arrow lookup returns both as ambiguous and `draw-ask` responds `"Which arrow, a4 (Leo → Fog) or a5 (Fog → Leo)?"`.
- **`anchorWires` gerund crash fix (`chunker-reading.mjs`):** restricts `subject`/`complement` ref attachment to `c.kind === 'nominal'`, preventing `Bad reference subject=$u0.x0 (syntax.clause)` on messages such as `"Grouping Stock and Checkout shows they share the same cabinet while Bakery stands outside."`.

**`smallTalk` reply quality, conversation seeding & real-page evaluation:**

- **Plain, everyday replies (`talk.json`):** rewrote 111 florid similes, metaphors and melodramatic sympathy entries across `reactions`, `lines` and `moves_pieces` into short natural wording (0 duplicates, all coverage and sensitive-tone rules intact).
- **Per-conversation seed (`talk.mjs`, `smalltalk.mjs`, `stage.mjs`):** fixed the `seed = 0` repetition bug where 9 of 12 conversations shared 2 greetings. Each conversation now initializes its seed from its opening words, a counter, and a random browser `seedOffset` (8/9 greetings unique on the 12-conversation suite).
- **No generic wallpaper (`smalltalk.mjs`):** with `requireAbout = true` (default), non-direct, non-sensitive acts without a concrete `{about}` template pass instead of replacing today's concrete reflection (`c2-converse.json`: 22 replaced vs. 27, 0 florid similes, 0 drawing diffs, concrete `{about}` hits kept: `"Sorry to hear about the oven."`, `"Sorry to hear about your laptop."`, `"No harm done over the typo."`).
- **Real-page blind comparison (`measure-talk.mjs --today-archive --rollout --gated`, `judge-pairs.py`):** now runs full `textVSA` page circuits with `installCircuits`, includes turn/board/fact context, and writes `pworker` packets (`--prepare-only`, no direct `agy` CLI subprocess). On `c-holdout.jsonl` (1,084 turns), real `textVSA` replies differed from bare `acknowledgement()` on **`795/1,084` turns (73.3%)**, confirming the earlier `205 vs 73` comparison was not against the real page; 5 packets (`217` differing pairs) are prepared in `runs/v42/talk/judge-c2/packets/`.

**Verification:**

- `wireVM-webmeet` `npm test`: **479/479 pass** + full audit + catalog (95 tools). `nlu-demo` tests: **3/3 pass**.
- Owner's exact 4-turn `ferry` (`Leo`/`Fog`) replay on `docs/session.mjs`: both `arraw` and `arrow` pass with `0` nodes lost and `1` edge max (no duplicate opposite arrow).
- Headless Chromium (`pworker`): `textVSA` **10 demos, 110 messages, 162 nodes, 171 arrows, 0 refused, 0 empty, 0 errors (`185.5 ms/msg`)**; `wireVSS` **156 nodes, 165 arrows, 0 refused, 0 empty, 0 errors (`179.3 ms/msg`)**.

**No sealed table of the review stands behind this release.**

## 6.4.182, 28 December, 10:55

**textVSA is now the default model** (first in `#mode`, Settings and Guide). Default chat downloads **23.3 MB** (`textVSA` 10.0 MB + `syntacticChunker` 9.1 MB + `smallTalk` 4.2 MB), fetching **zero** `rvss.zip`, `brainvss.zip` or `cutter-r3.json`.

**smallTalk and `ack-fallback` are wired into `textVSA` chat** through `dialog-start` and `dialog-reply` (both off in Compare models and evaluations). `smallTalk` was retrained (`talk-c1-pass6`, `c78d51cbdecc…`, sharing `textVSA`'s word table, `19,497` rows, 6 passes, `HELD=0`, unified `askedQuestion`/`askedField` state) and runs with four fixes: `circuit-policy.mjs` preserves the 4th argument `text`; `start()` never injects `dialog.claim` (`prepare`); `reply()` executes zero extra calls when unsure/`!wording`, keeps `profile-infer` off by default (10% precision), suppresses filler reactions on `changed`, and passes on `answered`. `dialog-reply` also exposes `unhandledParts` per circuit and runs `ackFallbackModule` (`origin: 'ack-fallback'`) so a bare `STOP` with unsure `smallTalk` never leaves an empty reply. Every reaction and stored fact carries its own `origin` (`smallTalk` or `ack-fallback`). Examples from chat:

- `"Hi there!"` → `"Cheerful start, like opening a window on a still room. What should I call you?"` (`smallTalk`)
- `"Honestly the oven broke twice last Tuesday and I nearly cried."` → `"Sorry to hear about the oven."` (`smallTalk`, was `"Hmm."`)
- `"Rough morning, the oven broke down."` → `"Right, Rough morning the oven broke down."` (`ack-fallback`)

**toolLLM and apiLLM run on `syntacticChunker`** (no `rVSS` download). **Settings** now show only controls that apply to the selected engine (`#reader` hidden on `textVSA`/`toolLLM`; `apiLLM` shows only `direct`/`chunker`; `wireVSS`/`toolVSS` show only `rvss`/`brainvss`; `context-size`/`full-window` hidden on `toolLLM`; `#joint-limits` hidden on `apiLLM`).

**`anchorWires` (`chunker-reading.mjs`)** now preserves `syntax.coordination`, `complement` and `syntax.relation` wires so `acknowledgement()` reflects full sentences (verified on `"I run a tiny sourdough bakery down by the docks."`).

Measured outside the page, in percent, with the tools of this build (`HOOKS=chunker-hooks.mjs`, `chunker-i8.sc.gz` for chunker engines; `smallTalk` and `ack-fallback` off). `toolLLM (chunker)` is `gemma-181-chunker` (same weights, `syntacticChunker`, no retraining).

| | cases | textVSA 6.3.181 | **textVSA 6.4.182** | wireVSS | toolVSS | toolLLM (chunker) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| ordinary requests: whole drawings right | 1,049 | 76.9 | 76.7 | 72.9 | 67.1 | 78.6 |
| a node that should stay is gone | 1,049 | 0.4 | 0.4 | 0.5 | 0.6 | 0.3 |
| changes to a drawing right | 300 | 95.3 | 95.3 | 94.3 | 93.3 | 92.7 |
| rare operations: right | 325 | 85.5 | 85.5 | 77.5 | 79.4 | 90.8 |
| ends of arrows not said by name | 272 | 74.3 | 74.3 | 68.4 | 61.8 | 82.7 |
| no tool can serve it: said so, drawing untouched | 40 | 87.5 | 87.5 | 85.0 | 77.5 | 100.0 |
| negations exact | 89 | 82.0 | 82.0 | 84.3 | 77.5 | 88.8 |
| a node that was to be left alone is changed | 89 | 4.5 | 4.5 | 2.2 | 9.0 | 1.1 |
| questions of fact: answered from a record | 202 (190*) | 92.6* | 93.1 | 89.5* | 90.0* | 96.5 |
| messages of round 17 kept out: right | 457 | 76.6 | 75.9 | 63.9 | 60.6 | 86.2 |
| written messages kept out of the fits: right | 1,918 | 93.2 | 93.2 | 89.8 | 86.5 | 95.2 |
| of these, a node that should stay is gone | 1,918 | 0.0 | 0.0 | 0.2 | 0.2 | — |
| remarks that ask for nothing: drawing untouched | 80 | 82.5 | 82.5 | 67.5 | 58.8 | — |
| requests in the same words: done | 80 | 91.2 | 91.2 | 91.2 | 90.0 | — |
| a node told by its place: right | 45 | 95.6 | 95.6 | 91.1 | 91.1 | — |

`*` 6.3.181, `wireVSS` and `toolVSS` counted 190 of 202 questions of fact (leaving out 12 in old training rows); `textVSA 6.4.182` and `toolLLM (chunker)` report all 202 (`188/202` = 93.1%, `195/202` = 96.5%).

**Why 2 whole drawings (`807 -> 805/1049`) and 3 round-17 rows (`350 -> 347/457`) shifted in `textVSA 6.4.182`:** `anchorWires` now emits `syntax.relation`/`syntax.coordination` wires; `takenOut` hides `syntax.*` wires, but `channel.turn` still encodes `COUNT(member)` (e.g. `12 -> 13` on `t100`), slightly shifting `textVSA`'s `channel.turn` embedding without retraining. All other 13 sets are identical (`all-but-one` exception deletions: `0/16` lost, `15/16` done).

**`smallTalk` (`talk-c1-pass6`, `c-holdout`, 1,084 turns):** act 59.04%, topic 59.78%, tone 57.38%, move 65.50%, kind 64.58%, about 55.15%, factR 32.64%, factP 46.53%, traitP 7.14%. Balanced 50/50 split calibration at `sure=0.112, sureTopic=0.10, sureAbout=0.15`: `even` 178/536 spoke (33.2%), act **86.5%**, `sensFP=0`; `odd` 179/548 spoke (32.7%), act **92.2%**, `sensFP=0` (combined **89.4%**, `top 11/15`). Across 12 conversations (117 turns, `converse-talk.mjs`): `drawingDiffTurns: 0`, `unexpectedDiffTurns: 0`, `startPrepare: 0`, `replyReplaced: 27`, `doubtCount: 41`.

**In the page** (headless Chromium, one computer, 10 demos / 110 messages):
- **`textVSA 6.4.182`** (`browser-textVSA.json`): **162 nodes, 171 arrows, 0 refused, 0 empty replies, 0 page errors, 0.17 s/msg** (`167.0 ms/msg`). UI smoke check (`verify-ui.json`): `pageErrors: []`, `consoleErrors: []`, `forbiddenFetches: []`, 6-turn mixed chat `0.0–0.1 s/msg`, all 5 engines' settings visibility & MB sizes verified.
- **`wireVSS 6.4.182`** (`browser.json`): **156 nodes, 165 arrows, 0 refused, 0 empty replies, 0 page errors, 0.17 s/msg** (`171.6 ms/msg`).

**Known wrong:** "Add two nodes and connect them" connects the whole drawing; "Clear everything but X" refused with hint; "Regulation you must not erase" still deletes; `textVSA` skips a middle sentence in rare stories / keeps name without drawing on `"I'm Ewan. I keep..."`; `WHOLE = 20` is kept provisionally in `6.4.182` and scheduled next to be replaced by semantic/syntactic independence-based splitting (owner decision, 28 Dec 10:42); `syntactic-chunk` flat schema limits are documented in `soplang-nlu/strategies/syntactic-chunk/README.md`; `smallTalk` `profile-infer` stays off (10% precision).

**No sealed table of the review stands behind this release.**

## 6.3.181, 28 December, 08:10

**textVSA no longer needs the syntactic reader.** Until now the page downloaded the reader to cut a message into parts and to give the tools the groups of words. A second small model does both: **syntacticChunker**, 9.1 MB, which writes one flat kind of wire straight from the words (the owner's design, 27 December):

```
"Remove First Review; Elowen stays."
@k1 syntactic-chunk text="Remove" kind=verb form=imperative
@k2 syntactic-chunk text="First Review" kind=nominal verb=$k1 role=complement
@k3 syntactic-chunk text="Elowen" kind=nominal verb=$k4 role=subject
@k4 syntactic-chunk text="stays" kind=verb form=declarative
```

With textVSA the page now downloads 22.8 MB up to its first answer, in place of 56.4 MB (wireVSS: 50.2 MB). wireVSS and toolVSS still read the full syntax.

**textVSA is fitted anew**, from the weights of 6.2.180: three passes over 1,261,288 examples made with syntacticChunker, then a short one over 610,229, of which a tenth is new: visitors who say who they are and go on to tell what they do. Also new in what it learned: messages with many arrows, dictated ones and lists with an arrow a line; a greeting, thanks, praise or a complaint answered in kind; a name or a fact about the visitor.

**A message of at most twenty words is no longer cut into parts** for textVSA; a longer one is cut only between sentences. "Inbound Belt should be orange actually, and a diamond." used to lose its second half.

**For all the models:** the tool that draws what a visitor tells takes "my helper Sam" as Sam, also where the next sentence says only "Sam". Export, the examples, the reset and simple courtesies have tools that a model can be taught; the replies are worded better.

wireVSS, toolVSS and toolLLM keep their weights. wireVSS stays the model a visitor starts with.

Measured outside the page, in percent. textVSA 6.3.181, wireVSS and toolVSS are measured with the tools of this build; textVSA 6.2.180 and toolLLM with those of 6.2.180. Every set is development material or comes from the writers of the training data; none shows how strangers ask.

| | cases | textVSA 6.2.180 | **textVSA 6.3.181** | wireVSS | toolVSS | toolLLM |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| ordinary requests: whole drawings right | 1,049 | 68.9 | 76.9 | 72.9 | 67.1 | 77.0 |
| a node that should stay is gone | 1,049 | 0.3 | 0.4 | 0.5 | 0.6 | 0.2 |
| changes to a drawing right | 300 | 94.7 | 95.3 | 94.3 | 93.3 | 92.3 |
| rare operations: right | 325 | 86.5 | 85.5 | 77.5 | 79.4 | 90.8 |
| ends of arrows not said by name | 272 | 69.9 | 74.3 | 68.4 | 61.8 | 84.2 |
| no tool can serve it: said so, drawing untouched | 40 | 90.0 | 87.5 | 85.0 | 77.5 | 100.0 |
| negations exact | 89 | 82.0 | 82.0 | 84.3 | 77.5 | 87.6 |
| a node that was to be left alone is changed | 89 | 5.6 | 4.5 | 2.2 | 9.0 | 2.2 |
| questions of fact: answered from a record | 190 | 91.1 | 92.6 | 89.5 | 90.0 | 96.3 |
| messages of round 17 kept out: right | 457 | 70.0 | 76.6 | 63.9 | 60.6 | 80.7 |
| written messages kept out of the fits: right | 1,918 | 92.2 | 93.2 | 89.8 | 86.5 | 95.3 |
| of these, a node that should stay is gone | 1,918 | 0.2 | 0.0 | 0.2 | 0.2 | 0.1 |
| remarks that ask for nothing: drawing untouched | 80 | 83.8 | 82.5 | 67.5 | 58.8 | 81.2 |
| requests in the same words: done | 80 | 87.5 | 91.2 | 91.2 | 90.0 | 82.5 |
| a node told by its place: right | 45 | 88.9 | 95.6 | 91.1 | 91.1 | 88.9 |

textVSA is worse than before in three rows, by one to three cases each: rare operations (278 of 325, before 281), requests that no tool can serve (35 of 40, before 36) and remarks left alone (66 of 80, before 67). One more ordinary drawing in 1,049 loses a node.

573 messages of the newest writing round, kept out of the fit: 93.5 right. Before the short last pass, which was the first to see that round, it was 55.5. They come from the same writers as the examples.

**In the page** (headless Chromium, one computer, 44 messages, one version after the other): 0.13 s a message on average, 6.2.180 0.14 s, wireVSS 0.15 s.

**The ten stories of the page, 110 messages, played with textVSA:** 162 nodes and 171 arrows, no page error, no refused call; 6.2.180 drew 153 and 158. wireVSS draws 156 and 165 (before 155 and 162). More nodes are not by themselves better, so the messages were read one by one. Known to be wrong still:

- "I'm Ewan. I keep the lighthouse on Grey Point." keeps the name and draws nothing.
- "Biscuit barked at the lamp." is passed over between two sentences that are drawn, so "Turn Biscuit into a diamond." finds nothing.
- "Arlo bought Joy a bell for the bike." points at Mrs Bell, who is on the drawing.
- Some replies to a feeling or an aside are still empty or odd ("So then, she still lets.").

**No sealed table of the review stands behind this release.** The owner asked on 26 December, 23:34, for all the models to be published, to try them by hand.

## 6.2.180, 27 December, 20:51

**textVSA is new, in "Compare models" and in Settings.** It is the owner's design (wireVM-webmeet `0f556ea`). It differs from wireVSS at both ends.

On the way in it reads the words of a message and not the wires of its syntax. What a word means comes from the word table of DistilBERT, 30,522 pieces of words with 192 numbers each; the rest of DistilBERT is not used. A text also says where it stands in the message and whether a pause is beside it. The syntax still cuts the message into parts and still says which texts a call may name.

On the way out it writes the call as one vector, in the form that the wire of the call has:

```
@t2 tool.draw-set target=$obj3 property=$p.shape value=$literal.star
    TYPE ⊙ tool.draw-set + TARGET ⊙ (code of $obj3) + PROPERTY ⊙ (code of $p.shape) + VALUE ⊙ (code of $literal.star)
```

The predicted vector is not clean. The most alike of the tools is taken first. The schema of that tool then says which keys follow; each is unbound from the vector and compared with the codes of the wires that the schema allows. The network makes the code of a wire while it reads.

It was fitted from nothing on 884,559 examples, five passes; in the last two, half of the examples came with other names in place of their own, so that the model learns from what stands around a name and not from the name. The other models went on from earlier fits and learned from 845,157, so the table compares what is on the page and not the two designs. A wireVSS fitted from nothing on the same examples comes next.

wireVSS, toolVSS and toolLLM keep their weights. The tools are new, for all of them:

- **"All but X".** In 16 ways of saying that a node stays ("just not X", "leave X alone", "without touching X"), eight took the node with the rest. Now none does. "Delete all the boxes including X" deletes all of them; it deleted only X.
- **"Them" and "both"** are the nodes that the message has just made, and not the whole drawing.
- **A node told by its place**: "the last one on the right" was read as the first on the left.
- **"Keep only X"** deletes the others when a model asks for it. The models of this page have not learned to; the next fit teaches it.
- **"X hangs off Y"** is no wish to delete.
- **A step back with something else in the same message.** One "redo" returns what an undo took away, unless another part of the message has changed the drawing since; then it is gone. The page now asks first when a model proposes that. A review found it: "when charles darwin was born" had been read as an undo, then a new node.

Measured outside the page, in percent, all with the tools of this build. Every set is development material or comes from the writers of the training data; none shows how strangers ask. Twelve of the 202 questions of fact are left out: old training rows held them word for word.

| | cases | wireVSS | textVSA | toolVSS | toolLLM |
| --- | ---: | ---: | ---: | ---: | ---: |
| ordinary requests: whole drawings right | 1,049 | 72.8 | 68.9 | 67.1 | 77.0 |
| a node that should stay is gone | 1,049 | 0.5 | 0.3 | 0.6 | 0.2 |
| changes to a drawing right | 300 | 94.3 | 94.7 | 93.3 | 92.3 |
| rare operations: right | 325 | 77.5 | 86.5 | 79.4 | 90.8 |
| ends of arrows not said by name | 272 | 68.4 | 69.9 | 61.8 | 84.2 |
| no tool can serve it: said so, drawing untouched | 40 | 85.0 | 90.0 | 77.5 | 100.0 |
| negations exact | 89 | 84.3 | 82.0 | 77.5 | 87.6 |
| a node that was to be left alone is changed | 89 | 2.2 | 5.6 | 9.0 | 2.2 |
| questions of fact: right | 190 | 90.5 | 91.6 | 91.1 | 98.4 |
| messages of round 17 kept out: right | 457 | 63.9 | 70.0 | 60.8 | 80.7 |
| written messages kept out of the fits: right | 1,918 | 89.8 | 92.2 | 86.5 | 95.3 |
| of these, a node that should stay is gone | 1,918 | 0.2 | 0.2 | 0.2 | 0.1 |
| remarks that ask for nothing: drawing untouched | 80 | 67.5 | 83.8 | 58.8 | 81.2 |
| requests in the same words: done | 80 | 91.2 | 87.5 | 90.0 | 82.5 |
| a node told by its place: right | 45 | 91.1 | 88.9 | 91.1 | 88.9 |

The questions of fact were scored again from the same recorded replies on 27 December, 21:21: a question that names the right thing and field and gets no record back is no longer right. wireVSS 89.5, textVSA 91.1, toolVSS 90.0, toolLLM 96.3 (review of 20:13, point 3).

The remarks and requests are 80 pairs on one drawing each, in nearly the same words. A remark passes when the drawing stays as it was. textVSA leaves the drawing alone after a remark more often than the others, and does slightly fewer of the requests. It changes the node that was to be left alone in 5 of 89 negations; wireVSS in 2.

| in the page, headless Chromium, one computer | wireVSS | textVSA | toolVSS | toolLLM |
| --- | ---: | ---: | ---: | ---: |
| a message of 1 to 5 words, on average, syntax included | 0.33 s | 0.33 s | 0.20 s | 2.5 s |
| 6 to 12 words | 0.37 s | 0.41 s | 0.27 s | 2.4 s |
| 13 to 25 words | 0.74 s | 0.66 s | 0.48 s | 4.0 s |
| 26 to 45 words | 0.92 s | 0.87 s | 0.73 s | 4.5 s |
| 46 to 80 words | 2.9 s | 2.2 s | 1.5 s | 10.2 s |
| more than 80 words | 3.9 s | 2.6 s | 1.8 s | 11.0 s |
| all 90 messages | 1.00 s | 0.82 s | 0.58 s | 4.4 s |
| to download | 3.7 MB | 10 MB | 2.4 MB | 292 MB |

The same 90 messages for each model, while the computer did other work too, so the times compare the models and are not the best the page can do: in 6.1.179 wireVSS took 0.23 s on average over 22 messages of up to 25 words. No phone was measured.

The ten replay stories, 110 messages, run in the page with wireVSS, textVSA and toolVSS without a page error, and no node is lost. After 29 messages textVSA changes the drawing otherwise than wireVSS, read one by one: 10 times it draws something that the story says and wireVSS missed ("Her daughter Mila fears the bees"), 12 times it misses something, once both, and 6 times the difference only follows from an earlier one. Its plain mistake is "Turn Nora into a hexagon", twice in the stories with two names: it takes "Turn Nora" for a name and changes nothing. wireVSS does it. textVSA also fills a profile in six of the ten stories, wireVSS and toolVSS in all ten.

**No sealed table of the review stands behind this release.** The owner asked on 26 December, 23:34, for all the models to be published, to try them by hand.

## 6.1.179, 27 December, 08:18

**toolLLM is back in "Compare models", fitted anew.** It is FunctionGemma 270M, taught the requests of 6.0.178 in one pass that went on from its fit of the day before, and asked for the same 75 tools (wireVM-webmeet `abdbcac`). It reads the text of the message, the other two its wires. Its 292 MB are fetched only when it is chosen. The weights published on 16 December, of the old tools, leave the site.

wireVSS, toolVSS and the tools are those of 6.0.178: the 110 messages of the ten replay stories get the same replies and the same drawings as there.

Measured outside the page, in percent, all with the tools of 6.0.178. Every set is development material or comes from the writers of the training data; none shows how strangers ask.

| | cases | wireVSS | toolVSS | toolLLM |
| --- | ---: | ---: | ---: | ---: |
| ordinary requests: whole drawings right | 1,049 | 72.8 | 67.1 | 77.2 |
| a node that should stay is gone | 1,049 | 0.5 | 0.6 | 0.2 |
| changes to a drawing right | 300 | 94.3 | 93.3 | 92.3 |
| rare operations: right | 325 | 77.5 | 79.4 | 90.8 |
| ends of arrows not said by name | 272 | 68.4 | 61.8 | 84.2 |
| no tool can serve it: said so, drawing untouched | 40 | 85.0 | 77.5 | 100 |
| negations exact | 89 | 83.1 | 76.4 | 85.4 |
| a node that was to be left alone is changed | 89 | 2.2 | 9.0 | 3.4 |
| questions of fact: right | 202 | 91.1 | 91.6 | 98.5 |
| messages of round 17 kept out: right | 457 | 63.9 | 60.6 | 81.0 |
| written messages kept out of the fits: right | 1,918 | 89.7 | 86.5 | 95.2 |

In 2 of the 1,918 toolLLM removed a node that should stay.

| in the page, headless Chromium, one computer | wireVSS | toolVSS | toolLLM |
| --- | ---: | ---: | ---: |
| one prediction | 78 ms | 29 ms | 570 ms |
| a message, on average, syntax included | 0.23 s | 0.09 s | 1.7 s |
| the slowest of 22 messages | 0.46 s | 0.18 s | 3.1 s |
| to download | 3.7 MB | 2.4 MB | 292 MB |

No phone was measured.

The ten replay stories with toolLLM reach 162 nodes and 174 arrows, a profile in eight of the ten, no node lost, no message refused and no page error.

toolLLM writes its call as text, so it can write a name that is not there: 1.4% of its calls are such, and they are refused, not repaired.

**The review measured wireVSS and toolVSS on its hidden sets on 27 December, 08:10** (`review.md` of wireVM-webmeet, `db22e41`), toolLLM not yet. Against 5.0.177 they are better on most rows and worse on one: of 48 remarks that ask for nothing, 28 change the drawing with wireVSS and 32 with toolVSS, where 25 did. In the same set wireVSS does 37 of 48 requests, where 44 were done. The owner asked on 26 December, 23:34, for all the models to be published, to try them by hand.

## 6.0.178, 27 December, 03:48

wireVSS and toolVSS are both fitted anew, on the same 845,157 rows, with the tools of execution version 20 (wireVM-webmeet `d9d010c`).

- **toolVSS is a new design.** Until now it added all the wires of a message into one sum, which loses which action belongs to which name. It reads them now with two layers of attention, wireVSS with five.
- **A wire is written into its vector in another way**, in both models: the kind of the wire, then each key bound to its value, a repeated key also bound to the number of its appearances. The wires stand in the order of their references. The table of words beside the vector is gone.
- **A number of nodes without names** makes that many nodes: "add 7 new random nodes" gives seven.
- **Groups are found as they are said**: "all nodes except the red or blue ones", "everything with no arrows".
- **Deletions.** A node goes only where the message holds a sign of it, and "Rosie now rides the number 9" is none. "Apart from Kiln, wipe the lot" no longer clears the drawing with Kiln in it; it is refused, and the reply says how to ask.
- **Replies** name what was drawn: "I added “Circle”, a circle.", where the page answered "New nodes are now drawn as circle."
- **With the interview on**, the models are shown the open question only. They were shown every question answered before, closed one of them again, and did not draw the sentence. Fewer questions are asked.

Measured outside the page, in percent. All four models were played with the tools of the night, so the figures of 5.0.177 differ a little from those of its own notes. Every set is development material or comes from the writers of the training data; none shows how strangers ask. Round 17 was written from the failures of the page, and the models were taught the rest of it.

| | cases | wireVSS 5.0.177 | wireVSS 6.0.178 | toolVSS 5.0.177 | toolVSS 6.0.178 |
| --- | ---: | ---: | ---: | ---: | ---: |
| ordinary requests: whole drawings right | 1,049 | 69.9 | 72.8 | 57.5 | 67.1 |
| a node that should stay is gone | 1,049 | 0.5 | 0.5 | 0.5 | 0.6 |
| changes to a drawing right | 300 | 93.0 | 94.3 | 88.0 | 93.3 |
| rare operations: right | 325 | 68.9 | 77.5 | 54.8 | 79.4 |
| ends of arrows not said by name | 272 | 62.9 | 68.4 | 52.2 | 61.8 |
| no tool can serve it: said so, drawing untouched | 40 | 45.0 | 85.0 | 60.0 | 77.5 |
| negations exact | 89 | 74.2 | 83.1 | 67.4 | 76.4 |
| a node that was to be left alone is changed | 89 | 5.6 | 2.2 | 14.6 | 9.0 |
| questions of fact: right | 202 | 88.6 | 91.1 | 89.6 | 91.6 |
| messages of round 17 kept out: right | 457 | 56.5 | 63.9 | 49.0 | 60.6 |
| written messages kept out of the fits: right | 1,918 | 86.3 | 89.7 | 82.2 | 86.5 |

In headless Chromium on the staged files the ten replay stories reach 155 nodes and 162 arrows with wireVSS, 156 and 168 with toolVSS, a profile in all ten, no node lost and no page error. On one processor core, without the syntax, a message takes toolVSS less than half the time of wireVSS.

**No sealed table of the review stands behind this release.** That session was not open in the night; the owner agreed to the publication on 26 December, 23:34, to try both models by hand.

**Known and not repaired.** "Add two nodes and connect them" connects the whole drawing, not only the two. With a question of the interview open, a sentence of a story is sometimes taken as the answer and not drawn. A message with four arrows or more is seldom drawn whole. toolLLM is still being fitted and is not in this build.

**Correction to the notes below.** Until 26 December, 21:30, the rows "a node destroyed there" counted a node that was asked for and never drawn as a destroyed one, so those figures are too high.

## 5.0.177, 26 December, 15:27

A newly fitted model, archive `e891027d37dd`, with what it is shown changed (execution version 19), and the same 74 tools for every model of the page (wireVM-webmeet `a8e33f6`).

- **Questions of fact are looked up.** "What do you know about Rome?" was answered "Hmm, okay." The rows that teach the lookup had been left out of the fits; they are back.
- **The external model works again.** On 4.1.176 its chat failed at every message. It has the tools of the local models now, and its instructions describe them. It was tried with a local stand-in for the provider, not with a real one.
- **toolVSS is fitted on the data of today**, on the same rows as wireVSS. The comparison no longer sets a model of 22 December against one of 26 December.
- **"Not enough nodes"** says what is missing: the drawing has fewer than two nodes.

Measured outside the page, against 4.1.176, in percent. The first rows are development material, read many times. The messages of round 17 were written from the failures of the page, and the model was taught the rest of that round, so that row shows that the round was learned and does not compare the two on equal terms.

| | cases | 4.1.176 | 5.0.177 | toolVSS in 5.0.177 |
| --- | ---: | ---: | ---: | ---: |
| ordinary requests: whole drawings right | 1,049 | 69 | 70 | 57 |
| a node that should stay is gone | 1,049 | 0.7 | 0.5 | 0.5 |
| rare operations: right | 325 | 72 | 69 | 55 |
| no tool can serve it: said so, drawing untouched | 40 | 55 | 45 | 60 |
| questions of fact: right | 202 | 50 | 88 | 90 |
| written messages kept out of the fit: right | 1,918 | 86 | 86 | |
| a node destroyed there, or asked for and not drawn (counted together until 26 December, 21:30) | 1,918 | 0.9 | 1.1 | |
| messages of round 17 kept out: right | 457 | 44 | 56 | 49 |

The review of 14:40 played both archives on sets that no developer reads. Better: lists 41 of 60 exact, for 37; nodes gone that had to stay 5, for 7; an excluded node changed 3 times, for 6. **Worse:** several requests in one message 30 of 72 exact, for 36; changes nobody asked for 28 in 204 steps, for 19; remarks that ask for nothing and change the drawing 5 of 108, for 0, and 25 of 48 on a set of remarks beside requests, for 21. [The table](https://github.com/ml-circuits-research/wireVM-webmeet/blob/8c30b10/review.md).

In headless Chromium on the staged files: the ten replay stories reach 153 nodes and 158 arrows with a profile in 8 of 10; conversations over all the operations, questions, Auto-draw off, dragging by touch and mouse, Settings and the comparison work without a page error.

**Known and not repaired in this build.** On an empty drawing "How many nodes are there?" draws a node "many nodes". "Just Paper Drawers. Take Canvas Rolls away." deletes Paper Drawers. A remark about a node may change it. A message with four arrows or more is seldom drawn whole.

## 4.1.176, 26 December, 11:40

A newly fitted model, archive `79d008e7f030`, what it is shown unchanged, and repaired tools (wireVM-webmeet `9594750`).

- **A request in a long story was taken for an answer about the visitor.** After a few messages "Arrange everything as a sunflower." was answered "I noted that for your profile." The scores that the profile tool adds on its own were shown to the model from the next message on, and no fit had seen them. They stay in the profile and are not shown to it. The fault was in 4.0.175 and earlier builds too.
- **"Delete all the lines." deleted the nodes.** The lookup read "delete all" and not the phrase. The page asked before it did so.
- **"All … except X", with another change for X.** X was changed with the others. On the hidden set of the review 46 of 50 such changes are made as asked, for 38.
- **"Colour Kiln red and everything else blue."** did nothing where Kiln was red already; "everything else" and "all the others" are now what is left.
- **Several arrows in one message.** A second arrow told by the same words, an arrow told by its ends, by a sign or before its verb is found.
- **Settings and "Compare models" are new.** Settings opens with the controls and explains every model, its parts and its size below them. The comparison sends one request to every model ticked. toolVSS there is the model of 22 December: it has seen none of the data written since.

Measured outside the page, against 4.0.175, in percent. The first four rows are development material, read many times; the kept-out messages were written by the writers of the training data and are easier than real use.

| | cases | 4.0.175 | 4.1.176 |
| --- | ---: | ---: | ---: |
| ordinary requests: whole drawings right | 1,049 | 69 | 69 |
| a node that should stay is gone | 1,049 | 0.8 | 0.7 |
| rare operations: right | 325 | 70 | 72 |
| a node destroyed there, or asked for and not drawn (counted together until 26 December, 21:30) | 325 | 4 | 3 |
| no tool can serve it: said so, drawing untouched | 40 | 48 | 55 |
| written messages kept out of the fit: right | 1,918 | 85 | 86 |
| a node destroyed there, or asked for and not drawn (counted together until 26 December, 21:30) | 1,918 | 1.5 | 0.9 |

The review of 10:10 played the archive on five sets that no developer reads, 587 messages, with the tools of 09:53. Better: changes to a drawing 167 of 204 steps, for 164, with 19 changes nobody asked for, for 27. Worse: 7 nodes gone that had to stay, for 5; asked deletions done 44 of 58, for 47; two renames nobody asked for. [The table](https://github.com/ml-circuits-research/wireVM-webmeet/blob/081e4b9/review.md). Over all sets together a node is missing in 43 of 3,879 messages, for 55.

In headless Chromium on the staged files: the ten replay stories reach 153 nodes and 154 arrows with a profile in 9 of 10, nothing deleted, and all 110 messages give the calls measured outside the page; conversations over all the operations, questions, "all nodes except", dragging by touch and mouse, Settings and the comparison work without a page error. The external models were tried with a local stand-in for the provider, not with a real one.

**Known and not repaired in this build.** "Just Paper Drawers. Take Canvas Rolls away." deletes Paper Drawers. "Rotate Kiln by 30 degrees." adds a node "Rotate Kiln". "Chain Harbour, Mill and Archive." may delete the nodes. "Connect Harbour to all the others." draws only some of the arrows. A message with four arrows or more is seldom drawn whole.

## 4.0.175, 26 December, 06:56

A newly fitted model, archive `d9aa192020ea`, and a major version: what the policy is shown has changed (versions 16 to 18 of execution).

- **Operations that the training data had never held.** "Undo.", "Redo.", "Clear the board.", "Reverse the arrow.", "Copy Kiln.", "Swap Kiln and Glaze.", groups and "What can you do?" stood in no written conversation, though the policy had the tools. 5,672 conversations were written for them. Of 325 such messages 227 are carried out as asked, for 15 before.
- **A node told by a description.** "Make the last two teal.", "Colour the others gold.", "Delete the green one.", "The one after Alder should be a circle.": the policy does not see the drawing and had been taught to guess such a node. It now hands the description to the lookup, which resolves it on the board. 16,864 conversations were built again. Of 739 messages that name no node 649 are carried out as asked, for 477 before.
- **The words the policy knows.** Its list dated from 23 December and lacked "undo", "redo", "reverse" and "clear": "Undo." and "Redo." reached it as the same input. The list is now made again at every fit. Inside a name the reading decides: there the policy sees the words of the tools and no other.
- **Requests that no tool can serve.** "Rotate Kiln by 30 degrees.", "Print it on paper.": of 40 such requests 19 are answered with a refusal and leave the drawing alone, for none before. The others may still be taken for something else.
- **The drawing is cleared only where the message asks for it.** The rule accepted "off" and "over", which also stand in requests to remove one node.
- **The reader is faster and divides lines.** 16,553 readings are the same byte for byte; "Kiln -> Glaze" above "Glaze -> Oven" no longer makes a node "Glaze Glaze".
- **"The other one" in the second half of a message.** "Colour Audit pink, and the other one teal." runs in two parts, and the first wiped out what the conversation had mentioned before. The parts of a message now keep it. A lookup that finds nothing also reads the phrase to its end: "make the all nodes like a database".
- Small repairs: "Make nodes Alder, Birch, Cedar and Damson." no longer names a node "nodes Alder"; "Make Office wider." works without a number; "Undo." with nothing to undo says so; a refusal is said once.

Measured on the loader path, against 3.0.174, in percent. The first four rows are development material, read many times. The kept-out messages were written by the writers of the training data and are easier than real use.

| | cases | 3.0.174 | 4.0.175 |
| --- | ---: | ---: | ---: |
| ordinary requests: steps done | ~4,600 | 80 | 84 |
| steps ignored, steps done wrong | | 9, 11 | 7, 9 |
| whole drawings right | 1,049 | 62 | 69 |
| a node that should stay is gone | 1,049 | 1.4 | 0.8 |
| operations missing until now: right | 325 | 5 | 70 |
| a node destroyed there, or asked for and not drawn (counted together until 26 December, 21:30) | 325 | 12 | 4 |
| no tool can serve it: said so, drawing untouched | 40 | 0 | 48 |
| written messages kept out of the fit: right | 1,918 | 68 | 85 |
| a node destroyed there, or asked for and not drawn (counted together until 26 December, 21:30) | 1,918 | 2.7 | 1.5 |

The review of 06:55 played both archives on five sets that no developer reads: every line is equal or better than 3.0.174. Nodes that had to stay and are gone: 5, for 14. Deletions exact in 56 cases of 72, for 45; negations 52 of 72, for 48; layouts 32 of 56, for 21; lists 36 of 60, for 26, with 3 arrows nobody asked for 29; arrows removed on request 9 of 10, for 2. Single changes to a drawing stand where they were: 164 steps of 204, for 161. [The table](https://github.com/ml-circuits-research/wireVM-webmeet/blob/bf39e63/review.md).

In headless Chromium on the staged files: the ten replay stories reach 143 nodes and 147 arrows with a profile in 9 of 10, nothing deleted, the longest reply 1.2 s; three conversations over all the operations, questions, "all nodes except" and dragging by touch and mouse work without a page error.

**Known and not repaired in this build.** A message with four arrows or more is seldom drawn whole. A request to write words on an arrow that stands may delete the arrow or turn it round, in about one of six; the page asks before a deletion. "The same again for X" is not understood. With auto-draw off and an empty board, "Arrange everything as a ring." adds a node "Arrange everything". The rule that completes a name replaces a name the policy chose rightly in 7 of 2,043 cases ("Point Quarry at Orchard" makes "Quarry at Orchard") and repairs it in 12. A name that the reader divides ("paint shed", with "paint" read as a verb) is lost or cut.

## 3.0.174, 25 December, 15:30

A newly fitted model, archive `998e4f0d616f`, and a major version: the policy is shown the words of the box Auto-draw and may take a row of nodes as the target of one edit (versions 12 and 13 of execution), and a question about the drawing is answered in sentences (version 14).

- **One edit for all the nodes.** "Make all nodes blue." changed five or six nodes at most; a lookup of all of a kind now gives a row and one call changes them all: "I made all 10 nodes blue.". Six plain requests on a drawing of 10 nodes: every node changed in 6 of 6, for 0 of 6. The loop over the row is the virtual machine's; the drawing tool edits one node.
- **A shape said in the plural.** "Turn all the nodes into circles." was never taught: the builder of training rows dropped it and the tool knew the singular only. Nodes given the shape in six such requests: 25 of 30, for 15.
- **Questions about the drawing get an answer in sentences.** "What is Glaze connected to?" answers "“Glaze” is a medium, grey rounded box. It points to “Shipping”. “Kiln” points to it."; "What is on the drawing?" reads the drawing out, where the build before answered that it could not find “the drawing”. Of 24 questions of our own wording, 20 are answered by a look at the drawing and one changes it ("Is the whole thing in a ring?" arranges a ring).
- **More training data, and two faults of the data repaired.** The batch grew from 6,250 to 11,741 written requests and conversations in a day, all by Opus 5.5. A message that only carries over the request before it ("Mentor as well.") was taught as a deletion, because of such messages only the deletions passed the builder; a deletion is now taught only where the message says it. A file of deletions said softly made a fit delete a node of a replay story at a told sentence and is left out of the fit.
- **Two rules of the drawing tool are gone** that refused nothing on any measured set with this model: the deletion after a layout and "a question changes nothing".

Measured on the loader path, development material, against the archive of 2.2.173 with the tools of its day: whole drawings 649 of 1,049 for 621; edits of a drawing 272 of 300 for 267; wordings that no fit saw, of 3,000 in the fit's own test, 1,840 for 1,623; a node that should stay and is gone, 15 cases of 1,049 for 12; negations exact 48 of 89 for 43, with the excluded change made in 12 for 7. In headless Chromium on the staged files: the ten replay stories reach 137 nodes and 139 arrows with nothing deleted, renamed or cleared, one message of 110 refused with an internal line, a profile score in 4 stories of 10; "Make all nodes blue." changes all ten; nothing is drawn from talk with the box unticked in 100 of 104 messages; a node is dragged by touch; no page error.

**Known and not repaired in this build.** The profile fills in fewer replay stories than before where no question of the interview is open (4 of 10 for 9): the newest told data has no profile labels. "Turn auto-draw off." switches the box on a fresh drawing and is not understood after some earlier messages, as in 2.2.173. "Now Depot as well." still deletes the node in 1 of 10 such wordings. A layout asked with "Arrange every node into a square." sets a shape. The hidden sets of the review were not run on this archive before it went out.

## 2.2.173, 25 December, 10:40

The same archive as 2.2.172, `90f479d1dfe1`, with four repairs of the tools.

- **The interview no longer stops a story.** With a question of the interview open, 9 of the 110 messages of the replay stories asked to close a question that an earlier message had closed. The refusal ended that part of the message: its sentences were not drawn, and the visitor read "Could not profile close (1). Question already closed or not yet asked". The call now adds nothing and is no failure. Loader path, question open at the start: 129 nodes and 124 arrows for 120 and 112, no message refused for 3, no reply with such a line for 7.
- **A node that a told sentence only mentions is not deleted by it.** "I called the number on the tag. Mr Bryce answered the phone." deleted the node Tag and its two arrows in a fit of this morning. "Kiln goes.", "Out with Kiln." and "Sorry, I meant Kiln." delete as before.
- **The name of the box Auto-draw is no node.** "Untick auto-draw.", "Auto draw: off" and "I want auto-draw off." made a node named after the box; the reply now says how to switch it. "Turn auto-draw off." and most other wordings with a verb switch the box as before.
- "Missing argument for question" no longer reaches a reply beside parts of a message that did something.

Checked: the loader-path measures of the archive keep their numbers, with one node fewer lost (12 for 13 of 1,049). In headless Chromium on the staged files: the ten replay stories reach 129 nodes and 123 arrows with a profile score in 9 stories of 10, nothing refused, deleted or renamed; nothing drawn from talk with the box unticked; parts shown one by one; no page error.

A fit that shows the policy the words of the box (version 12 of execution) was made and measured this morning and is not in this build: it switches the box in 17 to 18 of 24 wordings for 11 and loses about as much elsewhere.

## 2.2.172, 25 December, 09:12

The same fitted model once more, as the archive `90f479d1dfe1`: the tensors of `ee5c6c1137fe` byte for byte with the number of version 11 of execution.

- **The reply to an edit is a sentence** (owner: "node gather dust." reads badly): "I added “Billing”.", "I drew an arrow from “Billing” to “Dina”.", "I made “Mila” gold.", "I arranged the drawing as a ring.", "I drew Dina —lit→ Lamp and Dina —lit on→ Pier.". The sentence is read from the drawing before and after the edit. The policy is shown the result of its own call, so a few calls move with the wording: of about 1,700 development messages 48 have other calls; whole drawings 887 for 885 of 1,349, a node that should stay gone 13 for 13, the stories, the appended and the negated measures equal.
- **Each part of a message is shown when it is ready**: its reply where the whole reply will stand, its drawing on the board, while the later parts are worked on (owner: six sentences took 28 seconds on a phone and nothing was seen before the end). The session still adopts the whole message once, at the end; a part that waits for consent is not drawn early.
- **A name that the message does not give is refused.** In stories of several sentences that end with one person acting on another the model renamed the second after the first: "… Leo hugged Biscuit." renamed Biscuit to Leo, in 2 of 4 such messages. The rename tool refuses a name that another node carries and a name that is the subject of a clause acting on the node: "That tells what “Leo” did to “Biscuit”, so I renamed nothing."

Checked: the 117,070 taught rows replay through the rename rules with none refused. In headless Chromium on the staged files: the ten replay stories reach 129 nodes and 123 arrows with a profile score in 9 stories of 10, no message refused, no rename, deletion or clearing; nothing drawn from talk with the box unticked; a message of six sentences shows one, two and three finished parts with 5, 9 and 13 elements on the board before its reply; a finger drag; no page error.

**Not in this build:** the box said by its name and a layout figure taken for a node shape need a newly fitted model; "all nodes" changes five or six nodes at most.

## 2.2.171, 25 December, 08:40

The same fitted model as 2.2.170, `ee5c6c1137fe`, with the tools and the page of the morning: repairs of what the owner, the review of 03:45 and probes of the morning found on 2.2.170.

- **All of a kind keeps its description.** "Remove every red node." deleted the first four nodes of a drawing, three of them grey: the lookup of all of a kind gave every node. It gives the nodes that the description fits, and nothing where nothing fits.
- **A question changes nothing.** "Is every node a rectangle?" set a shape on every node (review of 03:45: two hidden questions ended in runs of changes). A message that is nothing but a question about how things are is answered and the drawing stays. An arrow is still drawn for "where is A => B?", and a message that goes on to say what to do is done: read from 103 taught rows that the first form of the rule refused.
- **All of a kind is deleted only where the message says so**, in a word of removing (review of 03:45: nine nodes deleted in two hidden turns that asked for a layout and a question).
- **Auto-draw off holds for every tool** (owner: with the box unticked the page still drew from talk). The box stopped the story tool only; a statement such as "Orders go to Shipping." was drawn by the node and arrow tools, in 10 of 20 plain statements. With the box off these tools add something only where the message asks for it: an order, a question put to the one who draws, a clause of the speaker about a thing of the drawing, or a typed arrow. Now 0 of 20, and the clear requests draw as before. The reply says so once: "Auto-draw is off, so I drew nothing from that. Ask for it, “add a node …”, or switch Auto-draw on."
- **The time of a reply stands under the reply**, and a counter runs there while the page works (owner: beside the name of the model it read as the time of the question, and nothing moved).
- **Faster on long messages** (owner: 28 seconds for six sentences on an Android phone). Every step of the policy walked its part of the message from the start: 1,432 positions for that message. The policy now keeps what it computed for the earlier steps. On the working machine the network takes 0.44 s for 1.09 s on that message, and the staged page answers it in 0.85 s for 1.3 s. Every call and reply of the stories, the six sets, the appended and the negated measures, about 1,700 messages, is the same with the cache as without. Reading the syntax, 0.5 s of it, is unchanged.

Checked: the 117,070 taught rows replay through the changed tools with none refused; the loader-path measures of 2.2.170 keep every call and drawing. In headless Chromium on the staged files: the ten replay stories reach 129 nodes and 122 arrows with a profile score in 9 stories of 10, no message refused, no rename, deletion or clearing; with the box unticked, of the 104 story messages only the order "Turn Biscuit into a diamond." draws; the owner's message draws nothing with the box unticked; the counter and the time under the reply; a finger drag; no page error.

**Not in this build:** the box said by its name (6 of 12 wordings; 4 draw a node named after the box) and a layout figure taken for a node shape need a newly fitted model; "all nodes" changes five or six nodes at most; a reply to an edit is the name of a call and not a sentence ("node Shipping.").

## 2.2.170, 25 December, 02:00

A newly fitted model, `ee5c6c1137fe`, version 10 of execution, with the tools of the night.

- **The profile is filled again, and a story is still drawn** (owner, 24 December, 20:40: the profile was not filled). A sentence in which the teller speaks of himself is drawn and scored in the same message; with a question of the interview open it also closes it and asks the next, one question a message. In the ten replay stories on the staged page: 129 nodes and 122 arrows for 127 and 118, a profile score in 9 stories of 10 (76 scores) for none, no message refused for 2, no rename, deletion or clearing.
  Two fits before this one read well on every development set and failed on the page: one filled the profile and stopped drawing the story, the other drew 44 nodes for 127. The cause was the same. Every training row started from an empty interview or from one fresh question, and on the page the interview goes on from message to message. A row now starts from the interview that the earlier messages of its conversation left. The replay stories are run on the loader path before any other measure of a fit (`stories.mjs` of wireVM-webmeet).
- **The replies of acknowledgement vary** (owner, 23:05: "I see" at every reply). Instead of four wordings in turn: 182 plain wordings, 40 that leave room to go on, and the visitor's own statement said back in the second person with a word before or after it: "Ah okay, you need a coffee first.", "Your sister Hana doesn't like the bees, yes." None comes twice in a conversation before all have come. Written by Opus 5.5, 119 of 420 lines taken out by hand; the model was fitted with them.
- **Deletions nobody asked for** (review of 25 December, 00:30: a layout of two or three named nodes was done in none of eight hidden messages and deleted nodes in two). A node that a message looked up to arrange is not deleted by it; beside a layout, a node that the message does not look up, name or point back at is not deleted; a part of the drawing arranged onto other nodes moves to the nearest free place instead of being refused.
- **Smaller things**: a shape that would stand on its neighbour lays the drawing out again ("Turn Old Pell into a star." was refused); a drag writes first the move that keeps the node clear of the others, and a drag onto another node is answered with the reason, "Crating and Kiln would overlap."; an arrow sign between two names is an arrow: 110 earlier training rows that taught it as a rename are left out (owner, 25 December: resolve contradictions by logic).

Development sets, 2.1.169 → 2.2.170, loader path: scores 86 · 68 · 55 · 52 · 51 · 83 → 86 · 71 · 55 · 51 · 50 · 81; whole drawings 884 → 885 of 1,349; a node that should stay gone or renamed 13 → 13 of 1,049; sketches 44 → 48 of 80, unasked ones 9 → 8; Knowledge single 215 of 215 both; **Knowledge mixed with personal facts 79 → 124 of 124**; transfer 120 → 123 of 144. The six earlier decomposition sets lose one to three cases of 100 each, and their messages with an unasked change go from 129 to 141 of 600. Negations on 89 development conversations: exact 44 → 43, the excluded change made 8 → 7.

In headless Chromium on the staged files, at 390 and 900 pixels: the replay stories as above; the Profile tab shows 8 of 54 dimensions after a story of six messages; the Auto-draw box; a finger drag; a ring and a tree fill the board of a phone; no page error.

**Not in this build:**
- "All nodes except X" in unusual words (exact in none of 12 development conversations; the tool protects the excepted node), and the Auto-draw box said by its name (9 of 18).
- A sentence said back keeps a capital on its first noun ("So, Arrows go from …"), because a name cannot be told from a noun there.
- A group said by a property ("the rest", "odd nodes"); personal facts outside mixed Knowledge.
- The examples named "Next:" need the drawing of the example before them.

## 2.1.169, 23:50

The same fitted model as 2.1.168, with the tools and the page of the evening. The archive is `0f33617af388`: the archive of 2.1.168 given the number of version 9 of execution, byte for byte.

- **Negations** (review of 21:08: the change a message rules out was made in 15 of 72 hidden messages). A node that the message puts under a negation, an exception, "instead of" or "leave" is not given to a call that changes or deletes it, and the reply says why: "The message says not to do that to “Parser”, so I left it as it is." It is read from the syntax of the message; the lists hold words of grammar only. "All nodes" in a lookup gives every node less the ones the message leaves out. None of about 26,000 sampled training rows is refused by the rule.
- **Layouts** (owner, 20:40: the nodes crowd the middle; lines should run over each other as little as possible). Version 9 of execution: a layout of the whole drawing chooses which node stands where, so that arrows cross each other and run over other nodes as little as possible; a tree orders every row by the row above. A drawing without arrows keeps its order. The model is shown no place of a node, so nothing was fitted for it.
- **The board on a phone**: the frame is fitted on what is drawn (the generated picture kept an empty border and the board kept the frame of an earlier drawing), the board has 48% of the height for 38%, and its buttons stand in one row. A ring of eight nodes fills the board; before, the drawing had a strip of 130 pixels.
- **One question of the interview a message**, said at the end of the reply.

Development sets with this archive and these tools: 884 whole drawings of 1,349 (883 with the tools of 21:31); a node that should stay gone or renamed in 13 cases of 1,049; sketches 44 of 80, switches 6 of 9, connections of everything 12 of 20, as before. On 89 development conversations with a negation (`cases/context/negation8`, written apart from the training files): the drawing is exact in 44 and the excluded change is made in 8; with the first form of the rule it was made in 11.

In headless Chromium on the staged files: the ten replay stories run through 110 messages to 10 to 17 nodes and 8 to 16 arrows each, 2 messages refused (a star that would overlap its neighbour), none with a rename, a deletion or a clearing; the Auto-draw box works at 390 pixels; a finger drags a node at 390 and at 900 pixels; four layouts fill the board at 390 pixels; no page error.

**Not in this build:**
- **The profile is still not filled.** A model fitted at 23:00 on rows that start with a question of the interview open fills it again (423 profile calls in the 110 messages of the replay stories) but then stops drawing the story: 2 to 9 nodes a story for 10 to 17. It is not published. The next fit teaches a told sentence to be drawn and scored in the same message.
- The Auto-draw box said by its name is understood in half of the wordings; "all nodes except X" in unusual words; a group said by a property.
- The replies of acknowledgement repeat, four wordings in turn (owner, 23:05).
- A node dragged onto another is refused with "The prediction did not match the requested board action"; the two moves of a drag are checked one by one, so a free place behind another node can be refused.

## 2.1.168, 21:31

What the owner found on 2.0.167 on his phone, between 20:40 and 21:20, and what this build does about it.

- **The switch was a button with an icon, sent to the model as a sentence, and it could fail** ("The prediction did not match the requested board action"). It is a box named Auto-draw that sets the conversation directly: unticked, nothing is drawn from what is told and clear drawing requests are still drawn. In words it is still the model that switches it. The first sketch of a conversation says how to switch it off.
- **The button that connected all the nodes is gone.** The request stays, in words.
- **An example of the profile answered "No valid syntax reading".** One of its sentences has three verbs under one subject, which the reader rejects; it is told in three sentences. One of the eight examples added at 20:08 showed a refusal after the model repeated a call and is replaced; one is removed.
- **The time of a reply** stands beside each reply, in seconds; the status line showed the time of the last reply in milliseconds.
- **What the visitor reads after a refusal**: a call that the model repeats after its refusal is not reported twice, and a refusal in the tool's own words stands without the name of the call.
- **A new archive**, `21dbbe3e1694`: 2.0.167 with two more passes and 212 conversations for what it failed on. The connection of everything in words no fit saw: 12 of 20 for 2. Two arrows with one verb carry the same label.

Development sets, 2.0.167 → 2.1.168: scores 84 · 68 · 51 · 50 · 51 · 84 → 86 · 68 · 55 · 52 · 51 · 83; whole drawings 880 → 883 of 1,349; a node that should stay gone or renamed in 14 → 13 cases of 1,049 (8 for 1.2.165); Knowledge single 215 of 215 both; Knowledge mixed with personal facts 55 → 79 of 124; transfer 117 → 120 of 144. The appended tools on the 53 conversations no fit saw: sketches 48 → 44 of 80, switches 6 of 9 both, connections 2 → 12 of 20.

In headless Chromium on the staged files: the box switches the drawing off and on at 390 and 1,100 pixels of width; the time stands on each reply; the ten replay stories run through 110 messages, 3 with a refusal, none with a rename, a deletion or a clearing; no page error.

**Not repaired in this build, and the work of the night:**
- **The profile is not filled.** A story is sketched and the interview is never started: no profile call in the 110 messages of the replay stories, against 39 on the build of 12:34 and 220 on the page of 23 December. With a question of the interview open, a drawing request gets profile calls (review of 21:08).
- **The switch said with the word of the box**: "Turn auto-draw off." draws nodes. Only the taught wordings switch it ("Stop drawing what I say.", "Switch off the automatic drawing.").
- **Negations** (review of 21:08, 72 hidden messages): the drawing is exact in 27 and the excluded thing is done in 15; "all nodes except X" works in none.
- "make 5 nodes" with a question open; a typing slip in the word for nodes; a group said by a property ("odd nodes", "the rest").
- Layouts crowd the nodes in the middle and let arrows cross.

## 2.0.167, 20:08

The owner asked on 24 December that nodes be connected automatically with automatic labels (15:00), that the page draw what a story tells, with relations and a fitting layout (18:10), and that this be switched on and off by a button and by words (18:20).

- **Three tools more in the menu of the model**, 75 operations for 72, appended so that no operation it knew is renumbered: `links` connects all the nodes by the arrows their layout suggests and labels them E1, E2 and so on; `sketch` draws what a message tells about a subject, the subject and the things it acts on as nodes and each verb as a labelled arrow; `discussion` switches that drawing off and on. The model selects the tool and, for a sketch, the subject; the tool reads the clauses. The model does not see the switch: switched off, a sketch answers that it heard and draws nothing.
- **A new archive**, `03e132bccc4e`: the archive of 1.2.165 with three more passes on the earlier rows and on the batch rebuilt for version 8 of execution, with 380 new conversations written by Opus 5.5 and 127 earlier story sentences taught as sketches.
- **The page**: a button that connects all the nodes, a switch for drawing what is told, both sent through the model as a sentence like every gesture; ten new stories in Replay tests, told in plain sentences that draw themselves; eight new examples; a number of nodes may be said as a word.

Development sets, 1.2.165 → 2.0.167, loader path: scores 83 · 69 · 55 · 58 · 49 · 82 → 84 · 68 · 51 · 50 · 51 · 84; whole drawings 873 → 880 of 1,349; **a node that should stay is gone or renamed in 14 cases of 1,049 against 8** (13 for 1.1.164); Knowledge single questions 215 of 215 both; Knowledge mixed with personal facts 55 of 124 both; the earlier transfer suite 119 → 117 of 144.

The new tools by steps, on 53 conversations no fit saw (`cases/context/appended8`, 121 messages, development): 48 of 80 declared sketches done and 32 ignored; 6 of 9 switches; **2 of 20 connections of everything**, 18 ignored; 7 sketches nobody declared; the 7 messages that ask for nothing leave the drawing as it was; no node gone. In plain wordings the connection works ("Connect them all.", "Link them up.", the button of the page).

In headless Chromium on the staged files: the connect button draws six labelled arrows on a ring of six; three story messages draw 8 nodes and 8 labelled arrows; the switch button and "Draw what I say." switch the drawing off and on; the ids, a finger drag and 9 of 9 sampled layout buttons work as before; the ten new replay stories, 110 messages, end with 10 to 17 nodes and 8 to 14 arrows, 4 messages with a refusal, none with a rename, a deletion or a clearing; no page error. The independent review has measured none of the archives since 12:34.

Still wrong: a connection asked in unusual words or in one sentence with a number and a shape ("ten nodes shaped like a funnel, all wired together"); a story sentence beside a drawing order in one message is often left undrawn; "Give me nine nodes." is answered with a count; two arrows with the same verb from one subject are labelled "gave" and "gave 2"; a time said without a preposition becomes a node ("every morning"); one replay story had to be reworded because the model renamed a node nobody named ("Max hid the queen in his pocket").

## 1.2.166, 18:02, page only

- The four small buttons of the board, ids, Blank, Undo and Redo, carry an icon in place of a word; the word is the title and the label read aloud.
- The header of the chat shows the version; it still showed the name of the training batch.

## 1.2.165, 17:52

- **A new archive**, `c0e85a2a8d3d`: 1.1.164 with two more passes on every earlier row and on new rows: short remarks after an edit that must change nothing ("Mentor as well.", "ditto Records"), "go", "out" and "off" in sentences that delete nothing, and the removal of an arrow named by its two ends.
- **Fewer unasked deletions.** A node that should stay is deleted or renamed in 8 development cases of 1,049, against 13 for 1.1.164 and 11 for 1.0.162.
- **An arrow can be removed**: "Remove the arrow from Kiln to Crating", "Delete a5".
- **The drawing is cleared only on request.** The tool that clears everything refuses unless the message has a word of clearing. The independent review saw three hidden requests end in a clearing with the archive of 12:34.
- **The Layout menu lists all 32 layouts**, each with its icon; 32 of 32 buttons work in headless Chromium.
- **New examples.** The 72 drawing examples, whole diagrams in one long message that this archive completes in no case, are replaced by 24 short ones that it does.

Development sets, 1.1.164 → 1.2.165, both with the tools of this build: scores 84 · 69 · 53 · 51 · 52 · 82 → 83 · 69 · 55 · 58 · 49 · 82; whole drawings 883 → 873 of 1,349; Knowledge single questions 215 of 215 both; Knowledge mixed with personal facts 55 of 124 both; the earlier transfer suite 115 → 119 of 144. Through the files of the build: the same drawing as the loader path in all 421 cases of two sets, 265 of 300 changes exact. The independent review has not measured this archive.

Still wrong: "Run the flow from left to right"; "Label a4 as hot" (the label by the arrow's id; by its ends it works); a label said freely; personal facts; the ten replay stories, which are still the old ones.

## 1.1.164, 16:28

- **A new wireVSS archive**, `2682b616a864`: the archive of 12:34 with three more passes on every earlier row and on new rows for layouts, moves, labels on arrows, series of nodes, stories and the sentences the page itself writes for a gesture. One file of the morning, `conv-n` (a node sent away without a verb of removal), is left out: two fits with it deleted a node unasked in 18 and 21 cases of 1,049, this one in 13, the archive of 12:34 in 11.
- **Layouts in the visitor's words.** "layout tree", "arrange everything as a heart", "put them in a spiral". The layout tool looks the word up in its book; the editor places 32 layouts, 25 of them figures (triangle, diamond, hexagon, heart, arc, wave, spiral, zigzag, stairs, pyramid, fan, sunflower and others) for any number of nodes. The layout buttons of the board work: 7 of 7 in headless Chromium, none before.
- **Series and numbers of nodes.** "Add nodes A1 to A5" makes the series; "Create 10 nodes" makes L1 to L10, numbered on from the drawing.
- **Short ids.** Every node and arrow shows an id, small and grey, such as n3 or a5; "make n3 red", "label a5 as hot" and "connect n3 to n1" use them. A button of the board hides them; the properties panel, the list of elements and the legend show them.
- **Dragging.** A finger drags a node on every width of screen (the page allowed it only below 760 pixels), and the policy now executes the sentence the page writes for a drag.
- **A label on an arrow**: "Label the arrow from Kiln to Crating as hot". The lookup finds an arrow by its two ends.

Development sets, loader path, the archive of 12:34 → this one, both with the tools of this build: scores 84 · 67 · 53 · 55 · 52 · 81 → 84 · 69 · 53 · 51 · 52 · 82; whole drawings 878 → 883 of 1,349; Knowledge single questions 215 → 215 of 215; Knowledge mixed with personal facts 76 → 55 of 124; the earlier transfer suite 122 → 115 of 144. Through the files of this build: the same drawing as the loader path in all 421 cases of two sets, 271 of 300 changes exact. The independent review has not measured this archive yet.

Still wrong: "Run the flow from left to right"; "Make me a pyramid of 10 nodes" in one sentence; a label said freely ("the link between A and B should say …") can take the wrong words; a short "Mentor as well." after an edit can end in a deletion, which the page asks about first; personal facts.

## 1.0.162 and 1.0.163, 12:34 and 13:56

Build `aded7f6abce5fe43` at 12:34 and, with corrected drawing tools, `b4e5df75fbcdba33` at 13:56. The owner asked for the first for his own manual testing.

## What changed

- **A new wireVSS archive**, `d6169b057d4f`: one policy for drawing, Knowledge, the profile interview and personal facts, fitted on 253,806 rows. It reads the syntax of the request; the words of a name reach it as placeholders, so a taught wording works with other names. A word outside a name that the policy has no learned vector for is one code.
- **Training data written from failures**: 600 conversations of batch `starts162` in sop-llm-dataset (`conv-k`, `conv-m`), written by Claude Opus 5.5 from a description of each kind of request the earlier fits failed on.
- **Filters in the drawing tools.** A deletion is refused, with the reason, where the request removes an arrow, uses a verb that removes a connection, or says that the node stays. A lookup hint that is a piece of a longer label of the drawing resolves to the node with that label. A rename is refused when no word of the new name is written as a name. None of them changes a taught row.
- **The reply names what was left.** A node that the message names in an order, a question or a note and that nothing acted on: "I did nothing for “Bakery”."
- **Profile, illustrative.** wireVSS scores the dimension of the question it asked. The profile tool then adds scores of its own: up to two dimensions that the words of the answer support, and up to two that go with the scored one over the fictional profiles of the training visitors. These are not the policy's scores and are not validated.

## Measured before the release

Development sets of `cases/context/starts162`, loader path. A step is a node, an arrow or an attribute a request asks for; the score is steps succeeded minus steps wrong, of 100, unasked changes counted as wrong.

| Set | previous page, repair112 | this release |
| --- | ---: | ---: |
| taught wordings, new names, 268 | 10 | 84 |
| new drawing requests, 200 | 19 | 67 |
| a node referred to without its name, 160 | 11 | 54 |
| two messages, the second points back, 160 | 30 | 55 |
| written requests no fit trains on, 261 | 4 | 52 |
| changes to a prepared drawing, 300 | 82 | 81 |
| whole drawings, of 1,349 | 436 | 878 |
| a node that should stay is deleted or renamed, of 1,049 cases | 42 | 11 |
| Knowledge, single questions, of 215 | 209 | 215 |
| Knowledge mixed with personal facts, of 124 turns | 108 | 76 |

Through the files of this release: the same drawing as the loader path in all 421 cases of two sets, and 270 of 300 changes exact. In [headless Chromium](browser.json) the site drew, answered two Knowledge questions, ran two interview answers that moved five profile dimensions each, and kept a fact about the visitor; no page error.

**The independent review** measured this archive on its hidden sets after the first build (wireVM-webmeet `review.md`, 13:41), steps succeeded · ignored · wrong and unasked changes, repair112 → this archive: changes to a prepared drawing 593 · 161 · 32, 61 → 617 · 142 · 27, 81; drawing from nothing 57 · 420 · 19, 39 → 325 · 160 · 11, 93; whole drawings 338 of 504 and 1 of 72 → 361 and 18; cases with a node deleted unasked 4 → 3 of 504, renamed unasked 13 → 13. On a frozen copy of the page: a first message that draws is exact in 21 of 28 against 17; a question of knowledge leads to a lookup in 7 of 12 against 8. The first build went out before this table, at the owner's request.

## Messages that ask for nothing, with steps to undo (27 December 2026, tools of 6.2.180)

The other sets begin with an empty history, where an unasked "undo" changes nothing and passes unseen. Here two nodes more were drawn and one of them taken back before the message: 202 questions of fact (`cases/context/knowledge163/heldout.jsonl`) and 80 remarks that name a node (`cases/context/starts162/remark-pairs.jsonl`, group `remark`). Made with `wireVM-webmeet/tools/simulation/starts162/history.mjs`; every row is in [history.jsonl](history.jsonl). toolLLM was not measured.

| Of 282 messages | wireVSS | textVSA | toolVSS |
| --- | ---: | ---: | ---: |
| the policy called undo or redo | 0 | 0 | 1 |
| the page asks before a deletion | 3 | 2 | 2 |
| the drawing changed and nobody was asked: after a question | 1 | 1 | 4 |
| the same, after a remark | 26 | 13 | 31 |
| of these, the drawing of before cannot be had back with one step | 0 | 0 | 0 |

The one undo is toolVSS on "how fast was the Concorde". One remark, the same for all three, is refused by the reader.

## Known failures

- **Personal facts about an animal.** "My nightingale lives in Rome." stores the verb as the city: the animal is a placeholder like a name. Facts about the visitor work.
- **Removing an arrow** is not a taught operation. The deletion of the node is refused and said; the policy may then draw the same arrow again.
- **Unasked additions** on wordings unlike the training text: of the steps the policy does, about 83 of 100 are right on four development sets.
- **Asked deletions** worded colloquially or without a verb of removal are often not done. The page asks before any deletion.
- "Do the same for X" is not learned: the policy sees no earlier message.

[Stage record with the pinned revisions and all file hashes](stage.json).
