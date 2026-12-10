# Shipped workbench on classical probes

## Encyclopedia release

Release `0f8def0` scored **77/3,610 (2.13%)** whole-answer exact match on the complete Natural Questions Open development split, up from 0/3,610 on the archive-only release. All 77 had a retrieved passage, reader proposal, literal span verification and matching visible citation. Of 516 eligible cited answers, 77 exactly matched a reference alias (14.92%). The published GPT-3 175B zero-shot reference is 14.6% on the paper's NQ test evaluation. Receipt precision and whole-dataset accuracy have different denominators.

2,565 questions invoked passage search. The final dispositions were 575 solved, 2,054 stopped by a tool, 874 unmatched, 87 requiring input, 13 invalid inputs and seven errors. A solved turn with an unrelated tool receives no exact-match credit. The verifier establishes source and offsets; topical or coincidental spans can still answer the wrong question. There were zero exact question overlaps with the 87,925-row training archive.

The run used a detached checkout in Node v22.23.2, 29 disjoint ranges, at most 128 questions per range, eight workers per range and two concurrent ranges. The merger checked exact once-only coverage of all 3,610 source indices and matching pipeline, dataset and build digests. [Per-question outcomes and fingerprints](nq-passage-release.json.gz). The [evidence benchmark](../evidence/RESULTS.md) measures retrieval coverage separately. The [supplied-passage benchmark](../reading/README.md) measures a different task with the evidence provided up front.

## Archive-only release

Node v22.23.2 evaluated the static browser pipeline from demo release `f42706a`. Each question started a fresh session. The archive contains only training annotations. Workers received the question while the parent process kept the answer keys. No benchmark label was supplied to a reader, planner, or tool.

| Suite | Workbench correct | Correct source receipts | Published GPT-3 175B zero-shot |
| --- | ---: | ---: | ---: |
| Two-digit addition | 256/256 | — | 76.9% |
| Two-digit subtraction | 256/256 | — | 58% |
| Two-digit multiplication | 256/256 | — | 19.8% |
| Natural Questions Open | 0/3610 | 0/3610 | 14.6% |

The arithmetic samples use fixed source indices. Credit requires agreement between the signed reference answer, the exact arithmetic observation and the visible response. NQ covers the entire public development split. Its primary metric compares the whole visible answer with the aliases on solved turns. Its second metric compares a sourced, verified answer value with those aliases. Every unresolved question and every request for confirmation counts as a miss on the single-turn task.

The NQ training archive has 87,925 rows. All 3,610 development questions passed the exact normalized disjointness check. The workbench produced no eligible sourced receipts on this split. The grounder selected the training-archive answer tool on zero turns. Observed outcomes were 7 `error`, 13 `invalid_input`, 308 `needs_input`, 62 `solved`, 31 `tool_stopped`, 3,189 `unmatched`. The [dialogue report](../../tests/ACCEPTANCE.md) evaluates actual follow-up and confirmation exchanges separately. The [error corpus](../../fails/nq-open-validation.json) captures the seven error dispositions and thirteen invalid-input cases, including their circuits. On replay, all seven error cases produced no semantic goal. The other thirteen failed validation with seven wrong value kinds, four goal-reference findings and two empty wires.

The GPT-3 column reproduces the published zero-shot results. GPT-3 used its paper's NQ test evaluation. The workbench uses local tools and the public NQ development data. These differences and the workbench's narrow open-domain coverage matter when interpreting the arithmetic scores. [Brown et al., Tables 3.3 and 3.9](https://arxiv.org/pdf/2005.14165), [arithmetic release](https://github.com/openai/gpt-3/tree/d7a9bb505df6f630f9bab3b30c889e52f22eb9ea/data), [Natural Questions Open](https://github.com/google-research-datasets/natural-questions/tree/fb26a3073b1fe636c97302890a27b491d6530130/nq_open).

## Reproduce

```sh
node benchmarks/classic/run.mjs --suite=nq --reader=brainvss --limit=3610 --jobs=14 --output=/tmp/nq.json
for suite in addition subtraction multiplication; do
  node benchmarks/classic/run.mjs --suite="$suite" --reader=brainvss --limit=256 --jobs=2 --output="/tmp/$suite.json"
done
```

The full NQ run was completed in 19 independently saved ranges of up to 200 items each, with nine workers per range and two ranges running concurrently. The merger verified that the union contained every source row exactly once. The single-command example produces the same sample.

Asset manifest SHA-256 `ac2fd4bbf57ce4ada7f2a739e2b2e21faf0bf0b30bd15ef1b1786d6fec82d0bc`. Pipeline SHA-256 `ee2929c8805219c671504e4bc25273b957e23b33a193d2896f0df7f0e9b064f1`. The JSON outputs retain source revisions, fingerprints and one outcome per sampled row.
