# Verified directions · mixed-v1

[Additional panel](../../../../cases/context/verification). The original benchmark is unchanged. Only confirmed directions and joint abstentions enter the precision and coverage counts. Blocked and unreadable cases remain in the relevant denominators. A neutral estimate is an observation. A blocked answer is never a successful abstention.

Signed precision is right / (right + opposite + unsupported). Per observation also counts neutral estimates in the denominator. Coverage is (right + opposite) / confirmed directions. Unsupported counts signed scores on answers where both readers abstain. Missing includes blocked and rejected turns. Empty is the number of verified noncommittal answers. No call counts committed answers among those for which the policy did not call either observation operation for the requested dimension. [Words](../../word-count/size-0/README.md) is the independent logistic reader on exactly the covered directional cases and then on all confirmed directional cases. It always gives a sign, including on every empty case. It is only a control. [Full counts, references and prediction hashes](report.json).

## At the answer

| Candidate | Length | Total | Excluded | Confirmed | Empty | Right | Opposite | Unsupported | Neutral | Missing | No call | Signed precision | Per observation | Coverage | Words same / all |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [toolVSS-masked-sum](../../mixed-v1/visitors/toolVSS-masked-sum.jsonl) | all | 540 | 43 | 497 | 0 | 44 | 41 | 0 | 0 | 412 | 0 | 51.8% | 51.8% | 17.1% | 57 / 314 |
| [toolVSS-masked-sum](../../mixed-v1/visitors/toolVSS-masked-sum.jsonl) | short | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [toolVSS-masked-sum](../../mixed-v1/visitors/toolVSS-masked-sum.jsonl) | medium | 540 | 43 | 497 | 0 | 44 | 41 | 0 | 0 | 412 | 0 | 51.8% | 51.8% | 17.1% | 57 / 314 |
| [toolVSS-masked-sum](../../mixed-v1/visitors/toolVSS-masked-sum.jsonl) | long | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [toolVSS-mixed-sum](../../mixed-v1/visitors/toolVSS-mixed-sum.jsonl) | all | 540 | 43 | 497 | 0 | 50 | 39 | 0 | 0 | 408 | 0 | 56.2% | 56.2% | 17.9% | 61 / 314 |
| [toolVSS-mixed-sum](../../mixed-v1/visitors/toolVSS-mixed-sum.jsonl) | short | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [toolVSS-mixed-sum](../../mixed-v1/visitors/toolVSS-mixed-sum.jsonl) | medium | 540 | 43 | 497 | 0 | 50 | 39 | 0 | 0 | 408 | 0 | 56.2% | 56.2% | 17.9% | 61 / 314 |
| [toolVSS-mixed-sum](../../mixed-v1/visitors/toolVSS-mixed-sum.jsonl) | long | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-masked-copied](../../mixed-v1/visitors/wireVSS-masked-copied.jsonl) | all | 540 | 43 | 497 | 0 | 34 | 25 | 0 | 0 | 438 | 0 | 57.6% | 57.6% | 11.9% | 37 / 314 |
| [wireVSS-masked-copied](../../mixed-v1/visitors/wireVSS-masked-copied.jsonl) | short | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-masked-copied](../../mixed-v1/visitors/wireVSS-masked-copied.jsonl) | medium | 540 | 43 | 497 | 0 | 34 | 25 | 0 | 0 | 438 | 0 | 57.6% | 57.6% | 11.9% | 37 / 314 |
| [wireVSS-masked-copied](../../mixed-v1/visitors/wireVSS-masked-copied.jsonl) | long | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-mixed-copied](../../mixed-v1/visitors/wireVSS-mixed-copied.jsonl) | all | 540 | 43 | 497 | 0 | 36 | 34 | 0 | 0 | 427 | 0 | 51.4% | 51.4% | 14.1% | 47 / 314 |
| [wireVSS-mixed-copied](../../mixed-v1/visitors/wireVSS-mixed-copied.jsonl) | short | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-mixed-copied](../../mixed-v1/visitors/wireVSS-mixed-copied.jsonl) | medium | 540 | 43 | 497 | 0 | 36 | 34 | 0 | 0 | 427 | 0 | 51.4% | 51.4% | 14.1% | 47 / 314 |
| [wireVSS-mixed-copied](../../mixed-v1/visitors/wireVSS-mixed-copied.jsonl) | long | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-mixed-relative](../../mixed-v1/visitors/wireVSS-mixed-relative.jsonl) | all | 540 | 43 | 497 | 0 | 31 | 26 | 0 | 0 | 440 | 0 | 54.4% | 54.4% | 11.5% | 35 / 314 |
| [wireVSS-mixed-relative](../../mixed-v1/visitors/wireVSS-mixed-relative.jsonl) | short | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-mixed-relative](../../mixed-v1/visitors/wireVSS-mixed-relative.jsonl) | medium | 540 | 43 | 497 | 0 | 31 | 26 | 0 | 0 | 440 | 0 | 54.4% | 54.4% | 11.5% | 35 / 314 |
| [wireVSS-mixed-relative](../../mixed-v1/visitors/wireVSS-mixed-relative.jsonl) | long | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-mixed-split](../../mixed-v1/visitors/wireVSS-mixed-split.jsonl) | all | 540 | 43 | 497 | 0 | 23 | 16 | 0 | 0 | 458 | 0 | 59.0% | 59.0% | 7.8% | 28 / 314 |
| [wireVSS-mixed-split](../../mixed-v1/visitors/wireVSS-mixed-split.jsonl) | short | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-mixed-split](../../mixed-v1/visitors/wireVSS-mixed-split.jsonl) | medium | 540 | 43 | 497 | 0 | 23 | 16 | 0 | 0 | 458 | 0 | 59.0% | 59.0% | 7.8% | 28 / 314 |
| [wireVSS-mixed-split](../../mixed-v1/visitors/wireVSS-mixed-split.jsonl) | long | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |

