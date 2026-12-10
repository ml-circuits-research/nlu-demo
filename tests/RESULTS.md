# Dialogue benchmark after the first integration

Node v22.23.2 ran the shipped workbench pipeline with the same frozen inputs
and checks as the [initial run](BASELINE.md). Both readers produced the
same scores.

| Metric per reader | Initial | Integrated |
| --- | ---: | ---: |
| All checks passed on supported execution turns | 2/11 | 6/11 |
| Correct tool grounding on supported execution turns | 4/11 | 7/11 |
| Correct ordered calls and checked arguments | 3/11 | 6/11 |
| Correct structured observation on supported execution turns | 2/11 | 6/11 |
| Correct visible answer on supported execution turns | 2/11 | 6/11 |
| Correct explicit abstention on unsupported turns | 13/13 | 13/13 |
| Correct typed clarification | 0/1 | 0/1 |
| Runtime failures | 0 | 0 |
| Entire dialogues passed | 8/12 | 9/12 |

The integrated build handles more workspace queries and retains prior
workbench turns for history summaries. The result reflects all changes
between the matching build fingerprints, including the dialogue projection
and host history, so the table does not isolate an individual change.
Average operands and the later reference to the same calculation are
still lost before a matching tool can run.

The [independent acceptance set](fixtures/dialogue-independent.json) was
released after the dialogue rules were committed. Each reader passed
2 of 6 turns. The unresolved-question follow-up returned the one open
record, and the unsupported garden scope stopped at grounding without a
call. The expected local saved-fact lookup, archived-turn list, reference
to those turns, and explicit correction to this chat each stopped at
grounding. There were zero runtime failures and zero unintended calls.
The [failure corpus](../fails/dialogue.json) preserves syntax, semantic
circuits, context and expected intents for the missed cases.

A Chromium 154.0.8037.92 smoke completed both positive browser-worker
turns using the integrated build.

## Build fingerprints

Pipeline SHA-256 `4d0ce0f7f3199abe83bd3a49ebc4ff623f0d19e77a4864e1f120943dfe911a00`.

| Component | Build revision |
| --- | --- |
| symbolic-spell | `253b3dcb70da700c711a6c48080d6c67355d09b0` |
| soplang-nlu | `04366fde2bbc22f5052ed6d5261addd717236817` |
| goal-to-tool | `563e790e4f9b98c7e0f16cbef1acd341d0e0b992` |
