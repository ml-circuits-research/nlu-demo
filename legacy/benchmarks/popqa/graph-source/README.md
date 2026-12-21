# Full graph source on independent public questions

The panel has 240 original PopQA questions, 15 per relation. Its subjects
are disjoint from the earlier 240-question review. Both Node arms use native
catalog mode and the same frozen code and source assets. The treatment adds
the complete local Wikidata5M graph. GPT-2 XL Q8_0 receives the same English
questions, greedy decoding, a 48-token cap and a newline stop.
[Dataset and original comparison](../README.md)

| Final reply | Node native | Node with graph | GPT-2 XL |
| --- | ---: | ---: | ---: |
| Acceptable | 22 | 57 | 37 |
| Useful partial | 0 | 0 | 4 |
| Plausible wrong | 14 | 11 | 128 |
| Obviously wrong | 1 | 0 | 18 |
| Unanswered | 203 | 172 | 53 |
| Uncertain | 0 | 0 | 0 |
| Case-insensitive reference alias in reply | 24 | 42 | 42 |

After manual review the graph added 40 acceptable replies and lost five. Four acceptable replies
became unanswered and one became plausibly wrong. Tool runs completed
without runtime errors. Final citations appeared in 33 baseline replies and
68 graph replies. The graph was called on 156 questions.
[Paired visible replies and source identities](final-replies.jsonl)

The local Qwen4-35B-A3B judge graded final meaning in batches of 30 with
three calibration controls per batch. It graded all baseline replies and
only the 125 changed graph replies, reusing verdicts for 115 byte-identical
standalone answers. All calibration controls passed. GPT-2 used eight separate
batches. Reference aliases were confined to grading.

The raw graph-arm judge total was 58 acceptable. Manual review corrected
one false acceptance to plausibly wrong. The request named Amenhotep I,
the semantic reading retained only Amenhotep, and the graph answered about
Akhenaten and Tiye. Those are different people. This is a reader error
followed by a source-backed response to that reading, and an end-to-end
failure. [Requested person](https://www.wikidata.org/wiki/Q157966),
[resolved person](https://www.wikidata.org/wiki/Q81794),
[requested mother](https://www.wikidata.org/wiki/Q239626),
[returned mother](https://www.wikidata.org/wiki/Q152230)

This single-turn source-lookup panel measures a narrow factual capability.
The graph supplies evidence unavailable to the closed-book GPT-2 arm.
The meaning verdict and alias metric also differ. The graph preserves
historical Q/P/Q statements and can display noisy, foreign-language or
colloquial aliases. Such labels require separate quality work. The judge
can also err. These results leave dialogue fluency, general reasoning and
GPT-3 equivalence unproven.

## Reproduction

Use the earlier sample's reference sidecar only to exclude subjects.
The sampler keeps references outside inference input.

Generate a new panel with the shared sampler, seed 2510272, 15 per relation,
the earlier reference file as the exclusion, and partition
popqa-graph-disjoint-v1. Run the shared Node worker in native and graph modes.
Graph mode reads its path from SOP_WIKIDATA5M_SQLITE.

The frozen runtime source is based on demo 13140f2 and toolkit 5930980,
with the subsequently committed graph addition. The independent snapshot
manifest records the exact source bytes. Assessment preceded the later
structured-provider adapters. Cosmetic clarification labels were improved
after the snapshot. Preserve final answer text independently of descriptions,
timings and tool traces.
