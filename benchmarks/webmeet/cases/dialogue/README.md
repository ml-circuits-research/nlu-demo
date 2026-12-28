# dialogue: Dialogue Coherence Evaluation Set (Opus Review 18:46 Types A–G)

28 December 2026. Two checkable evaluation files built deterministically with strictly disjoint vocabularies/names/situations from `batches/smalltalk-coherence186/`:
- **`coherence.jsonl` (308 cases, byte-for-byte frozen v1)** — built by [`build-eval.mjs`](build-eval.mjs) (`seed=20261228`), **233** `entails=true` / **75** `entails=false`, **8** 4-wording consistency groups (32 cases).
- **`coherence-wide.jsonl` (600 cases, added v2)** — built by [`build-wide.mjs`](build-wide.mjs) (`seed=20261299`), fresh disjoint names/cities/jobs/hobbies/countries/animals/entities/properties across Types A–G.

**Status:** Development & coherence benchmark (NOT an independent reviewer set; never shown to writers).

## Scoring (`evaluate.mjs`)

```bash
node evaluate.mjs coherence.jsonl predictions.jsonl
node evaluate.mjs coherence-wide.jsonl predictions-wide.jsonl
```

Each prediction line is `{"id": "...", "reply": "...", "toolCalls": [...]}`:
- **3-way outcome:** `right` | `wrong` | `unanswered`. Stock courtesies, drawing offers, and echoed visitor messages count as `unanswered`. `"I don't know"` counts as `right` **only** where `expectUnknown === true`.
- Reports `entails=true` vs `entails=false`, **4-wording consistency groups** (all 4 right), Type A by `interveningTurns`, and Type D by `steps ∈ {1..5}`.

## Composition

| Type | `coherence.jsonl` (frozen) | `coherence-wide.jsonl` (new) | Total |
| --- | ---: | ---: | ---: |
| `A_visitor_memory` | 72 | 120 | 192 |
| `B_followon_register` | 44 | 90 | 134 |
| `C_unanswerable` | 32 | 60 | 92 |
| `D_deductive_chains` | 58 | 100 | 158 |
| `E_property_contrast` | 32 | 80 | 112 |
| `F_calc_time_compare` | 38 | 70 | 108 |
| `G_quantifier_contrast` | 32 | 80 | 112 |
| **Total** | **308** | **600** | **908** |
