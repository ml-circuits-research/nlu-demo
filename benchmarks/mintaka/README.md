# Complex public questions: Mintaka transfer

Mintaka supplies 20,000 naturally elicited questions, including eight complex
reasoning types and generic questions. Its official test split has 4,000
questions. This experiment selects 25 questions per complexity type, for 225
original English questions. Selection uses SHA-256 of a fixed seed and the
original question ID. It does not inspect the answers, source availability or
whether our reader can interpret a question.
[Dataset, formats, evaluation and CC-BY-4.0 license](https://github.com/amazon-science/mintaka/tree/b6146ffb41562803c45df3c028b4cdad8c09dd4d)

This sample is balanced by complexity, rather than weighted like the full
test split. Each question is a new conversation. Annotated entity IDs,
rewrites and answers are withheld from inference. Sources and public
knowledge packs are identical in both symbolic arms, with network access
disabled during replay.

## Final visible replies

| Reviewed outcome | Indexed graph | Graph with nested-query strategy | GPT-2 XL Q8_0 |
| --- | ---: | ---: | ---: |
| Acceptable | 12 | 12 | 54 |
| Useful partial | 0 | 0 | 2 |
| Plausible wrong | 5 | 5 | 137 |
| Obviously wrong | 0 | 0 | 27 |
| Unanswered | 208 | 208 | 5 |

The whole final reply is judged, including additional factual claims. The
local Qwen4-35B-A3B judge initially counted 10 acceptable graph answers and
59 acceptable GPT-2 answers. Manual review accepted two valid alternative
graph names or IDs, and rejected five GPT-2 replies whose correct initial
answer was followed by false factual claims. Original verdicts and the
reasons and sources for each correction remain in
[review-overrides.json](review-overrides.json). Eight final-answer batches
per arm contained 30 questions or fewer; all three calibration controls
passed in every batch. Grades remain estimates, not human gold labels.

The nested-query arm changed just one final reply and one citation list.
It resolved a named country but did not establish the requested ordinal
president or spouse. This is concrete progress in the trace, not a useful
answer to the question, so it remains unanswered. The other 224 final
replies and source lists were identical. We reused their verdicts instead
of judging the same text again.

The symbolic arms completed all 225 turns without an exception. Both made
calls on 136 turns. The graph arm cited sources on 17 turns, and the nested
arm on 18. Mean elapsed Node time was 1.75 seconds per turn for each arm
under concurrent execution. The direct-ID composition component result of
240/240 does not transfer into broad complex English question answering.

[All final replies](final-replies.jsonl) retain the original questions,
reference mentions and source receipts outside runtime knowledge.

## Official text metrics

The unchanged upstream `evaluate/evaluate.py` at the pinned revision was
run on these 225 original records and complete visible reply strings.

| Official metric on this subset | Indexed graph | Nested-query strategy | GPT-2 XL |
| --- | ---: | ---: | ---: |
| Text Exact Match | 5.78% | 5.78% | 14.22% |
| Text F1 | 5.17% | 5.17% | 9.47% |
| Text Hits@1 | 5.78% | 5.78% | 14.22% |

Upstream text Exact Match uses normalized token containment, not whole-reply
equality. Four graph credits came from unresolved replies mentioning a
possible source title; one contained the wrong game sequel. Conversely,
the official reference formatter converts boolean answers to True/False,
which can miss a semantically correct Yes/No reply. The final-answer rubric
and official metrics are therefore reported separately. These are subset
measurements, not full-test leaderboard scores or a general model ranking.

## Main gaps

All 25 yes/no questions made zero tool calls. The source-property adapters
mainly recognize scalar property ownership, whereas many questions ask for
truth, temporal conditions, comparisons, ranked results or constrained sets.
Some original circuits retain those participants and conditions, yet have
no compatible request mapping. A larger fact source alone cannot repair
that interface.

The 130 legacy factual lookups usually attempted a catalog and passage
search. They produced only 16 cited answers; one additional cited answer
came through a native graph property goal. Source retrieval, proposition
verification and final-answer presentation remain distinct bottlenecks.
A source title or overlapping name does not establish the requested fact.

An independent local reading audit estimated 169 adequate, 39 partial and
17 wrong original readings. It classified 56 of the 89 turns without calls
as adequate. Its three reading controls passed in all nine batches. These
are advisory model judgments: manual review found overdiagnosis in some
cases, and its coarse operation-family labels are not used as measurements.
Six unambiguous severe title/role errors were replayed separately and
preserved in the [failure inventory](../../fails/mintaka-role-and-title-loss.json).
The audit does not turn a well-formed circuit into proof of correct meaning.

Prioritize a general source-evidence capability for full semantic query
circuits, concrete sourced partial replies when proof remains open, and
compatible tools for actual comparison and set obligations. Candidate
relevance must not establish truth. Evaluate proposed changes here, then
on a second disjoint question sample before enabling them by default.

## Frozen implementation and reproduction

The symbolic runs used demo `75b8353` and toolkit `f834442`, with the
packaged NLU at `ed585ec`. The nested arm enabled `graphRelationalQueries`;
both enabled the full graph source and tolerant interpretation. The graph
pack came from the complete raw Wikidata5M graph and alias releases, not
Mintaka annotations. Its historical snapshot has no statement qualifiers
or literal values. Questions and reference time-sensitive facts belong to
the benchmark release; no current-date factual accuracy is implied.

GPT-2 XL used the previously pinned model and llama.cpp runtime from the
[matched protocol](../coqa/gpt2-round10/PROTOCOL.md), four 1,024-token slots,
greedy Q/A decoding and a 48-token output cap. Thirteen outputs reached
that cap. No external model API was used.

Download the complete test source from the URL recorded in
[selection.json](selection.json), then run from the demo checkout:

```sh
python3 benchmarks/mintaka/panel.py sample TEST_JSON OUT
SOP_WIKIDATA5M_SQLITE=GRAPH_SQLITE node benchmarks/receipt-continuation/run.mjs OUT/input.json HOST TOOLKIT OUT/graph.json 3 tolerant graph
SOP_WIKIDATA5M_SQLITE=GRAPH_SQLITE node benchmarks/receipt-continuation/run.mjs OUT/input.json HOST TOOLKIT OUT/nested.json 3 tolerant graph-nested
node benchmarks/convquestions/gpt2.mjs OUT/input.json OUT/gpt2.json LOCAL_GPT2_PORT
python3 benchmarks/mintaka/panel.py prepare OUT OUT/graph.json OUT/graph-judge.json
node benchmarks/coqa/judge.mjs --partial --batch-turns 30 --source OUT/source-judge.json --predictions OUT/graph-judge.json --output OUT/graph-graded.json
```

Use `--seed` and `--exclude-panel OUT/input.json` to select a disjoint next
sample. The optional `semantic-audit.mjs` calls a local judge for diagnosis
of the original circuits; it does not score final answers or feed inference.
Its successful batches are checkpointed beside its output for resumption.
Keep downloaded sources, annotations, generated runs and judge batches
outside runtime assets and model training.

Dataset citation: Priyanka Sen, Alham Fikri Aji and Amir Saffari, *Mintaka: A
Complex, Natural, and Multilingual Dataset for End-to-End Question
Answering*, COLING 2022. Dataset questions and annotations in the review
artifacts are distributed under the upstream CC-BY-4.0 license.
