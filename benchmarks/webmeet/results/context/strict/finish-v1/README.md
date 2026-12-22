# Verified directions · finish-v1

[Additional panel](../../../../cases/context/verification). The original benchmark is unchanged. Only confirmed directions and joint abstentions enter the precision and coverage counts. Blocked and unreadable cases remain in the relevant denominators. A neutral estimate is an observation. A blocked answer is never a successful abstention.

Signed precision is right / (right + opposite + unsupported). Per observation also counts neutral estimates in the denominator. Coverage is (right + opposite) / confirmed directions. Unsupported counts signed scores on answers where both readers abstain. Missing includes blocked and rejected turns. Empty is the number of verified noncommittal answers. No call counts committed answers among those for which the policy did not call either observation operation for the requested dimension. [Words](../../word-count/size-16/README.md) is the independent logistic reader on exactly the covered directional cases and then on all confirmed directional cases. It always gives a sign, including on every empty case. It is only a control. [Full counts, references and prediction hashes](report.json).

## At the answer

| Candidate | Length | Total | Excluded | Confirmed | Empty | Right | Opposite | Unsupported | Neutral | Missing | No call | Signed precision | Per observation | Coverage | Words same / all |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [toolVSS-finish16-sum](../../finish-v1/visitors/toolVSS-finish16-sum.jsonl) | all | 540 | 43 | 497 | 0 | 233 | 192 | 0 | 0 | 72 | 0 | 54.8% | 54.8% | 85.5% | 276 / 313 |
| [toolVSS-finish16-sum](../../finish-v1/visitors/toolVSS-finish16-sum.jsonl) | short | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [toolVSS-finish16-sum](../../finish-v1/visitors/toolVSS-finish16-sum.jsonl) | medium | 540 | 43 | 497 | 0 | 233 | 192 | 0 | 0 | 72 | 0 | 54.8% | 54.8% | 85.5% | 276 / 313 |
| [toolVSS-finish16-sum](../../finish-v1/visitors/toolVSS-finish16-sum.jsonl) | long | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-finish16-copied](../../finish-v1/visitors/wireVSS-finish16-copied.jsonl) | all | 540 | 43 | 497 | 0 | 264 | 176 | 0 | 0 | 57 | 0 | 60.0% | 60.0% | 88.5% | 277 / 313 |
| [wireVSS-finish16-copied](../../finish-v1/visitors/wireVSS-finish16-copied.jsonl) | short | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-finish16-copied](../../finish-v1/visitors/wireVSS-finish16-copied.jsonl) | medium | 540 | 43 | 497 | 0 | 264 | 176 | 0 | 0 | 57 | 0 | 60.0% | 60.0% | 88.5% | 277 / 313 |
| [wireVSS-finish16-copied](../../finish-v1/visitors/wireVSS-finish16-copied.jsonl) | long | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |

## Stored after five slots

| Candidate | Length | Total | Excluded | Confirmed | Empty | Right | Opposite | Unsupported | Neutral | Missing | No call | Signed precision | Per observation | Coverage | Words same / all |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [toolVSS-finish16-sum](../../finish-v1/visitors/toolVSS-finish16-sum.jsonl) | all | 540 | 43 | 497 | 0 | 227 | 189 | 0 | 11 | 70 | 0 | 54.6% | 53.2% | 83.7% | 273 / 313 |
| [toolVSS-finish16-sum](../../finish-v1/visitors/toolVSS-finish16-sum.jsonl) | short | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [toolVSS-finish16-sum](../../finish-v1/visitors/toolVSS-finish16-sum.jsonl) | medium | 540 | 43 | 497 | 0 | 227 | 189 | 0 | 11 | 70 | 0 | 54.6% | 53.2% | 83.7% | 273 / 313 |
| [toolVSS-finish16-sum](../../finish-v1/visitors/toolVSS-finish16-sum.jsonl) | long | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-finish16-copied](../../finish-v1/visitors/wireVSS-finish16-copied.jsonl) | all | 540 | 43 | 497 | 0 | 248 | 176 | 0 | 27 | 46 | 0 | 58.5% | 55.0% | 85.3% | 269 / 313 |
| [wireVSS-finish16-copied](../../finish-v1/visitors/wireVSS-finish16-copied.jsonl) | short | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-finish16-copied](../../finish-v1/visitors/wireVSS-finish16-copied.jsonl) | medium | 540 | 43 | 497 | 0 | 248 | 176 | 0 | 27 | 46 | 0 | 58.5% | 55.0% | 85.3% | 269 / 313 |
| [wireVSS-finish16-copied](../../finish-v1/visitors/wireVSS-finish16-copied.jsonl) | long | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |

The stored view uses the final recorded value on dimensions with a committed original turn. It can include other observations on that dimension from separate answers. The no-call column always refers to the original turn. An unsupported stored value may have come from another turn. Use the first table to measure unsupported calls on the answer itself.
