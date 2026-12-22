# Verified directions · lexical-v1

[Additional panel](../../../../cases/context/verification). The original benchmark is unchanged. Only confirmed directions and joint abstentions enter the precision and coverage counts. Blocked and unreadable cases remain in the relevant denominators. A neutral estimate is an observation. A blocked answer is never a successful abstention.

Signed precision is right / (right + opposite + unsupported). Per observation also counts neutral estimates in the denominator. Coverage is (right + opposite) / confirmed directions. Unsupported counts signed scores on answers where both readers abstain. Missing includes blocked and rejected turns. Empty is the number of verified noncommittal answers. No call counts committed answers among those for which the policy did not call either observation operation for the requested dimension. [Words](../../word-count/size-0/README.md) is the independent logistic reader on exactly the covered directional cases and then on all confirmed directional cases. It always gives a sign, including on every empty case. It is only a control. [Full counts, references and prediction hashes](report.json).

## At the answer

| Candidate | Length | Total | Excluded | Confirmed | Empty | Right | Opposite | Unsupported | Neutral | Missing | No call | Signed precision | Per observation | Coverage | Words same / all |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [toolVSS-categories](../../lexical-v1/visitors/toolVSS-categories.jsonl) | all | 540 | 43 | 497 | 0 | 29 | 11 | 0 | 0 | 457 | 0 | 72.5% | 72.5% | 8.0% | 28 / 314 |
| [toolVSS-categories](../../lexical-v1/visitors/toolVSS-categories.jsonl) | short | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [toolVSS-categories](../../lexical-v1/visitors/toolVSS-categories.jsonl) | medium | 540 | 43 | 497 | 0 | 29 | 11 | 0 | 0 | 457 | 0 | 72.5% | 72.5% | 8.0% | 28 / 314 |
| [toolVSS-categories](../../lexical-v1/visitors/toolVSS-categories.jsonl) | long | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [toolVSS-copy](../../lexical-v1/visitors/toolVSS-copy.jsonl) | all | 540 | 43 | 497 | 0 | 24 | 7 | 0 | 0 | 466 | 0 | 77.4% | 77.4% | 6.2% | 22 / 314 |
| [toolVSS-copy](../../lexical-v1/visitors/toolVSS-copy.jsonl) | short | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [toolVSS-copy](../../lexical-v1/visitors/toolVSS-copy.jsonl) | medium | 540 | 43 | 497 | 0 | 24 | 7 | 0 | 0 | 466 | 0 | 77.4% | 77.4% | 6.2% | 22 / 314 |
| [toolVSS-copy](../../lexical-v1/visitors/toolVSS-copy.jsonl) | long | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [toolVSS-frozen](../../lexical-v1/visitors/toolVSS-frozen.jsonl) | all | 540 | 43 | 497 | 0 | 12 | 7 | 0 | 0 | 478 | 0 | 63.2% | 63.2% | 3.8% | 14 / 314 |
| [toolVSS-frozen](../../lexical-v1/visitors/toolVSS-frozen.jsonl) | short | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [toolVSS-frozen](../../lexical-v1/visitors/toolVSS-frozen.jsonl) | medium | 540 | 43 | 497 | 0 | 12 | 7 | 0 | 0 | 478 | 0 | 63.2% | 63.2% | 3.8% | 14 / 314 |
| [toolVSS-frozen](../../lexical-v1/visitors/toolVSS-frozen.jsonl) | long | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-categories](../../lexical-v1/visitors/wireVSS-categories.jsonl) | all | 540 | 43 | 497 | 0 | 94 | 68 | 0 | 0 | 335 | 0 | 58.0% | 58.0% | 32.6% | 107 / 314 |
| [wireVSS-categories](../../lexical-v1/visitors/wireVSS-categories.jsonl) | short | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-categories](../../lexical-v1/visitors/wireVSS-categories.jsonl) | medium | 540 | 43 | 497 | 0 | 94 | 68 | 0 | 0 | 335 | 0 | 58.0% | 58.0% | 32.6% | 107 / 314 |
| [wireVSS-categories](../../lexical-v1/visitors/wireVSS-categories.jsonl) | long | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-copy](../../lexical-v1/visitors/wireVSS-copy.jsonl) | all | 540 | 43 | 497 | 0 | 210 | 162 | 0 | 0 | 125 | 0 | 56.5% | 56.5% | 74.8% | 236 / 314 |
| [wireVSS-copy](../../lexical-v1/visitors/wireVSS-copy.jsonl) | short | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-copy](../../lexical-v1/visitors/wireVSS-copy.jsonl) | medium | 540 | 43 | 497 | 0 | 210 | 162 | 0 | 0 | 125 | 0 | 56.5% | 56.5% | 74.8% | 236 / 314 |
| [wireVSS-copy](../../lexical-v1/visitors/wireVSS-copy.jsonl) | long | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-frozen](../../lexical-v1/visitors/wireVSS-frozen.jsonl) | all | 540 | 43 | 497 | 0 | 199 | 144 | 0 | 0 | 154 | 0 | 58.0% | 58.0% | 69.0% | 217 / 314 |
| [wireVSS-frozen](../../lexical-v1/visitors/wireVSS-frozen.jsonl) | short | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-frozen](../../lexical-v1/visitors/wireVSS-frozen.jsonl) | medium | 540 | 43 | 497 | 0 | 199 | 144 | 0 | 0 | 154 | 0 | 58.0% | 58.0% | 69.0% | 217 / 314 |
| [wireVSS-frozen](../../lexical-v1/visitors/wireVSS-frozen.jsonl) | long | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |

