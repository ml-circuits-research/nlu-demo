# Fresh incremental composition evaluation

The frozen third panel contains 225 original English questions, 25 per Mintaka complexity type, with no question ID in either previous panel. It is question-disjoint, not entity-disjoint. The implementation worker received structural aggregates from earlier panels and never inspected this panel or its answer key. [Preregistered protocol](COMPOSITION-PROTOCOL.md) · [Selection](composition-selection.json) · [Exact source/implementation revisions and counts](composition.json)

| Final meaning, all 225 turns | Previous graph/passage implementation | Optional composition | GPT-2 XL Q8_0 |
| --- | ---: | ---: | ---: |
| Acceptable | 16 | 15 | 48 |
| Useful partial | 1 | 1 | 3 |
| Plausibly wrong | 7 | 7 | 150 |
| Obviously wrong | 0 | 0 | 16 |
| Unanswered | 200 | 201 | 7 |
| Uncertain | 1 | 1 | 1 |

The new implementation changed 14 final texts or citation arrays, produced zero additional useful answers and lost one previously acceptable cited reply. Its extra traces identify unmet criteria, but that is not an accuracy improvement. The two new alias citations repeat identities already present in the questions and do not earn partial credit.

Thirteen alias-collection invocations and two identity checks ran; no relation-candidate or class-filter operation followed. The admitted query path could not establish an intermediate binding and stopped the earlier tolerant recovery from trying an interpretation that had previously found a supported answer. **Admitting a projection is not achieving the goal.** A generic recovery correction is in progress: preserve native observations and the original reading, distinguish strict and tolerant execution, and allow the existing recovery to continue after bounded read-only failure. This result remains the frozen pre-correction measurement.

The unchanged official Mintaka full-text metrics are separate:

| Metric | Previous implementation | Optional composition | GPT-2 XL Q8_0 |
| --- | ---: | ---: | ---: |
| Text EM / Hits@1 | 6.22% | 5.78% | 16.00% |
| Token F1 | 4.14% | 3.80% | 8.60% |

The three-worker Node runs used the same CPU affinity and existing source snapshots. Mean per-turn times were 4,854 and 4,876 ms under background source conversion and separate comparator/judge work. This is descriptive timing, not a latency improvement claim. There were no runtime exceptions in either arm. Citations appeared on 25 and 26 turns; more citations did not mean more useful answers. The complete RDF release and new property vocabulary were not installed in inference.

The local Qwen judge graded 450 baseline/GPT-2 replies in 15 batches of 30 plus three controls; every control passed. Its rubric digest matches the previous public runs. Root reviewed all 77 machine-acceptable/partial replies, all eight baseline plausibly-wrong replies, and all 14 changed candidate replies. Identical final text and citations on the same question reused the reviewed baseline grade. Changed replies were all reviewed directly; no second LLM call was needed for generic criteria reports.

Nine apparently correct GPT-2 replies added materially false cast, dates, scores, geography, ratios or film facts, and were changed to plausibly wrong. A source quote that directly answers its question was accepted despite a cautious closing clause. One sales-ranking question remains uncertain for both systems because reliable comparable cumulative sales evidence was not established. A valid published-volume count was retained despite a different planned-volume reference. Corpus-period references remain in use for unspecified current/latest and snapshot-count questions; this is not live December 2026 factual accuracy. These checks are limited review, not an exhaustive independently verified answer key.

[Raw model grading](composition-judge.json) · [Manual decisions and primary supporting sources](composition-review-overrides.json) · [Every final reply and reviewed category](composition-final-replies.jsonl)

There is no GPT-2 parity claim. The result motivates changes to general execution recovery and intermediate query grounding, rather than a rule or answer for any disclosed question.
