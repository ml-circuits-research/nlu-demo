# Bounded native-read recovery: replay and fresh confirmation

The corrected native execution restores the answer lost by the first optional composition implementation. It does **not** increase the number of acceptable answers against the earlier baseline. The first panel below is a replay of the previously published composition panel; the second contains 225 newly selected question IDs, excluded from all three earlier panels. Neither is entity-disjoint. The implementation worker did not receive the fresh questions or answers.

| Final meaning | Panel 3 baseline | Panel 3 corrected | Panel 3 GPT-2 XL | Fresh panel 4 baseline | Fresh panel 4 corrected | Fresh panel 4 GPT-2 XL |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Acceptable | 16 | 16 | 48 | 18 | 18 | 39 |
| Useful partial | 1 | 1 | 3 | 0 | 0 | 3 |
| Plausibly wrong | 7 | 7 | 150 | 3 | 3 | 165 |
| Obviously wrong | 0 | 0 | 16 | 1 | 1 | 13 |
| Unanswered | 200 | 200 | 7 | 202 | 202 | 4 |
| Uncertain | 1 | 1 | 1 | 1 | 1 | 1 |

Each column contains all 225 turns, including failures; there were no runtime exceptions. Compared with baseline, five final replies or citation arrays changed on each panel. Every changed reply was judged in one independent batch with the same rubric and three passing controls, then reviewed directly. Identical text and citations for the same question reused the baseline grade. Citation-bearing turns rose from 25 to 27 and from 24 to 27. Alias-only identity evidence is not answer progress. One new related-works list exposes genuine intermediate source facts but proves neither the requested class nor latest ordering; its unanswered grade is retained.

| Unchanged official full-text metric | Panel 3 baseline | Panel 3 corrected | Panel 3 GPT-2 XL | Panel 4 baseline | Panel 4 corrected | Panel 4 GPT-2 XL |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Text EM / Hits@1 | 6.22% | 6.22% | 16.00% | 8.44% | 8.44% | 11.56% |
| Token F1 | 4.14% | 4.21% | 8.60% | 5.01% | 5.03% | 6.64% |

The correction executes an admitted native read under a shared bounded read-only policy, keeps its checked observations and original reading, and lets tolerant recovery continue if the goal remains open. A host eligibility test formerly rejected a whole concept because unrelated writable tools shared that concept. Full contract matching and the executive's authorization check now decide admissibility. Strict mode retains its configured rejection behavior. The participant-role transpose uses the same source-owned binary relation descriptions; it does not add a list of question-specific plans.

Panel 4 used the frozen host `034c6fd` and toolkit `075d636`. Models trained in subsequent property-ranking studies, the generated semantic corpus, the new property vocabulary, and the complete RDF release were absent from inference. All runs were offline Node requests with existing graph/passage snapshots and no annotated entities supplied. GPT-2 XL Q8_0 received only the original question, with greedy decoding and a 48-token limit. Background source conversion and separate GPU work prevent a controlled speed claim.

Panel 3 retains its [published review](COMPOSITION-RESULTS.md). Panel 4 review covered all 69 machine-acceptable/partial replies, all six baseline plausibly-wrong replies, and all five changed candidate replies. Ten apparently acceptable/partial GPT-2 replies contained materially false facts; one land-area question remains uncertain. The reference identifying Andrew Jackson as the seventeenth president is wrong; Andrew Johnson is accepted. A supported later Eagles coach is accepted as a dated alternative. An isolated “Eagles” question does not uniquely identify the band rather than a sports club and remains uncertain. These are explicit limited-review decisions, not an exhaustively independently verified answer key.

The result narrows the next work: make typed intermediate values, relation equivalence, class constraints, filtering and ordering executable through declared capabilities. More identities and more trace events alone do not establish success. There is no GPT-2 parity claim.

[Frozen selection](recovery-selection.json) · [Revisions, official metrics and counts](recovery.json) · [Original confirmation judge](recovery-confirmation-judge.json) · [Changed-reply judge](recovery-changed-judge.json) · [Review decisions and sources](recovery-review-overrides.json) · [Every final reply](recovery-final-replies.jsonl)