## Stored after five slots

| Candidate | Length | Total | Excluded | Confirmed | Empty | Right | Opposite | Unsupported | Neutral | Missing | No call | Signed precision | Per observation | Coverage | Words same / all |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [toolVSS-categories](../../lexical-v1/visitors/toolVSS-categories.jsonl) | all | 540 | 43 | 497 | 0 | 37 | 19 | 0 | 0 | 441 | 0 | 66.1% | 66.1% | 11.3% | 36 / 314 |
| [toolVSS-categories](../../lexical-v1/visitors/toolVSS-categories.jsonl) | short | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [toolVSS-categories](../../lexical-v1/visitors/toolVSS-categories.jsonl) | medium | 540 | 43 | 497 | 0 | 37 | 19 | 0 | 0 | 441 | 0 | 66.1% | 66.1% | 11.3% | 36 / 314 |
| [toolVSS-categories](../../lexical-v1/visitors/toolVSS-categories.jsonl) | long | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [toolVSS-copy](../../lexical-v1/visitors/toolVSS-copy.jsonl) | all | 540 | 43 | 497 | 0 | 32 | 13 | 0 | 0 | 452 | 0 | 71.1% | 71.1% | 9.1% | 29 / 314 |
| [toolVSS-copy](../../lexical-v1/visitors/toolVSS-copy.jsonl) | short | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [toolVSS-copy](../../lexical-v1/visitors/toolVSS-copy.jsonl) | medium | 540 | 43 | 497 | 0 | 32 | 13 | 0 | 0 | 452 | 0 | 71.1% | 71.1% | 9.1% | 29 / 314 |
| [toolVSS-copy](../../lexical-v1/visitors/toolVSS-copy.jsonl) | long | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [toolVSS-frozen](../../lexical-v1/visitors/toolVSS-frozen.jsonl) | all | 540 | 43 | 497 | 0 | 19 | 11 | 0 | 0 | 467 | 0 | 63.3% | 63.3% | 6.0% | 20 / 314 |
| [toolVSS-frozen](../../lexical-v1/visitors/toolVSS-frozen.jsonl) | short | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [toolVSS-frozen](../../lexical-v1/visitors/toolVSS-frozen.jsonl) | medium | 540 | 43 | 497 | 0 | 19 | 11 | 0 | 0 | 467 | 0 | 63.3% | 63.3% | 6.0% | 20 / 314 |
| [toolVSS-frozen](../../lexical-v1/visitors/toolVSS-frozen.jsonl) | long | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-categories](../../lexical-v1/visitors/wireVSS-categories.jsonl) | all | 540 | 43 | 497 | 0 | 101 | 80 | 0 | 0 | 316 | 0 | 55.8% | 55.8% | 36.4% | 118 / 314 |
| [wireVSS-categories](../../lexical-v1/visitors/wireVSS-categories.jsonl) | short | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-categories](../../lexical-v1/visitors/wireVSS-categories.jsonl) | medium | 540 | 43 | 497 | 0 | 101 | 80 | 0 | 0 | 316 | 0 | 55.8% | 55.8% | 36.4% | 118 / 314 |
| [wireVSS-categories](../../lexical-v1/visitors/wireVSS-categories.jsonl) | long | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-copy](../../lexical-v1/visitors/wireVSS-copy.jsonl) | all | 540 | 43 | 497 | 0 | 217 | 176 | 0 | 0 | 104 | 0 | 55.2% | 55.2% | 79.1% | 248 / 314 |
| [wireVSS-copy](../../lexical-v1/visitors/wireVSS-copy.jsonl) | short | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-copy](../../lexical-v1/visitors/wireVSS-copy.jsonl) | medium | 540 | 43 | 497 | 0 | 217 | 176 | 0 | 0 | 104 | 0 | 55.2% | 55.2% | 79.1% | 248 / 314 |
| [wireVSS-copy](../../lexical-v1/visitors/wireVSS-copy.jsonl) | long | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-frozen](../../lexical-v1/visitors/wireVSS-frozen.jsonl) | all | 540 | 43 | 497 | 0 | 208 | 162 | 0 | 0 | 127 | 0 | 56.2% | 56.2% | 74.4% | 238 / 314 |
| [wireVSS-frozen](../../lexical-v1/visitors/wireVSS-frozen.jsonl) | short | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-frozen](../../lexical-v1/visitors/wireVSS-frozen.jsonl) | medium | 540 | 43 | 497 | 0 | 208 | 162 | 0 | 0 | 127 | 0 | 56.2% | 56.2% | 74.4% | 238 / 314 |
| [wireVSS-frozen](../../lexical-v1/visitors/wireVSS-frozen.jsonl) | long | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |

The stored view uses the final recorded value on dimensions with a committed original turn. It can include other observations on that dimension from separate answers. The no-call column always refers to the original turn. An unsupported stored value may have come from another turn. Use the first table to measure unsupported calls on the answer itself.
