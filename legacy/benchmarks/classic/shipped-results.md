# Shipped workbench on classical probes

## Reading recovery release

Release `8a8e9b7` scored **77/3,610 (2.13%)** strict whole-answer exact match on the complete NQ-Open development split. The same 77 questions matched in both releases. The same pinned source and training archive were used. No development question exactly matched a normalized training question.

| Metric | Reading recovery `8a8e9b7` | Encyclopedia `0f8def0` |
| --- | ---: | ---: |
| Strict whole-answer exact matches | 77 | 77 |
| Answers with scorer-eligible source receipts | 516 | 516 |
| Exact source-receipt values | 77 | 77 |
| Answers with verified passage citations | 516 | 516 |
| Exact answers with verified passage citations | 77 | 77 |
| Turns invoking a registered write tool | 0 | 59 |

The source-receipt exact rate among eligible answers was 77/516 (14.92%). A verified passage citation counts only when the search, extraction, verification and displayed citation agree. Whole-answer exact match uses the visible solved response. The [scorer](scoring.mjs) applies its existing source-receipt gates to both releases.

| Final disposition | Reading recovery `8a8e9b7` | Encyclopedia `0f8def0` |
| --- | ---: | ---: |
| Solved | 516 | 575 |
| Stopped by a tool | 2,056 | 2,054 |
| Unmatched | 948 | 874 |
| Needs input | 90 | 87 |
| Invalid input | 0 | 13 |
| Errors | 0 | 7 |

All seven former errors and 12 of the 13 former invalid inputs ended as requests for clarification. The remaining former invalid input, source row 798, reached passage extraction and stopped without an answer. No registered write tool appears in the new report. The previous release recorded 62 `claims.record` calls across 59 turns. [Earlier failure and routing audit](../diagnostics/nq-runtime-audit.md)

The run used the static release assets in a detached Node v22.23.2 checkout. Twenty-nine disjoint ranges covered all 3,610 questions with up to eight CPU workers per range and two ranges at once. The merger verified each source index appeared exactly once and every range had matching dataset, pipeline and build digests. [Complete per-question report](nq-reading-recovery-release.json.gz)

Asset manifest SHA-256 `5d289ad45bd3eb9150732915092917915a5c1b62fb66a33ce60587fb1c82693a`. Pipeline SHA-256 `01f6659a7e5c8d6f4a3c8c4df415a500484790c69b029623ea779da1ef7ca994`. NQ-Open source SHA-256 `f15567f38099f3615f5b8a685c0aef449c11ad90d3da3735e8d1b98115b40616`.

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

The NQ training archive has 87,925 rows. All 3,610 development questions passed the exact normalized disjointness check. The workbench produced no eligible sourced receipts on this split. The grounder selected the training-archive answer tool on zero turns. Observed outcomes were 7 `error`, 13 `invalid_input`, 308 `needs_input`, 62 `solved`, 31 `tool_stopped`, 3,189 `unmatched`. The [dialogue report](../../tests/ACCEPTANCE.md) evaluates actual follow-up and confirmation exchanges separately. The [diagnostic capture](../diagnostics/nq-open-validation.json) captures the seven error dispositions and thirteen invalid-input cases, including their circuits. On replay, all seven error cases produced no semantic goal. The other thirteen failed validation with seven wrong value kinds, four goal-reference findings and two empty wires.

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

## World catalog and archive removal

On demo revision `fe75498`, a full Node replay using brainVSS on the 3,610 NQ Open development questions solved 77 exactly (2.13%). All 77 came from extracted, verified source spans. Of 516 turns with eligible spans, 439 returned a span that failed exact match. The other dispositions were 2,056 tool stops, 981 unmatched turns and 57 requests for input. This release removed the training-question archive from the runtime and included the world catalog. Its exact-match total was unchanged. This run did not recompute a separate training-question overlap audit. The historical 14.6% zero-shot GPT-3 figure is from the published test evaluation. The reference task maps the public validation file to its test split. Closed-book prompting and the chat’s retrieval and response rendering differ. The [complete per-row result](nq-catalog-release.json.gz) includes tool traces, row indices, and the pipeline, distribution and dataset hashes.

## Native planning and relation verification

On demo `38b29c9`, a Node replay took 256 questions per public task at hash-order offset 1,024, with brainVSS and 10 workers. Two-digit addition, subtraction and multiplication each scored 256/256. NQ Open scored 7/256 whole-answer EM (2.73%). Of the 256 open questions, 35 returned an eligible observed answer, 142 stopped at a tool, 75 were unmatched and four asked for input. Comparing identical NQ row IDs to the earlier full `fe75498` replay, the same seven answers earned exact match. No open-domain improvement was measured. These NQ rows recurred in the prior full development-set replay. [Results for all 1,024 rows](native-planning-256.json.gz)

The arithmetic files each contain 2,000 public cases and NQ Open development contains 3,610. GPT-3 175B reported 76.9%, 58.0% and 19.8% zero-shot for the three arithmetic tasks, and 14.6% on its NQ test evaluation. The chat uses an exact symbolic evaluator for arithmetic and external reference material for open questions. The reference task uses the same public NQ rows under its test split name. Resource access, prompting and rendering differ. [Published reference](https://arxiv.org/html/2005.14165)
