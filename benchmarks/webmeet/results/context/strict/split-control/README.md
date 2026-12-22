# Verified directions · split-control

[Additional panel](../../../../cases/context/verification). The original benchmark is unchanged. Only confirmed directions and joint abstentions enter the precision and coverage counts. Blocked and unreadable cases remain in the relevant denominators. A neutral estimate is an observation. A blocked answer is never a successful abstention.

Signed precision is right / (right + opposite + unsupported). Per observation also counts neutral estimates in the denominator. Coverage is (right + opposite) / confirmed directions. Unsupported counts signed scores on answers where both readers abstain. Missing includes blocked and rejected turns. Empty is the number of verified noncommittal answers. No call counts committed answers among those for which the policy did not call either observation operation for the requested dimension. [Words](../../word-count/size-16/README.md) is the independent logistic reader on exactly the covered directional cases and then on all confirmed directional cases. It always gives a sign, including on every empty case. It is only a control. [Full counts, references and prediction hashes](report.json).

## At the answer

| Candidate | Length | Total | Excluded | Confirmed | Empty | Right | Opposite | Unsupported | Neutral | Missing | No call | Signed precision | Per observation | Coverage | Words same / all |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [wireVSS-control16-split](../../split-control/visitors/wireVSS-control16-split.jsonl) | all | 540 | 43 | 497 | 0 | 252 | 194 | 0 | 0 | 51 | 0 | 56.5% | 56.5% | 89.7% | 283 / 313 |
| [wireVSS-control16-split](../../split-control/visitors/wireVSS-control16-split.jsonl) | short | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-control16-split](../../split-control/visitors/wireVSS-control16-split.jsonl) | medium | 540 | 43 | 497 | 0 | 252 | 194 | 0 | 0 | 51 | 0 | 56.5% | 56.5% | 89.7% | 283 / 313 |
| [wireVSS-control16-split](../../split-control/visitors/wireVSS-control16-split.jsonl) | long | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |

## Stored after five slots

| Candidate | Length | Total | Excluded | Confirmed | Empty | Right | Opposite | Unsupported | Neutral | Missing | No call | Signed precision | Per observation | Coverage | Words same / all |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [wireVSS-control16-split](../../split-control/visitors/wireVSS-control16-split.jsonl) | all | 540 | 43 | 497 | 0 | 222 | 190 | 0 | 43 | 42 | 0 | 53.9% | 48.8% | 82.9% | 263 / 313 |
| [wireVSS-control16-split](../../split-control/visitors/wireVSS-control16-split.jsonl) | short | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-control16-split](../../split-control/visitors/wireVSS-control16-split.jsonl) | medium | 540 | 43 | 497 | 0 | 222 | 190 | 0 | 43 | 42 | 0 | 53.9% | 48.8% | 82.9% | 263 / 313 |
| [wireVSS-control16-split](../../split-control/visitors/wireVSS-control16-split.jsonl) | long | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |

The stored view uses the final recorded value on dimensions with a committed original turn. It can include other observations on that dimension from separate answers. The no-call column always refers to the original turn. An unsupported stored value may have come from another turn. Use the first table to measure unsupported calls on the answer itself.
