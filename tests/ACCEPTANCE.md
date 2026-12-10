# Cross-domain dialogue acceptance

The first run of the frozen v2 set used demo commit `2caf80e` and Node v22.23.2. Both readers received the full sequence of 30 turns, with a fresh workbench session for each of the ten dialogues. The scenarios and scoring expectations were committed at `9e14187` before execution. A solved turn requires the requested tool calls, arguments, checked observations and visible answer.

| First-run outcome per reader | brainVSS | rVSS |
| --- | ---: | ---: |
| All checks passed | 17/30 | 17/30 |
| Supported execution fully correct | 11/22 | 11/22 |
| Requested clarification | 0/2 | 0/2 |
| Correct abstention with zero calls | 6/6 | 6/6 |
| Entire dialogue passed | 3/10 | 3/10 |
| Runtime errors | 0 | 0 |

One country query produced the correct entity and a compound attribute that the store could not resolve. Some numeric continuations had no verified antecedent because the preceding mean request had failed to ground. The corpus also contains missed references to user statements and earlier dialogue. These cases separate failures of the reader, grounding and tool execution for review. [Diagnostic capture](../benchmarks/diagnostics/acceptance-v2.json).

The earlier 25-turn regression suite passed 24/25 with each reader, including 10/11 supported executions, 13/13 abstentions and 1/1 typed clarification. The six-turn prior acceptance suite passed 3/6. One of its saved incoming semantic circuits contained an invalid multiword literal. Retrieving that historical turn produced a validation error. The original fixtures and results are retained.

```sh
node tests/benchmark.mjs --fixtures tests/fixtures/acceptance-v2.json --out /tmp/acceptance.json
```

## Replay after diagnosis

Demo commit `02c2a4b` passed 21/30 v2 turns per reader, including 14/22 executions,
1/2 clarifications and 6/6 abstentions, with five complete dialogues and zero
runtime errors. The regression suite passed 24/25 and the previous six-turn
acceptance suite passed 4/6, with zero runtime errors in either suite.
The new run lets an invalid imported semantic annotation fall back to its
visible user turn. It also resolves reordered compound attribute names through
the knowledge vocabulary, recognizes declared synonyms for aggregate inputs,
and can ask which operation to apply to already supplied numbers.

The v2 failures were inspected between these runs. Treat 21/30 as regression
performance. The independent first-run score remains 17/30. No v2 utterance
was added to the model training set. The remaining misses include references
to conflicting statements, dialogue scope corrections and continuations where
the reader did not preserve all arguments.

## Shipped browser pipeline in Node

The following runs use the final bundled tools and the original checked-in fixtures. The confirmation regression starts from a related question and then verifies that an explicit confirmation returns the archived source and answer.

| Fixture | rVSS turns | brainVSS turns | Fully correct executions (brainVSS) | Runtime errors (brainVSS) |
| --- | ---: | ---: | ---: | ---: |
| Regression | 25/25 | 25/25 | 11/11 | 0 |
| Independent | 4/6 | 4/6 | 3/5 | 0 |
| Acceptance | 23/30 | 23/30 | 15/22 | 0 |
| Confirmation | 2/2 | 2/2 | 1/1 | 0 |

Both readers were also exercised in Chromium through the real module worker. The wider native/portable syntax and goal comparison is recorded in the [reader evaluation](https://github.com/ml-circuits-research/soplang-nlu/blob/main/portableLib/evaluation/RESULTS.md).

## Workspace and contextual evidence release

Release `d1d4335` passed all 30 v2 turns with each reader in Node, including all 22 requested executions, six abstentions and two clarifications. All ten dialogues completed successfully. The suite was available during development. The original independent score was 17/30 per reader. The separate [supplied-passage benchmark](../benchmarks/reading/README.md) measures reading comprehension on external questions.

In Chromium, both readers completed the three-turn Pride and Prejudice exchange. The first turn searched and verified “Jane Austen”. The second recalled the exact source excerpt. A follow-up about “the author” issued a new search and verified “16 December 1775”. An invented book name in the next turn produced a search with no matching named subject and stopped before extraction.

The six-turn independent fixture subsequently scores 5/6 per reader using its frozen tool expectations. The remaining turn, “Summarize those”, returns a correct summary through the new `history.summarize-selection` capability. A separate receipt check confirmed turn IDs 1 and 2, one solved and one unmatched, with provenance from the previous list operation. The frozen rubric requires a fresh two-call history read and summary, so this case receives no credit under that rubric.
