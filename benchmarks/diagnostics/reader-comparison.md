# rVSS and brainVSS on the same local examples

Both arms used the shipped Node-compatible portable build from soplang-nlu `ed585ec` in demo `2f8c6ef`. Node v22.23.2 ran on Linux ARM64 on the same NVIDIA GB10 host. Both requested up to three syntax readings with default model settings. The installed rVSS public strategy returns its selected circuit, while brainVSS can return alternatives. Both passed the first valid candidate to the same default `goalRules` interpreter. The gold checks ran without spelling correction. The application check used each fixture’s original spelling setting.

| Stage and criterion | Paired examples | rVSS | brainVSS |
| --- | ---: | ---: | ---: |
| Syntax, first circuit exactly matches any accepted label | 22 | 18 | 16 |
| Syntax, any returned circuit exactly matches an accepted label | 22 | 18 | 20 |
| Syntax, validator accepts at least one circuit | 22 | 22 | 22 |
| Semantic goals, every goal in the turn exactly matches a reference variant | 44 | 6 | 6 |
| Individual exact semantic goals | 55 | 8 | 8 |
| Semantic frame-role F1 | 44 turns | 61.2% | 61.1% |
| Semantic graph-overlap F1 | 44 turns | 49.0% | 48.5% |
| Application turns passing the full fixture contract | 43 | 38 | 38 |

The syntax labels came from the fixed WebMeet evaluation files for banking77, Taskmaster-1, SMCalFlow, and NVBench. Exact syntax match compares normalized graphs with accepted variants. Another valid graph may express the same reading. Top syntax matched for both readers on 16 examples, for rVSS alone on two, and for neither on four. BrainVSS’s alternatives matched two additional examples unavailable from rVSS. The semantic panel is separate, with 32 standalone and 12 contextual rows from WebMeet’s 300-row semantic-gold set. The same six turns matched completely for both readers. Neither had a completely exact contextual row in this 12-row subset. In semantic row `gold-093`, brainVSS supplied one more correct frame role by attaching the musical topic to the preceding nominal. Both readings left the subsequent recommendation request underspecified. In the application cohort, the readers produced byte-identical visible replies on all 43 turns. Both met the expected visible-answer criteria for all 34 execution turns, and the same five turns missed other parts of the fixture contract.

| Wall time in milliseconds | rVSS median | brainVSS median |
| --- | ---: | ---: |
| Fresh Node process, open syntax checkpoint | 377 | 573 |
| Fresh reader, first whole-text syntax request | 180 | 332 |
| First goal request after one syntax request, including lazy goal heads | 411 | 593 |
| Warm syntax, 22 examples | 93 | 434 |
| Warm full goal pipeline including replayed context, 44 rows | 140 | 658 |
| Full chat turn after the first turn per reader, 42 rows | 118 | 549 |

The median paired brainVSS/rVSS latency ratios were 5.12× for syntax, 4.72× for the full goal pipeline, and 1.81× for the application. A median of ratios can differ from the ratio of the two arm medians. Warm syntax and goal runs alternated reader order on CPU 16. The cold figures are medians of three fresh processes per reader on CPU 18 with the filesystem cache left intact. The chat benchmark used CPU 17 and ran rVSS first, then brainVSS, with shared resources. Tool, spelling, caching and system load contribute to those timings. On the repeat, the paired syntax and goal ratios were 4.49× and 4.87×, with identical accuracy counts. These short single-host runs do not establish a universal speed multiplier.

The larger December 7 judged syntax draw used one default reading. BrainVSS was accepted on 1,559/1,600 NLU messages and 429/488 normal-text pieces. rVSS was accepted on 1,550/1,600 and 392/488 respectively. This larger comparison favors brainVSS on judged prose syntax. The small exact-label result above distinguishes first-candidate selection from candidate coverage. Neither the syntax figures nor this application cohort establish a final-answer quality advantage. [Historical judged draw](https://github.com/ml-circuits-research/soplang-nlu/blob/ed585ec655994b6de4697c6f9b5e0e39ad1a9145/docs/results/2026-12-07-official-4-s53835861/README.md)

## Configuration and reproduction

Select the syntax reader independently from the semantic strategy. With the portable entry point, both of these choices use the same semantic goals implementation.

```js
const reader = await createReader({strategy: rvss, readings: 3}); // Or brainvss.
const session = await createGoalSession({strategy: goalRules, reader});
```

The Node driver selects by SHA-256 of seed `paired-2026-12-10-v1` and the row identifier. The selected syntax and semantic row ID digests were `d0538a392efa7b78cef26f458edc67eee298fcc57e2b98696a3fa28458a73a8e` and `af9c898b7096006e2d91e8d48b916f894dbbb1a81d4762bece618cd342e8556e`. Use the soplang-nlu `ed585ec` checkout and WebMeet `6ac7f6f`; the reference metrics and accepted labels come from those checkouts. The driver saves row IDs, result counts and timing observations. Private goal circuits are only exported if `READER_PAIR_PRIVATE_DETAILS` is explicitly set.

```sh
node benchmarks/diagnostics/reader-comparison.mjs ../soplang-nlu ../webmeet-dataset
node benchmarks/diagnostics/reader-comparison.mjs ../soplang-nlu ../webmeet-dataset rvss
node benchmarks/diagnostics/reader-comparison.mjs ../soplang-nlu ../webmeet-dataset brainvss
jq -s add tests/fixtures/{acceptance-v2,arithmetic-variants,scoped-sessions}.json > /tmp/reader-fixtures.json
node tests/benchmark.mjs --fixtures /tmp/reader-fixtures.json --out /tmp/reader-chat.json
```
