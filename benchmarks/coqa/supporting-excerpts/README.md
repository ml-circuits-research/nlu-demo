# Source-grounded partial answers on CoQA round 11

The ordinary reader sometimes locates the relevant sentence but cannot prove a concise answer. An optional read asks the planner for a supporting excerpt after an eligible unresolved turn. One provider ranks the source ranges and another checks the original semantic query against the leading range. The quoted text must match a literal range in the selected source and share at least two uncommon semantic atoms with the question. The association stays tentative. A subsequent turn may use independently verified answers for reference resolution. The excerpt itself does not become a verified answer. Strict interpretation bypasses the option.

The gate was frozen after shadow trials on 526 turns. On round 9 it would have changed 21 replies (15 acceptable, three useful partials and three plausible errors). On round 10 it would have changed 20 (13 acceptable, four partials, two plausible errors and one unanswered). These are shadow counts using existing history. Round 11 used fresh conversations, and each actual arm carried its own displayed replies. Both arms had the existing span corroborator enabled. The sole difference was permission to seek an attributable excerpt when an ordinary reading stopped.

| Measure on 271 turns | Existing corroboration | With supporting excerpts |
| --- | ---: | ---: |
| Acceptable | 75 | 85 |
| Useful partial | 2 | 3 |
| Plausible wrong | 5 | 7 |
| Obviously wrong | 0 | 0 |
| Unanswered | 189 | 176 |
| Official whole-answer exact match | 21.49 | 21.49 |
| Official whole-answer token F1 | 25.67 | 26.23 |

The ordinary workspace without either optional feature scored 72 acceptable, two partial, four plausible wrong, zero obviously wrong and 193 unanswered, with 21.49 EM and 25.67 F1. The intermediate corroboration arm changed only four of its replies. All three arms used the same 271 turns. The ordinary arm was rerun independently and graded with the same nine calibration-controlled batches.

Fourteen visible replies changed, each previously unanswered. Ten became acceptable, one partially answered the question, two were plausibly wrong and one remained unanswered. All 14 quotations reproduced the correct ranges in their selected passages. One wrong answer confused the object of a reference, and one selected a teacher's initial assignment instead of her later feedback. One unresolved quote described a different participant. Reference, event and participant binding remain open problems. Every identical reply kept its grade, and each of the nine local Qwen batches per arm correctly labeled all three controls. No Judge output entered inference.

The paired run used demo host `acb709a` (merged as `3d99936`) and toolkit `f640f4c` (merged as `746c595`) for the candidate. The baseline used their immediate product parents. Both ran Node with four worker threads, rVSS first, no external services and identical independent source readings prepared before the run. Turn p50 and p95 were 676/1820 ms before and 661/1772 ms after under different server contention. These timings exclude preparing source readings. They do not establish a speed gain.

## Preparing an unfamiliar passage

On a separate panel of 15 original passages, the first request to a new source in a warm Node process took a median 3.15 s when it formalized the passage on demand and 0.88 s with prepared readings. On-demand annotation returned the expected excerpt on 58/60 requests; the two misses were first requests for 48-sentence sources. Source replacement returned offsets and a hash for the new passage in every case. The 49-sentence control stayed outside the optional path.

A bounded Node worker now prepares one selected passage at a time while the ordinary chat can continue. With two sessions selecting each of the 15 passages, every pair shared one job and every completed source produced the same checked wires and ranges as the original preparation. The warm worker took 1.58 s median, 4.19 s p90 and 5.01 s for the 48-sentence passage. A nonblocking lookup of an unprepared source took 0.006 ms median. In a real host test, the ordinary reply returned after 2.16 s while the queue was occupied. A later request obtained the attributed quote. Closing the last owner cancels unfinished work. The worker heap limit bounds JavaScript heap allocation; process RSS also includes model weights and native memory. [Queue API, options and ownership](../../../scripts/source-preparation.md)

## Reproduce

Run from this directory with the pinned public CoQA development JSON and a sibling toolkit checkout. The optional last argument is the locally prepared set of per-sentence semantic readings. Omit it to include source formalization in turn times. The runner passes only story text and original questions into each conversation. Keep raw texts and replies outside the repository.

```sh
node run.mjs /local/coqa-dev.json baseline /local/goal-to-tool /tmp/baseline-turns.json
node run.mjs /local/coqa-dev.json candidate /local/goal-to-tool /tmp/candidate-turns.json
```

The precomputed baseline and candidate raw turn-file SHA-256 values, which include wall-clock timings, were `cd2083f0aa9579b56b809ca52bbecf12ba848d018090e711aadad788d5528639` and `87ecb27177c0679b6451da59d6aeba688891c01637876cfff914144a9874e58b`. [CoQA evaluation and dataset provenance](../README.md) · [Native evidence contract](https://github.com/ml-circuits-research/goal-to-tool/blob/main/skills/semantic-evidence-search/SUPPORTING-EXCERPTS.md)
