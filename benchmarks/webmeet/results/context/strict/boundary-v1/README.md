# Verified directions · boundary-v1

[Additional panel](../../../../cases/context/verification). The original benchmark is unchanged. Only confirmed directions and joint abstentions enter the precision and coverage counts. Blocked and unreadable cases remain in the relevant denominators. A neutral estimate is an observation. A blocked answer is never a successful abstention.

Signed precision is right / (right + opposite + unsupported). Per observation also counts neutral estimates in the denominator. Coverage is (right + opposite) / confirmed directions. Unsupported counts signed scores on answers where both readers abstain. Missing includes blocked and rejected turns. Empty is the number of verified noncommittal answers. No call counts committed answers among those for which the policy did not call either observation operation for the requested dimension. [Words](../../word-count/size-8/README.md) is the independent logistic reader on exactly the covered directional cases and then on all confirmed directional cases. It always gives a sign, including on every empty case. It is only a control. [Full counts, references and prediction hashes](report.json).

## At the answer

| Candidate | Length | Total | Excluded | Confirmed | Empty | Right | Opposite | Unsupported | Neutral | Missing | No call | Signed precision | Per observation | Coverage | Words same / all |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [toolVSS-batch8-sum](../../boundary-v1/visitors/toolVSS-batch8-sum.jsonl) | all | 540 | 43 | 497 | 0 | 255 | 222 | 0 | 0 | 20 | 0 | 53.5% | 53.5% | 96.0% | 284 / 298 |
| [toolVSS-batch8-sum](../../boundary-v1/visitors/toolVSS-batch8-sum.jsonl) | short | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [toolVSS-batch8-sum](../../boundary-v1/visitors/toolVSS-batch8-sum.jsonl) | medium | 540 | 43 | 497 | 0 | 255 | 222 | 0 | 0 | 20 | 0 | 53.5% | 53.5% | 96.0% | 284 / 298 |
| [toolVSS-batch8-sum](../../boundary-v1/visitors/toolVSS-batch8-sum.jsonl) | long | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [toolVSS-both8-sum](../../boundary-v1/visitors/toolVSS-both8-sum.jsonl) | all | 540 | 43 | 497 | 0 | 252 | 225 | 0 | 0 | 20 | 0 | 52.8% | 52.8% | 96.0% | 284 / 298 |
| [toolVSS-both8-sum](../../boundary-v1/visitors/toolVSS-both8-sum.jsonl) | short | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [toolVSS-both8-sum](../../boundary-v1/visitors/toolVSS-both8-sum.jsonl) | medium | 540 | 43 | 497 | 0 | 252 | 225 | 0 | 0 | 20 | 0 | 52.8% | 52.8% | 96.0% | 284 / 298 |
| [toolVSS-both8-sum](../../boundary-v1/visitors/toolVSS-both8-sum.jsonl) | long | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [toolVSS-unused8-sum](../../boundary-v1/visitors/toolVSS-unused8-sum.jsonl) | all | 540 | 43 | 497 | 0 | 243 | 227 | 0 | 0 | 27 | 0 | 51.7% | 51.7% | 94.6% | 280 / 298 |
| [toolVSS-unused8-sum](../../boundary-v1/visitors/toolVSS-unused8-sum.jsonl) | short | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [toolVSS-unused8-sum](../../boundary-v1/visitors/toolVSS-unused8-sum.jsonl) | medium | 540 | 43 | 497 | 0 | 243 | 227 | 0 | 0 | 27 | 0 | 51.7% | 51.7% | 94.6% | 280 / 298 |
| [toolVSS-unused8-sum](../../boundary-v1/visitors/toolVSS-unused8-sum.jsonl) | long | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-batch8-copied](../../boundary-v1/visitors/wireVSS-batch8-copied.jsonl) | all | 540 | 43 | 497 | 0 | 91 | 100 | 0 | 0 | 306 | 0 | 47.6% | 47.6% | 38.4% | 106 / 298 |
| [wireVSS-batch8-copied](../../boundary-v1/visitors/wireVSS-batch8-copied.jsonl) | short | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-batch8-copied](../../boundary-v1/visitors/wireVSS-batch8-copied.jsonl) | medium | 540 | 43 | 497 | 0 | 91 | 100 | 0 | 0 | 306 | 0 | 47.6% | 47.6% | 38.4% | 106 / 298 |
| [wireVSS-batch8-copied](../../boundary-v1/visitors/wireVSS-batch8-copied.jsonl) | long | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-both8-copied](../../boundary-v1/visitors/wireVSS-both8-copied.jsonl) | all | 540 | 43 | 497 | 0 | 134 | 140 | 0 | 0 | 223 | 0 | 48.9% | 48.9% | 55.1% | 157 / 298 |
| [wireVSS-both8-copied](../../boundary-v1/visitors/wireVSS-both8-copied.jsonl) | short | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-both8-copied](../../boundary-v1/visitors/wireVSS-both8-copied.jsonl) | medium | 540 | 43 | 497 | 0 | 134 | 140 | 0 | 0 | 223 | 0 | 48.9% | 48.9% | 55.1% | 157 / 298 |
| [wireVSS-both8-copied](../../boundary-v1/visitors/wireVSS-both8-copied.jsonl) | long | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-unused8-copied](../../boundary-v1/visitors/wireVSS-unused8-copied.jsonl) | all | 540 | 43 | 497 | 0 | 69 | 52 | 0 | 0 | 376 | 0 | 57.0% | 57.0% | 24.3% | 68 / 298 |
| [wireVSS-unused8-copied](../../boundary-v1/visitors/wireVSS-unused8-copied.jsonl) | short | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-unused8-copied](../../boundary-v1/visitors/wireVSS-unused8-copied.jsonl) | medium | 540 | 43 | 497 | 0 | 69 | 52 | 0 | 0 | 376 | 0 | 57.0% | 57.0% | 24.3% | 68 / 298 |
| [wireVSS-unused8-copied](../../boundary-v1/visitors/wireVSS-unused8-copied.jsonl) | long | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |

