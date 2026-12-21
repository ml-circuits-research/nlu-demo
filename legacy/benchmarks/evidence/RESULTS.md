# Independent evidence evaluation

The sample and authored rubric were frozen in `c653317`. Top-k columns
measure gold alias occurrence in candidates. They are upper bounds for an
oracle selecting exact extractive answers. They give no credit for
question relevance, source scope, or an actual response. The 128-question
diagnostic excludes the earlier inspected 256-question sample and stayed
out of training. The historic zero-receipt run had already evaluated all
3,610 development questions. [Historic baseline](../classic/shipped-results.md).

## Corpus coverage and retrieval

| Cohort and candidate pool | Any gold alias available | Oracle at 1 | Oracle at 5 | Oracle at 10 |
| --- | ---: | ---: | ---: | ---: |
| Train-only calibration, training archive excluding its exact question | 61/96 | 26/96 | 35/96 | 40/96 |
| Train-only calibration, Simple Wikipedia leads | 70/96 | 16/96 | 25/96 | 29/96 |
| Held-out diagnostic, training archive | 83/128 | 33/128 | 44/128 | 45/128 |
| Held-out diagnostic, Simple Wikipedia leads | 103/128 | 30/128 | 49/128 | 53/128 |

All 96 train calibration prompts have exact archive records. The
production archive lookup emits 86 correct answers on this in-corpus
control. The leave-exact-out ranking excludes the query and all exact
normalized duplicates. The held-out diagnostic has zero exact
normalized training questions. The current production archive lookup
emits zero answers on those questions. The lexical oracle uses a
separate fixed BM25 ranker over training questions. It describes how
many aliases occur in those retrieved records and bypasses the
production archive lookup's answer and confirmation decisions.

The independent passage index contains 241,787 Simple English
Wikipedia article leads from the 2023-11-01 snapshot. The diagnostic
has 64 incomplete searches at the k=10 budget. These searches still
returned candidates and remain in the denominator. A source hit is
possible for an unrelated occurrence of a common name, place or year.
The authored subset separately checks source titles and relation
cues. [Pinned Wikipedia source](https://huggingface.co/datasets/wikimedia/wikipedia/resolve/3e1f92c331f318af862b87e2319ed5dc26d80f5d/20231101.simple/train-00000-of-00001.parquet).

## Answer and abstention outcomes

| Evaluation | Correct of all turns | Emitted | Wrong emissions | Precision of emissions |
| --- | ---: | ---: | ---: | ---: |
| NQ diagnostic, standalone archive lookup | 0/128 | 0 | 0 | — |
| NQ diagnostic, provisional standalone passage model | 9/128 | 64 | 55 | 14.1% |
| NQ diagnostic, provisional full workbench | 5/128 | 45 | 40 | 11.1% |
| NQ diagnostic, later guarded workbench | 3/128 | 26 | 23 | 11.5% |
| NQ diagnostic, final workbench | 3/128 | 27 | 24 | 11.1% |
| Train calibration, final workbench | 79/96 | 81 | 2 | 97.5% |
| Authored, provisional standalone passage model | 3/17 | 9 | 8 | 11.1% |
| Authored, provisional full workbench | 3/17 | 4 | 3 | 25.0% |
| Authored, later guarded workbench | 4/17 | 2 | 1 | 50.0% |
| Authored, final workbench | 4/17 | 2 | 1 | 50.0% |

The standalone model received the five candidates returned by the
production extraction search. That batch contained an alias on 48 of
128 diagnostic questions. All 64 emitted spans passed literal source
verification, while nine matched a gold alias.

In the provisional workbench, 82 of 128 diagnostic questions reached
both search and extraction. Forty-two reached verification and returned
an attributed span. Five of those matched a gold alias exactly. Three
other turns executed `claims.record` and are counted among the wrong
emissions. The guarded diagnostic still reached search and extraction
on 82 rows. It verified 23 spans, of which three matched gold. Three
other rows produced a claim tool response. The final workbench reached
search and extraction on 82 rows and verified 24 spans. Three matched
gold, and three claim tool responses brought total wrong emissions to
24. The additional verified span increased emissions without improving
exact accuracy. Literal span verification
confirms where a string came from. In the final build's in-corpus
calibration, all 79 credited responses had verifiable archive receipts.
The final calibration also counted two claim tool emissions as wrong.

The authored set has eight answer requests, six truth-verification
requests, and three expected abstentions. The scoped evidence screen
found six of the 14 answer or verification facts in the indexed leads,
and all six were represented in the top 10 candidates. The screen applies
the frozen title and sentence-level cue rules. In the provisional run,
an invented country prompted a verified span from unrelated evidence.
The later guarded workbench abstained on all three explicit
no-answer cases. It correctly answered the Frankenstein question. On
the Dracula follow-up it emitted the correct name, Bram Stoker, and cited
the 1931 movie article. The frozen novel-author source rule withheld
credit for that source. The guarded run supplied no explicit correct
truth verdict on the date, entity and scope controls. The final
`073f05d` tool build reproduced the authored scores and the Dracula
source finding. Five authored turns reached search, four reached
extraction, and two emitted verified spans.

## Fingerprints

| Artifact | SHA-256 |
| --- | --- |
| Training-answer archive | `cd4a4de1bde866eb13e661d739be7d4be6b9ac43925944056adc13a2b845b8a6` |
| Provisional search and tools module | `a5e25022af688ed84061a6f25108496c9b80d3ac4a8877926a0a7c0f12018908` |
| Provisional extraction module | `48d2be6aa32604a67ce417c13f097f77523f34197bd3d621c8911c82be1cec30` |
| Provisional extraction weights | `b90c69ef2a9253dfa546636232077f05acc0e3d82989e60fa4a1336b0abd0413` |
| Provisional workbench manifest | `0eebc64f4fa4d94a087981d8db06f7f4d4fe7e9325b84cf2fd4a95ff8ba28fc2` |
| Provisional workbench pipeline | `b1553d227e1a1da3787abf42829e8fba2c62c7551c45c73154afb4de32b910cc` |
| Guarded workbench manifest | `11164922c4ef0c6f0c8e6daf77f2394ca76bf21e405b78b6076f937ce07395ab` |
| Guarded diagnostic pipeline | `7e12d43ed9561a68867b6b0fe14a1c68e4dcca9cb9f574418c152228722de66c` |
| Guarded authored pipeline | `a12d00f9641db1f07290bf20468ca48602b58a0e0b0b8661038a75fba926c2bb` |
| Final manifest with tool revision `073f05d` | `739c0cf2708d4e4dc4a129b3c67fdb4ba99b06dbbb8a892989b05df28bf15a44` |
| Final workbench pipeline | `88cf8135423917451f57290d9d50a88d54080396712d2c15bafc1eb59258c8a7` |
