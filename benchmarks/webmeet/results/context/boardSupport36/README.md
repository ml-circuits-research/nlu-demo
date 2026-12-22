# Do more matching training programs predict correct edits?

**The input4 parents had examples of all the individual edits. They lacked the specific combinations in 47 of the 50 two-edit requests.** Frequency tracked choosing tools more closely than getting the requested board. On 50 connections, for example, wireVSS picked a single arrow 36 times. The executor accepted 32 and the final board was correct 7 times. There were 302 matching training turns.

This is a retrospective analysis of the public [300 short requests](../../../cases/context/clutter/requests.jsonl). Each starts with six named nodes. These development cases and results were visible during the analysis. The [original runner](../../../scripts/context/exchanges/panel.mjs) recorded the effects. We kept every recorded `pass` unchanged, including failures. No policies ran for this recount.

## Where the parent examples went

The input4 exchange training stage had **9,822 turns**, of which 4,655 used drawing tools. We count rows once before the five passes. Recorded duplicates count each time they appear in the table. We include the 380 interruption rows and both copies of the 4,035 rehearsal rows. The remaining 1,372 interview rows contain no drawing calls. The two parents used the same drawing programs. Older training inherited from the initial weights is outside these counts.

The training column counts complete turns matching at least one pattern in the family, ignoring the order of two edits. Each match needs the same tools and properties, existing node targets and the same pattern of shared or distinct objects. Names and assigned literal values may differ. The two scale directions contribute separately to the union. Each training row counts at most once per family.

Per model the three numbers are **right tools and properties in listed order / also accepted / correct final result**, out of 50. Correctness always uses the original final board grade. Every parent success here also had the listed order.

| Family | Matching training rows | toolVSS | wireVSS |
|---|---:|---:|---:|
| Colour | 183 | 28 / 28 / 5 | 43 / 43 / 7 |
| Shape | 87 | 12 / 12 / 2 | 32 / 32 / 12 |
| Rename | 56 | 13 / 12 / 2 | 22 / 19 / 2 |
| Connect | 302 | 27 / 20 / 0 | 36 / 32 / 7 |
| Scale | 92 | 32 / 32 / 7 | 37 / 37 / 12 |
| Two edits | 28 | 6 / 6 / 0 | 6 / 6 / 0 |
| All 300 | 748 | 118 / 110 / 16 | 176 / 169 / 40 |

Across the six family rows, the Spearman rank correlation between training count and final success is +0.206 for toolVSS and +0.500 for wireVSS. Six points are very sensitive to which families are included. In particular, the 28 two-edit training rows all colour two distinct nodes. Only three of the 50 requests match that structure. A single count for this family hides the missing combinations.

## Which individual requests lacked examples?

Each component of every request occurred in at least 56 training turns when counted separately, including inside larger programs. The following counts require a **whole turn** of the same length.

| Matching detail added in order | Missing among 250 single edits | Missing among 50 two-edit requests |
|---|---:|---:|
| Tool codes only | 0 | 24 |
| Also property and scale direction | 0 | 40 |
| Also target classes, prior availability and object reuse | 0 | 47 |
| Also exact non-object argument values | 59 | 50 |

Allowing either order leaves the same 47 unsupported two-edit requests. Those 47 also lack their ordered pattern as a subsequence of longer turns. The 59 single-edit gaps in the last row are 50 previously unused replacement names and nine shape requests, five for `document` and four for `octagon`. These counts concern those particular whole programs. A shape value may still occur in a longer training program.

Only 142 parent training turns started with six nodes and no edges or groups. Adding this board-size condition to the target match leaves 53 of 300 requests with any support, the 50 connections and three double-colour edits. This condition checks counts only. It does not compare positions, labels or history.

### Frequency and outcome on the same 300 requests

Spearman correlations use average ranks for ties. The choice columns compare the number of training turns with the observed sequence match at that level. The result columns use the same training counts and the recorded final success.

| Training match | toolVSS choice | wireVSS choice | toolVSS result | wireVSS result |
|---|---:|---:|---:|---:|
| Tools | +0.241 | +0.404 | +0.063 | +0.187 |
| Tools and properties | +0.197 | +0.364 | −0.028 | +0.092 |
| Also target structure | — | — | −0.028 | +0.092 |
| Also exact values | — | — | +0.024 | +0.146 |