## Stored after five slots

| Candidate | Length | Total | Excluded | Confirmed | Empty | Right | Opposite | Unsupported | Neutral | Missing | No call | Signed precision | Per observation | Coverage | Words same / all |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [toolVSS-batch8-sum](../../boundary-v1/visitors/toolVSS-batch8-sum.jsonl) | all | 540 | 43 | 497 | 0 | 187 | 161 | 0 | 131 | 18 | 0 | 53.7% | 39.0% | 70.0% | 212 / 298 |
| [toolVSS-batch8-sum](../../boundary-v1/visitors/toolVSS-batch8-sum.jsonl) | short | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [toolVSS-batch8-sum](../../boundary-v1/visitors/toolVSS-batch8-sum.jsonl) | medium | 540 | 43 | 497 | 0 | 187 | 161 | 0 | 131 | 18 | 0 | 53.7% | 39.0% | 70.0% | 212 / 298 |
| [toolVSS-batch8-sum](../../boundary-v1/visitors/toolVSS-batch8-sum.jsonl) | long | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [toolVSS-both8-sum](../../boundary-v1/visitors/toolVSS-both8-sum.jsonl) | all | 540 | 43 | 497 | 0 | 190 | 165 | 0 | 124 | 18 | 0 | 53.5% | 39.7% | 71.4% | 216 / 298 |
| [toolVSS-both8-sum](../../boundary-v1/visitors/toolVSS-both8-sum.jsonl) | short | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [toolVSS-both8-sum](../../boundary-v1/visitors/toolVSS-both8-sum.jsonl) | medium | 540 | 43 | 497 | 0 | 190 | 165 | 0 | 124 | 18 | 0 | 53.5% | 39.7% | 71.4% | 216 / 298 |
| [toolVSS-both8-sum](../../boundary-v1/visitors/toolVSS-both8-sum.jsonl) | long | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [toolVSS-unused8-sum](../../boundary-v1/visitors/toolVSS-unused8-sum.jsonl) | all | 540 | 43 | 497 | 0 | 235 | 213 | 0 | 26 | 23 | 0 | 52.5% | 49.6% | 90.1% | 268 / 298 |
| [toolVSS-unused8-sum](../../boundary-v1/visitors/toolVSS-unused8-sum.jsonl) | short | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [toolVSS-unused8-sum](../../boundary-v1/visitors/toolVSS-unused8-sum.jsonl) | medium | 540 | 43 | 497 | 0 | 235 | 213 | 0 | 26 | 23 | 0 | 52.5% | 49.6% | 90.1% | 268 / 298 |
| [toolVSS-unused8-sum](../../boundary-v1/visitors/toolVSS-unused8-sum.jsonl) | long | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-batch8-copied](../../boundary-v1/visitors/wireVSS-batch8-copied.jsonl) | all | 540 | 43 | 497 | 0 | 85 | 92 | 0 | 15 | 305 | 0 | 48.0% | 44.3% | 35.6% | 96 / 298 |
| [wireVSS-batch8-copied](../../boundary-v1/visitors/wireVSS-batch8-copied.jsonl) | short | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-batch8-copied](../../boundary-v1/visitors/wireVSS-batch8-copied.jsonl) | medium | 540 | 43 | 497 | 0 | 85 | 92 | 0 | 15 | 305 | 0 | 48.0% | 44.3% | 35.6% | 96 / 298 |
| [wireVSS-batch8-copied](../../boundary-v1/visitors/wireVSS-batch8-copied.jsonl) | long | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-both8-copied](../../boundary-v1/visitors/wireVSS-both8-copied.jsonl) | all | 540 | 43 | 497 | 0 | 126 | 133 | 0 | 17 | 221 | 0 | 48.6% | 45.7% | 52.1% | 149 / 298 |
| [wireVSS-both8-copied](../../boundary-v1/visitors/wireVSS-both8-copied.jsonl) | short | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-both8-copied](../../boundary-v1/visitors/wireVSS-both8-copied.jsonl) | medium | 540 | 43 | 497 | 0 | 126 | 133 | 0 | 17 | 221 | 0 | 48.6% | 45.7% | 52.1% | 149 / 298 |
| [wireVSS-both8-copied](../../boundary-v1/visitors/wireVSS-both8-copied.jsonl) | long | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-unused8-copied](../../boundary-v1/visitors/wireVSS-unused8-copied.jsonl) | all | 540 | 43 | 497 | 0 | 62 | 50 | 0 | 9 | 376 | 0 | 55.4% | 51.2% | 22.5% | 63 / 298 |
| [wireVSS-unused8-copied](../../boundary-v1/visitors/wireVSS-unused8-copied.jsonl) | short | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-unused8-copied](../../boundary-v1/visitors/wireVSS-unused8-copied.jsonl) | medium | 540 | 43 | 497 | 0 | 62 | 50 | 0 | 9 | 376 | 0 | 55.4% | 51.2% | 22.5% | 63 / 298 |
| [wireVSS-unused8-copied](../../boundary-v1/visitors/wireVSS-unused8-copied.jsonl) | long | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |

The stored view uses the final recorded value on dimensions with a committed original turn. It can include other observations on that dimension from separate answers. The no-call column always refers to the original turn. An unsupported stored value may have come from another turn. Use the first table to measure unsupported calls on the answer itself.
