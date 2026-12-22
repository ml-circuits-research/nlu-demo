# Verified directions · tables-v2

[Additional panel](../../../../cases/context/verification). The original benchmark is unchanged. Only confirmed directions and joint abstentions enter the precision and coverage counts. Blocked and unreadable cases remain in the relevant denominators. A neutral estimate is an observation. A blocked answer is never a successful abstention.

Signed precision is right / (right + opposite + unsupported). Per observation also counts neutral estimates in the denominator. Coverage is (right + opposite) / confirmed directions. Unsupported counts signed scores on answers where both readers abstain. Missing includes blocked and rejected turns. Empty is the number of verified noncommittal answers. No call counts committed answers among those for which the policy did not call either observation operation for the requested dimension. [Words](../../word-count/size-100/README.md) is the independent logistic reader on exactly the covered directional cases and then on all confirmed directional cases. It always gives a sign, including on every empty case. It is only a control. [Full counts, references and prediction hashes](report.json).

## At the answer

| Candidate | Length | Total | Excluded | Confirmed | Empty | Right | Opposite | Unsupported | Neutral | Missing | No call | Signed precision | Per observation | Coverage | Words same / all |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [toolVSS-tables100-sum](../../tables-v2/visitors/toolVSS-tables100-sum.jsonl) | all | 540 | 43 | 497 | 0 | 244 | 154 | 0 | 0 | 99 | 0 | 61.3% | 61.3% | 80.1% | 268 / 331 |
| [toolVSS-tables100-sum](../../tables-v2/visitors/toolVSS-tables100-sum.jsonl) | short | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [toolVSS-tables100-sum](../../tables-v2/visitors/toolVSS-tables100-sum.jsonl) | medium | 540 | 43 | 497 | 0 | 244 | 154 | 0 | 0 | 99 | 0 | 61.3% | 61.3% | 80.1% | 268 / 331 |
| [toolVSS-tables100-sum](../../tables-v2/visitors/toolVSS-tables100-sum.jsonl) | long | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-tables100-copied](../../tables-v2/visitors/wireVSS-tables100-copied.jsonl) | all | 540 | 43 | 497 | 0 | 257 | 168 | 0 | 0 | 72 | 0 | 60.5% | 60.5% | 85.5% | 284 / 331 |
| [wireVSS-tables100-copied](../../tables-v2/visitors/wireVSS-tables100-copied.jsonl) | short | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-tables100-copied](../../tables-v2/visitors/wireVSS-tables100-copied.jsonl) | medium | 540 | 43 | 497 | 0 | 257 | 168 | 0 | 0 | 72 | 0 | 60.5% | 60.5% | 85.5% | 284 / 331 |
| [wireVSS-tables100-copied](../../tables-v2/visitors/wireVSS-tables100-copied.jsonl) | long | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |

## Stored after five slots

| Candidate | Length | Total | Excluded | Confirmed | Empty | Right | Opposite | Unsupported | Neutral | Missing | No call | Signed precision | Per observation | Coverage | Words same / all |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [toolVSS-tables100-sum](../../tables-v2/visitors/toolVSS-tables100-sum.jsonl) | all | 540 | 43 | 497 | 0 | 244 | 154 | 0 | 1 | 98 | 0 | 61.3% | 61.2% | 80.1% | 267 / 331 |
| [toolVSS-tables100-sum](../../tables-v2/visitors/toolVSS-tables100-sum.jsonl) | short | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [toolVSS-tables100-sum](../../tables-v2/visitors/toolVSS-tables100-sum.jsonl) | medium | 540 | 43 | 497 | 0 | 244 | 154 | 0 | 1 | 98 | 0 | 61.3% | 61.2% | 80.1% | 267 / 331 |
| [toolVSS-tables100-sum](../../tables-v2/visitors/toolVSS-tables100-sum.jsonl) | long | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-tables100-copied](../../tables-v2/visitors/wireVSS-tables100-copied.jsonl) | all | 540 | 43 | 497 | 0 | 253 | 168 | 0 | 5 | 71 | 0 | 60.1% | 59.4% | 84.7% | 280 / 331 |
| [wireVSS-tables100-copied](../../tables-v2/visitors/wireVSS-tables100-copied.jsonl) | short | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-tables100-copied](../../tables-v2/visitors/wireVSS-tables100-copied.jsonl) | medium | 540 | 43 | 497 | 0 | 253 | 168 | 0 | 5 | 71 | 0 | 60.1% | 59.4% | 84.7% | 280 / 331 |
| [wireVSS-tables100-copied](../../tables-v2/visitors/wireVSS-tables100-copied.jsonl) | long | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |

The stored view uses the final recorded value on dimensions with a committed original turn. It can include other observations on that dimension from separate answers. The no-call column always refers to the original turn. An unsupported stored value may have come from another turn. Use the first table to measure unsupported calls on the answer itself.