## Stored after five slots

| Candidate | Length | Total | Excluded | Confirmed | Empty | Right | Opposite | Unsupported | Neutral | Missing | No call | Signed precision | Per observation | Coverage | Words same / all |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [toolVSS-masked-sum](../../mixed-v1/visitors/toolVSS-masked-sum.jsonl) | all | 540 | 43 | 497 | 0 | 44 | 41 | 0 | 0 | 412 | 0 | 51.8% | 51.8% | 17.1% | 57 / 314 |
| [toolVSS-masked-sum](../../mixed-v1/visitors/toolVSS-masked-sum.jsonl) | short | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [toolVSS-masked-sum](../../mixed-v1/visitors/toolVSS-masked-sum.jsonl) | medium | 540 | 43 | 497 | 0 | 44 | 41 | 0 | 0 | 412 | 0 | 51.8% | 51.8% | 17.1% | 57 / 314 |
| [toolVSS-masked-sum](../../mixed-v1/visitors/toolVSS-masked-sum.jsonl) | long | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [toolVSS-mixed-sum](../../mixed-v1/visitors/toolVSS-mixed-sum.jsonl) | all | 540 | 43 | 497 | 0 | 50 | 39 | 0 | 0 | 408 | 0 | 56.2% | 56.2% | 17.9% | 61 / 314 |
| [toolVSS-mixed-sum](../../mixed-v1/visitors/toolVSS-mixed-sum.jsonl) | short | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [toolVSS-mixed-sum](../../mixed-v1/visitors/toolVSS-mixed-sum.jsonl) | medium | 540 | 43 | 497 | 0 | 50 | 39 | 0 | 0 | 408 | 0 | 56.2% | 56.2% | 17.9% | 61 / 314 |
| [toolVSS-mixed-sum](../../mixed-v1/visitors/toolVSS-mixed-sum.jsonl) | long | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-masked-copied](../../mixed-v1/visitors/wireVSS-masked-copied.jsonl) | all | 540 | 43 | 497 | 0 | 34 | 25 | 0 | 0 | 438 | 0 | 57.6% | 57.6% | 11.9% | 37 / 314 |
| [wireVSS-masked-copied](../../mixed-v1/visitors/wireVSS-masked-copied.jsonl) | short | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-masked-copied](../../mixed-v1/visitors/wireVSS-masked-copied.jsonl) | medium | 540 | 43 | 497 | 0 | 34 | 25 | 0 | 0 | 438 | 0 | 57.6% | 57.6% | 11.9% | 37 / 314 |
| [wireVSS-masked-copied](../../mixed-v1/visitors/wireVSS-masked-copied.jsonl) | long | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-mixed-copied](../../mixed-v1/visitors/wireVSS-mixed-copied.jsonl) | all | 540 | 43 | 497 | 0 | 36 | 34 | 0 | 0 | 427 | 0 | 51.4% | 51.4% | 14.1% | 47 / 314 |
| [wireVSS-mixed-copied](../../mixed-v1/visitors/wireVSS-mixed-copied.jsonl) | short | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-mixed-copied](../../mixed-v1/visitors/wireVSS-mixed-copied.jsonl) | medium | 540 | 43 | 497 | 0 | 36 | 34 | 0 | 0 | 427 | 0 | 51.4% | 51.4% | 14.1% | 47 / 314 |
| [wireVSS-mixed-copied](../../mixed-v1/visitors/wireVSS-mixed-copied.jsonl) | long | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-mixed-relative](../../mixed-v1/visitors/wireVSS-mixed-relative.jsonl) | all | 540 | 43 | 497 | 0 | 31 | 26 | 0 | 0 | 440 | 0 | 54.4% | 54.4% | 11.5% | 35 / 314 |
| [wireVSS-mixed-relative](../../mixed-v1/visitors/wireVSS-mixed-relative.jsonl) | short | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-mixed-relative](../../mixed-v1/visitors/wireVSS-mixed-relative.jsonl) | medium | 540 | 43 | 497 | 0 | 31 | 26 | 0 | 0 | 440 | 0 | 54.4% | 54.4% | 11.5% | 35 / 314 |
| [wireVSS-mixed-relative](../../mixed-v1/visitors/wireVSS-mixed-relative.jsonl) | long | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-mixed-split](../../mixed-v1/visitors/wireVSS-mixed-split.jsonl) | all | 540 | 43 | 497 | 0 | 23 | 16 | 0 | 0 | 458 | 0 | 59.0% | 59.0% | 7.8% | 28 / 314 |
| [wireVSS-mixed-split](../../mixed-v1/visitors/wireVSS-mixed-split.jsonl) | short | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-mixed-split](../../mixed-v1/visitors/wireVSS-mixed-split.jsonl) | medium | 540 | 43 | 497 | 0 | 23 | 16 | 0 | 0 | 458 | 0 | 59.0% | 59.0% | 7.8% | 28 / 314 |
| [wireVSS-mixed-split](../../mixed-v1/visitors/wireVSS-mixed-split.jsonl) | long | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |

The stored view uses the final recorded value on dimensions with a committed original turn. It can include other observations on that dimension from separate answers. The no-call column always refers to the original turn. An unsupported stored value may have come from another turn. Use the first table to measure unsupported calls on the answer itself.
