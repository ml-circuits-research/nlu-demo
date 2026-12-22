# Verified directions · constant-v1

[Additional panel](../../../../cases/context/verification). The original benchmark is unchanged. Only confirmed directions and joint abstentions enter the precision and coverage counts. Blocked and unreadable cases remain in the relevant denominators. A neutral estimate is an observation. A blocked answer is never a successful abstention.

Signed precision is right / (right + opposite + unsupported). Per observation also counts neutral estimates in the denominator. Coverage is (right + opposite) / confirmed directions. Unsupported counts signed scores on answers where both readers abstain. Missing includes blocked and rejected turns. Empty is the number of verified noncommittal answers. No call counts committed answers among those for which the policy did not call either observation operation for the requested dimension. [Words](../../word-count/size-0/README.md) is the independent logistic reader on exactly the covered directional cases and then on all confirmed directional cases. It always gives a sign, including on every empty case. It is only a control. [Full counts, references and prediction hashes](report.json).

## At the answer

| Candidate | Length | Total | Excluded | Confirmed | Empty | Right | Opposite | Unsupported | Neutral | Missing | No call | Signed precision | Per observation | Coverage | Words same / all |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [toolVSS-constant-sum](../../constant-v1/visitors/toolVSS-constant-sum.jsonl) | all | 540 | 43 | 497 | 0 | 186 | 189 | 0 | 0 | 122 | 0 | 49.6% | 49.6% | 75.5% | 233 / 314 |
| [toolVSS-constant-sum](../../constant-v1/visitors/toolVSS-constant-sum.jsonl) | short | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [toolVSS-constant-sum](../../constant-v1/visitors/toolVSS-constant-sum.jsonl) | medium | 540 | 43 | 497 | 0 | 186 | 189 | 0 | 0 | 122 | 0 | 49.6% | 49.6% | 75.5% | 233 / 314 |
| [toolVSS-constant-sum](../../constant-v1/visitors/toolVSS-constant-sum.jsonl) | long | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-constant-copied](../../constant-v1/visitors/wireVSS-constant-copied.jsonl) | all | 540 | 43 | 497 | 0 | 176 | 141 | 0 | 0 | 180 | 0 | 55.5% | 55.5% | 63.8% | 203 / 314 |
| [wireVSS-constant-copied](../../constant-v1/visitors/wireVSS-constant-copied.jsonl) | short | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-constant-copied](../../constant-v1/visitors/wireVSS-constant-copied.jsonl) | medium | 540 | 43 | 497 | 0 | 176 | 141 | 0 | 0 | 180 | 0 | 55.5% | 55.5% | 63.8% | 203 / 314 |
| [wireVSS-constant-copied](../../constant-v1/visitors/wireVSS-constant-copied.jsonl) | long | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |

## Stored after five slots

| Candidate | Length | Total | Excluded | Confirmed | Empty | Right | Opposite | Unsupported | Neutral | Missing | No call | Signed precision | Per observation | Coverage | Words same / all |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [toolVSS-constant-sum](../../constant-v1/visitors/toolVSS-constant-sum.jsonl) | all | 540 | 43 | 497 | 0 | 169 | 170 | 0 | 37 | 121 | 0 | 49.9% | 44.9% | 68.2% | 204 / 314 |
| [toolVSS-constant-sum](../../constant-v1/visitors/toolVSS-constant-sum.jsonl) | short | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [toolVSS-constant-sum](../../constant-v1/visitors/toolVSS-constant-sum.jsonl) | medium | 540 | 43 | 497 | 0 | 169 | 170 | 0 | 37 | 121 | 0 | 49.9% | 44.9% | 68.2% | 204 / 314 |
| [toolVSS-constant-sum](../../constant-v1/visitors/toolVSS-constant-sum.jsonl) | long | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-constant-copied](../../constant-v1/visitors/wireVSS-constant-copied.jsonl) | all | 540 | 43 | 497 | 0 | 156 | 129 | 0 | 37 | 175 | 0 | 54.7% | 48.4% | 57.3% | 183 / 314 |
| [wireVSS-constant-copied](../../constant-v1/visitors/wireVSS-constant-copied.jsonl) | short | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-constant-copied](../../constant-v1/visitors/wireVSS-constant-copied.jsonl) | medium | 540 | 43 | 497 | 0 | 156 | 129 | 0 | 37 | 175 | 0 | 54.7% | 48.4% | 57.3% | 183 / 314 |
| [wireVSS-constant-copied](../../constant-v1/visitors/wireVSS-constant-copied.jsonl) | long | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |

The stored view uses the final recorded value on dimensions with a committed original turn. It can include other observations on that dimension from separate answers. The no-call column always refers to the original turn. An unsupported stored value may have come from another turn. Use the first table to measure unsupported calls on the answer itself.
