# Where the interview stops

Post-hoc inspection of saved development traces after seeing wireVSS input 4. Each interview has five scheduled answers. A failed transaction stops that interview. Repeated axis counts requests that tried to score the same axis again within the turn. Later blocked counts only the scheduled turns lost after this specific rejection. All 540 turns are included here.

| Model | Committed | Rejected | Repeated axis | Later blocked |
|---|---:|---:|---:|---:|
| [toolVSS-input1-sum](toolVSS-input1-sum/visitors.jsonl) | 532 | 0 | 0 | 0 |
| [toolVSS-input5-sum](toolVSS-input5-sum/visitors.jsonl) | 527 | 1 | 0 | 0 |
| [toolVSS-input4-sum](toolVSS-input4-sum/visitors.jsonl) | 522 | 2 | 0 | 0 |
| [wireVSS-input1-copied](wireVSS-input1-copied/visitors.jsonl) | 508 | 11 | 11 | 13 |
| [wireVSS-input5-copied](wireVSS-input5-copied/visitors.jsonl) | 508 | 12 | 12 | 12 |
| [wireVSS-input4-copied](wireVSS-input4-copied/visitors.jsonl) | 424 | 56 | 55 | 45 |

## Separate missed opportunities from different scores

Use the original 497 confirmed answers. A valid turn was committed in at most 20 decisions. Both valid counts their intersection. Right A and Right B count correct directions there. Only A and Only B count a correct direction when the other policy had no valid turn. The last two columns are subsets of Only A and Only B where a repeated score stopped the other policy at this turn or earlier. Add Right A and Only A to recover the original total for A. The surviving subset is selected by the policies. This breakdown cannot tell us how they would have scored if allowed to continue.

| A vs B | Both valid | Right A | Right B | Only A | Only B | A after B repeats | B after A repeats |
|---|---:|---:|---:|---:|---:|---:|---:|
| toolVSS 4 vs 5 | 481 | 253 | 254 | 0 | 2 | 0 | 0 |
| toolVSS 4 vs 1 | 481 | 253 | 260 | 0 | 7 | 0 | 0 |
| toolVSS 5 vs 1 | 484 | 256 | 263 | 0 | 4 | 0 | 0 |
| wireVSS 4 vs 5 | 369 | 190 | 197 | 1 | 48 | 1 | 41 |
| wireVSS 4 vs 1 | 358 | 183 | 183 | 8 | 57 | 4 | 47 |
| wireVSS 5 vs 1 | 436 | 226 | 228 | 19 | 12 | 12 | 11 |
