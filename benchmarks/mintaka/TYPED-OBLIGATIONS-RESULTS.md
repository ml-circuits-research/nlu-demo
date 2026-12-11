# Typed obligations: component progress, no fresh public QA gain

On the eleventh disjoint 225-question Mintaka panel, the previous and current
packages each produced **eight acceptable replies**. GPT-2 XL produced 43.
The current package lost one useful partial, produced more wrong replies, and
left 207 requests unanswered. Installing the complete YAGO release and the new
typed collection providers added no useful final answers. This does not
establish GPT-2 parity or broad improvement in goal solving.
[Protocol](TYPED-OBLIGATIONS-PROTOCOL.md) ·
[Selection](typed-obligations-selection.json) ·
[Frozen package](typed-obligations-freeze.json) ·
[Metrics and diagnostics](typed-obligations.json)

| Reviewed final meaning, 225 turns each | Previous | Canonical readings | Complete source + typed tools | GPT-2 XL |
| --- | ---: | ---: | ---: | ---: |
| Acceptable | 8 | 8 | 8 | 43 |
| Useful partial | 1 | 0 | 0 | 2 |
| Plausibly wrong | 6 | 7 | 7 | 167 |
| Obviously wrong | 1 | 2 | 2 | 7 |
| Unanswered | 209 | 207 | 207 | 6 |
| Uncertain | 0 | 1 | 1 | 0 |

The acceptable fraction is 3.56% for each native package and 19.11% for this
GPT-2 configuration. The current unanswered fraction is 92%. Earlier panels
used different questions; their raw counts cannot measure this change. The
within-panel paired comparison above can.

## What the comparison establishes

The previous package is toolkit `9b1493b` / host `0bb456d`, packaged reader,
and the four-component positive RDF scope. Both current arms use toolkit
`5168f93` / host `3b1e0c2`, the pinned `a83e942` portable reader and the same
graph, passage, title and semantic-property assets. Current code removes local
language-completion paths and includes the reviewed composable obligations and
calendar binding. The complete arm additionally installs the five-component
YAGO archive and its conservative birth-collection profile/vocabulary. This is
a package contrast, not an isolated estimate of the effects of more data or
of the new tools.

The canonical update changes 19 final reply/citation pairs. Eleven remain
unanswered. One formerly acceptable year reply is lost; a newly sourced country
code is acceptable. One partial becomes unanswered, one wrong reply becomes
unanswered, three unanswered replies become wrong, and one becomes uncertain.
Full-source installation changes one more reply, adding alternative labels to
an unhelpful entity observation. Its verdict remains unanswered.

**No typed collection provider or `reason.qo-*` operator was called on this
panel.** The new finite family therefore gets no public composition credit.
Its source-generated and authored tests prove a narrower capability. The
post-freeze scalar-anchor and unresolved-row diagnostic changes are absent
from this evaluation and receive no credit either.

All 675 native turns completed without runtime exceptions. Each arm has 248
individually schema-valid selected circuits, including 23 extra circuits on
multi-circuit turns. The canonical package changes selected circuit sets on
84 turns; the two current source arms have identical circuits. Seven current
turns contain explicit queried nouns. Form validity does not prove meaning
or downstream solvability. [Reading audit](typed-obligations-reading-audit.json)

## Official text metrics and review

| Unmodified upstream metric | Previous | Canonical | Complete | GPT-2 XL |
| --- | ---: | ---: | ---: | ---: |
| Text EM / Hits@1 | 5.78% | 5.33% | 5.33% | 12.89% |
| Token F1 | 2.43% | 1.95% | 1.94% | 5.82% |

The common judge graded 450 previous/GPT-2 replies in 15 batches and 20 distinct
changed replies in one batch. All three calibration controls passed in every
batch. Grades are reused only for identical text and citation arrays on the
same question. Root reviewed all 61 baseline machine-positive/partial replies,
all seven machine-wrong native replies, and all 20 changed replies. Most other
unanswered replies and machine-negative GPT-2 replies were not independently
fact-checked. These are reviewed estimates, not human gold labels.

Twelve explicit review corrections reject false added dates/counts, accept an
implicit correct comparison despite a faulty reference, accept a sourced
country code, and credit an authorship excerpt despite an internally unresolved
goal. A historical negative-year value remains uncertain because its era
convention is not declared and the reference itself does not settle the
historical event boundary. No correction changes runtime knowledge.
[Review and checked sources](typed-obligations-review-overrides.json) ·
[Raw base judge](typed-obligations-base-judge.json) ·
[Raw changed judge](typed-obligations-changed-judge.json) ·
[All 900 final replies](typed-obligations-final-replies.jsonl)

## Diagnosis limits and next priority

On 110 current turns, at least one exposed goal still asks for an
`intent-result` over the whole source question. Its individual conditions are
not independently available to the planner. The current stage statuses are
57 unmatched, 46 blocked, 106 tool-stopped, 15 solved and one ambiguous. These
labels are operational outcomes, not answer grades. A scoped-source-miss
appears on 152 turns; it does not establish globally missing data. No exposed
main-search assessment reports budget exhaustion, which does not exclude
internal retrieval limits or unrecorded auxiliary cutoffs.

A separate machine audit labels 184 readings adequate, 38 partial and three
wrong. Its simple calibration controls pass. Root inspected 18 hash-drawn cases,
two per dataset complexity, and found that some adequate labels overlook
literal names, duplicated roles or the compared dimension. Its operation-family
labels are also unreliable. Do not use these counts as verified semantic
accuracy or as an exclusive attribution of downstream failures.
[Advisory audit](typed-obligations-semantic-audit.json)

The next priority is explicit, reusable decomposition and typed schema
generalization. Similarity can retrieve candidate decompositions; ordinary
contract matching and actual observations must still prove the result. Keep
brute-force search as a control, measure transfer across providers and problem
structures, and do not train on public panel questions, answers or diagnoses.
The [persistent diagnosis guide](../../fail-proposal/planning-diagnosis.md)
records the hypotheses and the evidence needed to distinguish them.

The panel excludes all 2,250 prior IDs. Selection is question-disjoint, not
entity-disjoint, and balanced by complexity rather than weighted like the
whole test split. Inputs and annotations remain outside inference and training.
The implementation worker stayed blind. Runs used offline Node with three
workers per arm. Timings are descriptive under concurrent work. Browser assets
were not rebuilt. Dataset material is distributed under the upstream
[CC-BY-4.0 release](https://github.com/amazon-science/mintaka/tree/b6146ffb41562803c45df3c028b4cdad8c09dd4d).
