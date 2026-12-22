# Verified directions · state-100

[Additional panel](../../../../cases/context/verification). The original benchmark is unchanged. Only confirmed directions and joint abstentions enter the precision and coverage counts. Blocked and unreadable cases remain in the relevant denominators. A neutral estimate is an observation. A blocked answer is never a successful abstention.

Signed precision is right / (right + opposite + unsupported). Per observation also counts neutral estimates in the denominator. Coverage is (right + opposite) / confirmed directions. Unsupported counts signed scores on answers where both readers abstain. Missing includes blocked and rejected turns. Empty is the number of verified noncommittal answers. No call counts committed answers among those for which the policy did not call either observation operation for the requested dimension. [Words](../../word-count/size-100/README.md) is the independent logistic reader on exactly the covered directional cases and then on all confirmed directional cases. It always gives a sign, including on every empty case. It is only a control. [Full counts, references and prediction hashes](report.json).

## At the answer

| Candidate | Length | Total | Excluded | Confirmed | Empty | Right | Opposite | Unsupported | Neutral | Missing | No call | Signed precision | Per observation | Coverage | Words same / all |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [toolVSS-state100-sum](../../state-100/visitors/toolVSS-state100-sum.jsonl) | all | 540 | 43 | 497 | 0 | 96 | 55 | 0 | 0 | 346 | 0 | 63.6% | 63.6% | 30.4% | 105 / 331 |
| [toolVSS-state100-sum](../../state-100/visitors/toolVSS-state100-sum.jsonl) | short | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [toolVSS-state100-sum](../../state-100/visitors/toolVSS-state100-sum.jsonl) | medium | 540 | 43 | 497 | 0 | 96 | 55 | 0 | 0 | 346 | 0 | 63.6% | 63.6% | 30.4% | 105 / 331 |
| [toolVSS-state100-sum](../../state-100/visitors/toolVSS-state100-sum.jsonl) | long | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-state100-copied](../../state-100/visitors/wireVSS-state100-copied.jsonl) | all | 540 | 43 | 497 | 0 | 47 | 38 | 0 | 0 | 412 | 0 | 55.3% | 55.3% | 17.1% | 52 / 331 |
| [wireVSS-state100-copied](../../state-100/visitors/wireVSS-state100-copied.jsonl) | short | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-state100-copied](../../state-100/visitors/wireVSS-state100-copied.jsonl) | medium | 540 | 43 | 497 | 0 | 47 | 38 | 0 | 0 | 412 | 0 | 55.3% | 55.3% | 17.1% | 52 / 331 |
| [wireVSS-state100-copied](../../state-100/visitors/wireVSS-state100-copied.jsonl) | long | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |

## Stored after five slots

| Candidate | Length | Total | Excluded | Confirmed | Empty | Right | Opposite | Unsupported | Neutral | Missing | No call | Signed precision | Per observation | Coverage | Words same / all |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [toolVSS-state100-sum](../../state-100/visitors/toolVSS-state100-sum.jsonl) | all | 540 | 43 | 497 | 0 | 95 | 58 | 0 | 16 | 328 | 0 | 62.1% | 56.2% | 30.8% | 104 / 331 |
| [toolVSS-state100-sum](../../state-100/visitors/toolVSS-state100-sum.jsonl) | short | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [toolVSS-state100-sum](../../state-100/visitors/toolVSS-state100-sum.jsonl) | medium | 540 | 43 | 497 | 0 | 95 | 58 | 0 | 16 | 328 | 0 | 62.1% | 56.2% | 30.8% | 104 / 331 |
| [toolVSS-state100-sum](../../state-100/visitors/toolVSS-state100-sum.jsonl) | long | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-state100-copied](../../state-100/visitors/wireVSS-state100-copied.jsonl) | all | 540 | 43 | 497 | 0 | 46 | 40 | 0 | 3 | 408 | 0 | 53.5% | 51.7% | 17.3% | 52 / 331 |
| [wireVSS-state100-copied](../../state-100/visitors/wireVSS-state100-copied.jsonl) | short | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-state100-copied](../../state-100/visitors/wireVSS-state100-copied.jsonl) | medium | 540 | 43 | 497 | 0 | 46 | 40 | 0 | 3 | 408 | 0 | 53.5% | 51.7% | 17.3% | 52 / 331 |
| [wireVSS-state100-copied](../../state-100/visitors/wireVSS-state100-copied.jsonl) | long | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |

The stored view uses the final recorded value on dimensions with a committed original turn. It can include other observations on that dimension from separate answers. The no-call column always refers to the original turn. An unsupported stored value may have come from another turn. Use the first table to measure unsupported calls on the answer itself.
