# Verified directions · refit-v1

[Additional panel](../../../../cases/context/verification). The original benchmark is unchanged. Only confirmed directions and joint abstentions enter the precision and coverage counts. Blocked and unreadable cases remain in the relevant denominators. A neutral estimate is an observation. A blocked answer is never a successful abstention.

Signed precision is right / (right + opposite + unsupported). Per observation also counts neutral estimates in the denominator. Coverage is (right + opposite) / confirmed directions. Unsupported counts signed scores on answers where both readers abstain. Missing includes blocked and rejected turns. Empty is the number of verified noncommittal answers. No call counts committed answers among those for which the policy did not call either observation operation for the requested dimension. [Words](../../word-count/size-16/README.md) is the independent logistic reader on exactly the covered directional cases and then on all confirmed directional cases. It always gives a sign, including on every empty case. It is only a control. [Full counts, references and prediction hashes](report.json).

## At the answer

| Candidate | Length | Total | Excluded | Confirmed | Empty | Right | Opposite | Unsupported | Neutral | Missing | No call | Signed precision | Per observation | Coverage | Words same / all |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [toolVSS-refit16-sum](../../refit-v1/visitors/toolVSS-refit16-sum.jsonl) | all | 540 | 43 | 497 | 0 | 276 | 183 | 0 | 0 | 38 | 0 | 60.1% | 60.1% | 92.4% | 289 / 313 |
| [toolVSS-refit16-sum](../../refit-v1/visitors/toolVSS-refit16-sum.jsonl) | short | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [toolVSS-refit16-sum](../../refit-v1/visitors/toolVSS-refit16-sum.jsonl) | medium | 540 | 43 | 497 | 0 | 276 | 183 | 0 | 0 | 38 | 0 | 60.1% | 60.1% | 92.4% | 289 / 313 |
| [toolVSS-refit16-sum](../../refit-v1/visitors/toolVSS-refit16-sum.jsonl) | long | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-refit16-copied](../../refit-v1/visitors/wireVSS-refit16-copied.jsonl) | all | 540 | 43 | 497 | 0 | 251 | 134 | 0 | 0 | 112 | 0 | 65.2% | 65.2% | 77.5% | 238 / 313 |
| [wireVSS-refit16-copied](../../refit-v1/visitors/wireVSS-refit16-copied.jsonl) | short | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-refit16-copied](../../refit-v1/visitors/wireVSS-refit16-copied.jsonl) | medium | 540 | 43 | 497 | 0 | 251 | 134 | 0 | 0 | 112 | 0 | 65.2% | 65.2% | 77.5% | 238 / 313 |
| [wireVSS-refit16-copied](../../refit-v1/visitors/wireVSS-refit16-copied.jsonl) | long | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |

## Stored after five slots

| Candidate | Length | Total | Excluded | Confirmed | Empty | Right | Opposite | Unsupported | Neutral | Missing | No call | Signed precision | Per observation | Coverage | Words same / all |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [toolVSS-refit16-sum](../../refit-v1/visitors/toolVSS-refit16-sum.jsonl) | all | 540 | 43 | 497 | 0 | 267 | 176 | 0 | 16 | 38 | 0 | 60.3% | 58.2% | 89.1% | 279 / 313 |
| [toolVSS-refit16-sum](../../refit-v1/visitors/toolVSS-refit16-sum.jsonl) | short | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [toolVSS-refit16-sum](../../refit-v1/visitors/toolVSS-refit16-sum.jsonl) | medium | 540 | 43 | 497 | 0 | 267 | 176 | 0 | 16 | 38 | 0 | 60.3% | 58.2% | 89.1% | 279 / 313 |
| [toolVSS-refit16-sum](../../refit-v1/visitors/toolVSS-refit16-sum.jsonl) | long | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-refit16-copied](../../refit-v1/visitors/wireVSS-refit16-copied.jsonl) | all | 540 | 43 | 497 | 0 | 225 | 123 | 0 | 47 | 102 | 0 | 64.7% | 57.0% | 70.0% | 221 / 313 |
| [wireVSS-refit16-copied](../../refit-v1/visitors/wireVSS-refit16-copied.jsonl) | short | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-refit16-copied](../../refit-v1/visitors/wireVSS-refit16-copied.jsonl) | medium | 540 | 43 | 497 | 0 | 225 | 123 | 0 | 47 | 102 | 0 | 64.7% | 57.0% | 70.0% | 221 / 313 |
| [wireVSS-refit16-copied](../../refit-v1/visitors/wireVSS-refit16-copied.jsonl) | long | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |

The stored view uses the final recorded value on dimensions with a committed original turn. It can include other observations on that dimension from separate answers. The no-call column always refers to the original turn. An unsupported stored value may have come from another turn. Use the first table to measure unsupported calls on the answer itself.