The target count has only eight distinct values across 300 requests. For a comparison within families we ranked support and success separately within each family, centered those ranks, then correlated the pooled ranks. This gives −0.034 and +0.090 for target structure. Four families have constant target support, so there is little variation to estimate an effect.

## What the 2,488 extra turns changed

Both continuations used three passes, paired seeds 731–733 and the same input4 parent. Each arm has 2,488 drawing rows. The stories arm is called `backward` in the archives. The `replay` arm repeats original story rows according to the recorded rehearsal schedule. The table counts **additional** training rows using the same family union rule. Successes are summed over the three seeds, with 150 attempts per family and arm.

| Family | Stories added | Replay added | toolVSS stories / replay | wireVSS stories / replay |
|---|---:|---:|---:|---:|
| Colour | 0 | 0 | 19 / 19 | 28 / 25 |
| Shape | 53 | 53 | 7 / 13 | 25 / 27 |
| Rename | 0 | 0 | 10 / 12 | 13 / 14 |
| Connect | 0 | 0 | 0 / 0 | 10 / 18 |
| Scale | 58 | 58 | 24 / 17 | 30 / 23 |
| Two edits | 381 | 344 | 1 / 0 | 1 / 1 |
| Total | 492 | 455 | 61 / 61 | 107 / 108 |

A zero indicates no additional matching *complete* program for that family. Many edits appear as part of longer turns. No added turn starts with six nodes alone.

Of the 50 two-edit requests, 3 had a matching ordered program in the parent. This rose to **13 with stories** and **5 with replay**. Accepting either order gives 25 and 8. All three successful two-edit attempts were on `clutter-274`, the same double-colour request already supported in the parent. The newly covered combinations had no successful attempts.

For each item we added the extra row count to the parent count and averaged success over seeds. The Spearman correlations for ordered target support were −0.028 and +0.071 with stories, +0.012 and +0.120 with replay, in toolVSS and wireVSS order. Comparing the **change** in support against the paired change in success gave −0.001 and +0.003. Only 10 items changed their support between arms. This comparison has very little information about the effect of adding more relevant examples.

## What could flatter this result

Family difficulty and frequency vary together. Repeated rows, similar programs and the three attempts per item are dependent. Counting an entire scale direction or connection as one pattern ignores the task of grounding an unfamiliar name on a particular board. Conversely, literal matching penalizes copying a new name. Patterns treat aliases as different values and use the order in the fixture, although another order can give the same final board. These are descriptive associations on seen cases. They cannot establish causality, count everything ever seen by inherited weights or estimate performance on fresh requests.

## Reproduction and raw evidence

- [items.jsonl](items.jsonl) records each goal, per-stage counts, component counts and the original pass bits. `ops`, `properties`, `targets` and `arguments` correspond to the missing-example table. `eitherOrder` and `contained` relax the target criterion. `sixNodes` and `sixWithArguments` restrict by board composition.
- [programs.jsonl](programs.jsonl) gives frequencies of the training projections. Objects are numbered by first reference within a turn. Target class and availability come from the packed argument pointer, class table and recorded memory boundary. `existing` means a pointer into prior memory. `later` means a pointer outside it. The board counts are nodes, edges and groups. We retain literal values for colour, shape and rename. All other drawing codes remain present to preserve program length and order.
- [training.json](training.json) pins the training artifacts and weights. [summary.json](summary.json) lists hashes for all 14 measured files and gives Pearson and Spearman correlations, family counts, seed results, matched differences and acceptance counts. A null correlation means one side is constant. Combined support uses counts per training table before the recorded passes.
- Raw parent logs are [toolVSS](../exchanges/toolVSS-input4-sum/diagram.jsonl) and [wireVSS](../exchanges/wireVSS-input4-copied/diagram.jsonl). [Continuation logs](../stories35/controls/) contain a `diagram.jsonl` per seed, model and arm. The recount checks case IDs, weights, input syntax hashes, starting boards, grading code and reader cache across every file.

From the root of `nlu-demo`, verify the committed recount with Python 3.10 or later.

```sh
python3 -B benchmarks/webmeet/scripts/context/boardSupport36/analyze.py
```

To verify the projection too, place `wireVM-webmeet` and `sop-llm-dataset` alongside this repository. The original local training artifacts listed in `training.json` and NumPy are required for this step.

```sh
python3 -B benchmarks/webmeet/scripts/context/boardSupport36/extract.py
```

Both commands compare bytes by default. Passing `--write` regenerates this report's data files. Neither command trains, formalizes text, runs a model or edits a benchmark case.
