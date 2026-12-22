# What did training show for the 84 requests?

**Training frequency is more predictive of the first tool than of a completed drawing.** All twelve unmodified continuations finished zero whole requests in autonomous state. A correlation with that outcome is undefined. We can still measure intermediate outcomes and count missing combinations.

[Visitor wording](../../../cases/context/stories35/messages.jsonl) · [Desired calls](../../../cases/context/stories35/goals.jsonl) · [One record per request](support-cases.jsonl) · [Every association](associations.jsonl) · [All continuations](continuations.md) · [300 short requests](../boardSupport36/)

## What counts as a match?

The levels are different questions. For instance a chain and a fork can share every tool code. Exact order can also hide another valid construction. All columns count requests with **at least one** matching training row. Repeating a row cannot add coverage.

| Source | Tool sequence /84 | Plus property, direction, relation /84 | Plus object relations /84 | Same relations in any order /84 | Core graph /14 |
|---|---:|---:|---:|---:|---:|
| Editor inventory only | 11 | 2 | — | — | — |
| Exchange parent stage | 11 | 2 | — | — | — |
| Repeated stories | 27 | 11 | 4 | 6 | 5 |
| Expanded stories | 27 | 11 | 6 | 12 | 6 |
| Exchange or expanded | 30 | 13 | — | — | — |

