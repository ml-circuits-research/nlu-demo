# `jsminibrain-dev`: Program Synthesis & Execution-Feedback Repair Development Set (`cases/jsminibrain-dev`)

30 December 2026 (`jsMiniBrain.md` Revision 4, §5 & §8). Held-out development benchmark for standalone **`jsMiniBrain`** synthesis and execution-feedback self-repair.

**Status: development set, failures are read. Never copy a case into a training batch; check overlaps with `wireVM-webmeet/tools/check-batch.py` before every fit.**

## Provenance & Sealed-Test Protection

- **Strictly from upstream `train` splits (pre-split before any compiler/augmentation work):**
  - `MBPP`: **74 assigned tasks** pre-split from official `MBPP train` (`IDs 601–974`, **CC BY 4.0**; `45` executable in `js-ir` + `29` explicitly tracked as `feature_not_implemented`). Official `MBPP test` (`IDs 11–510`) is 100% sealed and untouched.
  - `APPS`: **23 assigned tasks** pre-split from official `codeparrot/apps` `train.jsonl` introductory callable tasks (**MIT**; `23 / 23` executable in `js-ir`).
  - `MultiPL-E`: **0 rows** (strictly excluded from training, development, and `knowledgeBase`).
- **Inference boundary:** During free-run evaluation (`vsaLLM/eval/evaluate-jsminibrain.mjs`), the policy sees **only** `prompt` and `visibleExamples` (`<= 2` examples). `allTests`, `referenceSop`, `referenceCleanJs`, and `referenceRepairCalls` remain strictly outside inference and are scored offline via direct SOPLang `js-ir` wire execution (`preview.mjs`) cross-checked 3-way against clean human-readable exported JS and step-budgeted `__tick()` JS.

## Files (see `manifest.json`)

| File | Description | Rows |
| --- | --- | ---: |
| [`cases.jsonl`](cases.jsonl) | Cold-start synthesis tasks (`74` MBPP dev + `23` APPS intro dev = `97` assigned, `68` executable in `js-ir`). | 97 |
| [`repair-cases.jsonl`](repair-cases.jsonl) | Held-out single-mutation execution-feedback repair tasks seeded from broken `jsminibrain-dev` graphs. | 70 |
| [`sources.json`](sources.json) | Upstream provenance, licences, split boundaries, and sealed-test checks. | — |
| [`manifest.json`](manifest.json) | SHA-256 hashes and row counts verified by `wireVM-webmeet/tools/check-batch.py`. | — |
