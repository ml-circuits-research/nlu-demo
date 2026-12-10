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

One country query produced the correct entity and a compound attribute that the store could not resolve. Some numeric continuations had no verified antecedent because the preceding mean request had failed to ground. The corpus also contains missed references to user statements and earlier dialogue. These cases separate failures of the reader, grounding and tool execution for review. [Captured failures](../fails/acceptance-v2.json).

The earlier 25-turn regression suite passed 24/25 with each reader, including 10/11 supported executions, 13/13 abstentions and 1/1 typed clarification. The six-turn prior acceptance suite passed 3/6. One of its saved incoming semantic circuits contained an invalid multiword literal. Retrieving that historical turn produced a validation error. The original fixtures and results are retained.

```sh
node tests/benchmark.mjs --fixtures tests/fixtures/acceptance-v2.json --out /tmp/acceptance.json
```