The [training census](https://github.com/ml-circuits-research/wireVM-webmeet/tree/main/tests/lineage/simulation/topology36) reports the 895,889 eligible editor rows separately. The actual exchange stage had 9,822 turns including duplicates. Counts for both story arms are per pass over 2,488 examples from 161 parents. The inherited initialization is outside this analysis. Dashes mean the older aggregate does not recover that detail.

Object relations retain operation, property, direction, relative placement, repeated targets, existing or newly emitted objects and kind. Names, colours and other assigned literal values are variables. The ordered view also preserves creation order. The unordered view relabels objects and permutes typed calls while preserving the references. It does not prove that every reordering can execute. Core graph counts only the directed connections on an initially empty board, ignoring decoration.

## Missing requests by intended change

The classification uses the expected typed state and program. Edits can serve several purposes. We assign removal before extension, extension before renaming, and renaming before styling. A change affecting an edge is counted as arrow editing when it has none of those higher-priority changes.

| Intent | Requests | Tool order seen | Same ordered relations | Same relations in any order |
|---|---:|---:|---:|---:|
| edit arrow | 6 | 6 | 0 | 0 |
| edit nodes | 15 | 7 | 1 | 4 |
| extend | 4 | 1 | 1 | 3 |
| extend and edit | 27 | 0 | 0 | 0 |
| open branch | 4 | 4 | 1 | 1 |
| open branch+merge | 1 | 0 | 0 | 0 |
| open chain | 5 | 2 | 2 | 2 |
| open cycle | 2 | 0 | 0 | 0 |
| open merge | 2 | 2 | 0 | 0 |
| remove or replace | 2 | 0 | 0 | 0 |
| rename and edit | 16 | 5 | 1 | 2 |

## Same number of nodes, different outcome

The final two columns count **training examples**. A positive graph count can coexist with zero matches for the complete plan, for example when the visitor also requests styling.

| Opening | Intent | Directed graph after relabelling | Core graph | Ordered relations |
|---|---|---|---:|---:|
| painting.1 | open chain | 3/0>1 1>2 | 88 | 58 |
| compost.1 | open merge | 4/0>1 1>2 3>1 | 0 | 0 |
| stage.1 | open branch+merge | 4/0>1 0>2 1>3 2>3 | 0 | 0 |
| cave.1 | open chain | 4/0>1 1>2 2>3 | 53 | 53 |
| toys.1 | open cycle | 3/0>1 1>2 2>0 | 0 | 0 |
| gazette.1 | open branch | 5/0>1 0>2 3>0 4>3 | 0 | 0 |
| river.1 | open chain | 3/0>1 1>2 | 88 | 0 |
| bakery.1 | open merge | 4/0>1 2>1 3>1 | 0 | 0 |
| kiln.1 | open chain | 5/0>1 1>2 2>3 3>4 | 50 | 0 |
| nightbus.1 | open cycle | 4/0>1 1>2 2>3 3>0 | 0 | 0 |
| rescue.1 | open chain | 3/0>1 1>2 | 88 | 0 |
| solar.1 | open branch | 4/0>1 0>2 1>3 | 52 | 52 |
| books.1 | open branch | 4/0>1 0>2 3>0 | 0 | 0 |
| cloth.1 | open branch | 5/0>1 0>2 3>0 4>3 | 0 | 0 |

## How closely does frequency track success?

Spearman rank correlation using the number of training rows with the same tools, properties, directions and relations in order, before matching object identity. The outcome is the three-seed average per request on the model’s own board. We rank ties at their midpoint. Effects and ordered matches are fractions of the individual request. Intervals are exploratory 2.5th and 97.5th percentiles from 2,000 resamples of the 14 **whole conversations**. The last column reranks within each exact requested call count, centers those ranks by count and pools the residuals.

| Policy | Outcome | Correlation | Cluster interval | Within length |
|---|---|---:|---:|---:|
| toolVSS | firstVote | +0.357 | +0.207 to +0.497 | +0.234 |
| toolVSS | firstCall | +0.045 | -0.180 to +0.326 | +0.191 |
| toolVSS | opOverlap | -0.101 | -0.254 to +0.063 | +0.206 |
| toolVSS | callOverlap | +0.278 | +0.093 to +0.464 | +0.179 |
| toolVSS | matched | -0.025 | -0.157 to +0.164 | +0.210 |
| toolVSS | pass | undefined | — | undefined |
| wireVSS | firstVote | +0.310 | +0.156 to +0.446 | +0.151 |
| wireVSS | firstCall | -0.071 | -0.235 to +0.161 | +0.146 |
| wireVSS | opOverlap | +0.027 | -0.168 to +0.219 | +0.084 |
| wireVSS | callOverlap | +0.325 | +0.118 to +0.510 | +0.138 |
| wireVSS | matched | +0.178 | -0.033 to +0.393 | +0.055 |
| wireVSS | pass | undefined | — | undefined |

## Paired change relative to repetition

Do the requests gaining more matching examples also gain more visible effects? Both sides are differences between expanded and repeated training. Correlating those differences reduces some variation in request difficulty. Few requests change support. Even the sign depends on how we count a match.

| Policy | Match | Requests whose count changed | Correlation | Cluster interval |
|---|---|---:|---:|---:|
| toolVSS | typed | 8 | +0.173 | +0.000 to +0.334 |
| toolVSS | ordered | 6 | +0.148 | -0.012 to +0.393 |
| toolVSS | unordered | 10 | +0.084 | -0.040 to +0.231 |
| wireVSS | typed | 8 | -0.234 | -0.402 to -0.021 |
| wireVSS | ordered | 6 | +0.074 | -0.160 to +0.329 |
| wireVSS | unordered | 10 | +0.159 | -0.072 to +0.373 |

## Limits and reproduction

These visible development cases, example wording and several results had already been inspected. There are many tied zeros. Some resamples have no variation and are excluded from the interval, with the valid count in the raw file. Reused parents, difficulty, repeated sequencing, reference style and role ambiguity all affect the associations. Many measures are reported. A correlation here cannot establish the effect of adding data. No case was rewritten or used to create labels.

From nlu-demo run the following commands with NumPy and the two sibling repositories. No model or network is needed.

```sh
python3 -B benchmarks/webmeet/scripts/context/stories35/support.py --check
python3 -B benchmarks/webmeet/scripts/context/stories35/support_report.py --check
python3 -B benchmarks/webmeet/scripts/context/stories35/comparison.py --check
python3 -B benchmarks/webmeet/scripts/context/stories35/comparison.py --attachments --check
```
