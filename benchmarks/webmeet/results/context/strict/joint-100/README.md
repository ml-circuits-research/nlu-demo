# Verified directions · joint-100

[Additional panel](../../../../cases/context/verification). The original benchmark is unchanged. Only confirmed directions and joint abstentions enter the precision and coverage counts. Blocked and unreadable cases remain in the relevant denominators. A neutral estimate is an observation. A blocked answer is never a successful abstention.

Signed precision is right / (right + opposite + unsupported). Per observation also counts neutral estimates in the denominator. Coverage is (right + opposite) / confirmed directions. Unsupported counts signed scores on answers where both readers abstain. Missing includes blocked and rejected turns. Empty is the number of verified noncommittal answers. No call counts committed answers among those for which the policy did not call either observation operation for the requested dimension. [Words](../../word-count/size-100/README.md) is the independent logistic reader on exactly the covered directional cases and then on all confirmed directional cases. It always gives a sign, including on every empty case. It is only a control. [Full counts, references and prediction hashes](report.json).

## At the answer

| Candidate | Length | Total | Excluded | Confirmed | Empty | Right | Opposite | Unsupported | Neutral | Missing | No call | Signed precision | Per observation | Coverage | Words same / all |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [toolVSS-joint100-sum](../../joint-100/visitors/toolVSS-joint100-sum.jsonl) | all | 540 | 43 | 497 | 0 | 295 | 170 | 0 | 0 | 32 | 0 | 63.4% | 63.4% | 93.6% | 312 / 331 |
| [toolVSS-joint100-sum](../../joint-100/visitors/toolVSS-joint100-sum.jsonl) | short | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [toolVSS-joint100-sum](../../joint-100/visitors/toolVSS-joint100-sum.jsonl) | medium | 540 | 43 | 497 | 0 | 295 | 170 | 0 | 0 | 32 | 0 | 63.4% | 63.4% | 93.6% | 312 / 331 |
| [toolVSS-joint100-sum](../../joint-100/visitors/toolVSS-joint100-sum.jsonl) | long | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-joint100-copied](../../joint-100/visitors/wireVSS-joint100-copied.jsonl) | all | 540 | 43 | 497 | 0 | 223 | 147 | 0 | 0 | 127 | 0 | 60.3% | 60.3% | 74.4% | 242 / 331 |
| [wireVSS-joint100-copied](../../joint-100/visitors/wireVSS-joint100-copied.jsonl) | short | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-joint100-copied](../../joint-100/visitors/wireVSS-joint100-copied.jsonl) | medium | 540 | 43 | 497 | 0 | 223 | 147 | 0 | 0 | 127 | 0 | 60.3% | 60.3% | 74.4% | 242 / 331 |
| [wireVSS-joint100-copied](../../joint-100/visitors/wireVSS-joint100-copied.jsonl) | long | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |

## Stored after five slots

| Candidate | Length | Total | Excluded | Confirmed | Empty | Right | Opposite | Unsupported | Neutral | Missing | No call | Signed precision | Per observation | Coverage | Words same / all |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [toolVSS-joint100-sum](../../joint-100/visitors/toolVSS-joint100-sum.jsonl) | all | 540 | 43 | 497 | 0 | 285 | 165 | 0 | 18 | 29 | 0 | 63.3% | 60.9% | 90.5% | 301 / 331 |
| [toolVSS-joint100-sum](../../joint-100/visitors/toolVSS-joint100-sum.jsonl) | short | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [toolVSS-joint100-sum](../../joint-100/visitors/toolVSS-joint100-sum.jsonl) | medium | 540 | 43 | 497 | 0 | 285 | 165 | 0 | 18 | 29 | 0 | 63.3% | 60.9% | 90.5% | 301 / 331 |
| [toolVSS-joint100-sum](../../joint-100/visitors/toolVSS-joint100-sum.jsonl) | long | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-joint100-copied](../../joint-100/visitors/wireVSS-joint100-copied.jsonl) | all | 540 | 43 | 497 | 0 | 213 | 153 | 0 | 12 | 119 | 0 | 58.2% | 56.3% | 73.6% | 245 / 331 |
| [wireVSS-joint100-copied](../../joint-100/visitors/wireVSS-joint100-copied.jsonl) | short | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |
| [wireVSS-joint100-copied](../../joint-100/visitors/wireVSS-joint100-copied.jsonl) | medium | 540 | 43 | 497 | 0 | 213 | 153 | 0 | 12 | 119 | 0 | 58.2% | 56.3% | 73.6% | 245 / 331 |
| [wireVSS-joint100-copied](../../joint-100/visitors/wireVSS-joint100-copied.jsonl) | long | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 / 0 |

The stored view uses the final recorded value on dimensions with a committed original turn. It can include other observations on that dimension from separate answers. The no-call column always refers to the original turn. An unsupported stored value may have come from another turn. Use the first table to measure unsupported calls on the answer itself.
