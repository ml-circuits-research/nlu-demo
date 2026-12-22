# Verified directions · tables-v1

[Additional panel](../../../../cases/context/verification). The original benchmark is unchanged. Only confirmed directions and joint abstentions enter the precision and coverage counts. Blocked and unreadable cases remain in the relevant denominators. A neutral estimate is an observation. A blocked answer is never a successful abstention.

Signed precision is right / (right + opposite + unsupported). Per observation also counts neutral estimates in the denominator. Coverage is (right + opposite) / confirmed directions. Unsupported counts signed scores on answers where both readers abstain. Missing includes blocked and rejected turns. Empty is the number of verified noncommittal answers. No call counts committed answers among those for which the policy did not call either observation operation for the requested dimension. [Words](../../word-count/size-8/README.md) is the independent logistic reader on exactly the covered directional cases and then on all confirmed directional cases. It always gives a sign, including on every empty case. It is only a control. [Full counts, references and prediction hashes](report.json).

## At the answer

| Candidate | Length | Total | Excluded | Confirmed | Empty | Right | Opposite | Unsupported | Neutral | Missing | No call | Signed precision | Per observation | Coverage | Words same / all |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [toolVSS-tables8-sum](../../tables-v1/visitors/toolVSS-tables8-sum.jsonl) | all | 540 | 43 | 497 | 0 | 243 | 224 | 0 | 0 | 30 | 0 | 52.0% | 52.0% | 94.0% | 276 / 298 |
| [toolVSS-tables8-sum](../../tables-v1/visitors/toolVSS-tables8-sum.jsonl) | short | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [toolVSS-tables8-sum](../../tables-v1/visitors/toolVSS-tables8-sum.jsonl) | medium | 540 | 43 | 497 | 0 | 243 | 224 | 0 | 0 | 30 | 0 | 52.0% | 52.0% | 94.0% | 276 / 298 |
| [toolVSS-tables8-sum](../../tables-v1/visitors/toolVSS-tables8-sum.jsonl) | long | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-tables8-copied](../../tables-v1/visitors/wireVSS-tables8-copied.jsonl) | all | 540 | 43 | 497 | 0 | 34 | 34 | 0 | 0 | 429 | 0 | 50.0% | 50.0% | 13.7% | 37 / 298 |
| [wireVSS-tables8-copied](../../tables-v1/visitors/wireVSS-tables8-copied.jsonl) | short | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-tables8-copied](../../tables-v1/visitors/wireVSS-tables8-copied.jsonl) | medium | 540 | 43 | 497 | 0 | 34 | 34 | 0 | 0 | 429 | 0 | 50.0% | 50.0% | 13.7% | 37 / 298 |
| [wireVSS-tables8-copied](../../tables-v1/visitors/wireVSS-tables8-copied.jsonl) | long | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |

## Stored after five slots

| Candidate | Length | Total | Excluded | Confirmed | Empty | Right | Opposite | Unsupported | Neutral | Missing | No call | Signed precision | Per observation | Coverage | Words same / all |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [toolVSS-tables8-sum](../../tables-v1/visitors/toolVSS-tables8-sum.jsonl) | all | 540 | 43 | 497 | 0 | 232 | 210 | 0 | 29 | 26 | 0 | 52.5% | 49.3% | 88.9% | 263 / 298 |
| [toolVSS-tables8-sum](../../tables-v1/visitors/toolVSS-tables8-sum.jsonl) | short | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [toolVSS-tables8-sum](../../tables-v1/visitors/toolVSS-tables8-sum.jsonl) | medium | 540 | 43 | 497 | 0 | 232 | 210 | 0 | 29 | 26 | 0 | 52.5% | 49.3% | 88.9% | 263 / 298 |
| [toolVSS-tables8-sum](../../tables-v1/visitors/toolVSS-tables8-sum.jsonl) | long | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-tables8-copied](../../tables-v1/visitors/wireVSS-tables8-copied.jsonl) | all | 540 | 43 | 497 | 0 | 34 | 30 | 0 | 4 | 429 | 0 | 53.1% | 50.0% | 12.9% | 35 / 298 |
| [wireVSS-tables8-copied](../../tables-v1/visitors/wireVSS-tables8-copied.jsonl) | short | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-tables8-copied](../../tables-v1/visitors/wireVSS-tables8-copied.jsonl) | medium | 540 | 43 | 497 | 0 | 34 | 30 | 0 | 4 | 429 | 0 | 53.1% | 50.0% | 12.9% | 35 / 298 |
| [wireVSS-tables8-copied](../../tables-v1/visitors/wireVSS-tables8-copied.jsonl) | long | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |

The stored view uses the final recorded value on dimensions with a committed original turn. It can include other observations on that dimension from separate answers. The no-call column always refers to the original turn. An unsupported stored value may have come from another turn. Use the first table to measure unsupported calls on the answer itself.
