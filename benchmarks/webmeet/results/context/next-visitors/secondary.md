# Extra observations in single answers

Post-hoc analysis on 20 training-side visitors, 54 separate real tool questions per person. Policies trained through visitor 16. Same 1,080 replies as the [primary analysis](README.md). Keep only secondary claims marked complete and agreed by SOL and Opus on this reply, consistent with the sheet where assigned. The first reader proposed the dimensions. Missing labels are unknown. Never count a match from a different turn as correct. Errors and programs above 20 decisions earn no hits. No hidden inputs or new model calls. [Raw counts, jobs and per-visitor results](secondary.json).

Agreed additional directions in the labels: 624 high and 49 low. Hits counts exact axis and direction. Opposite counts the right axis and the wrong direction. Unknown counts committed extra observations outside this incomplete reference. High and low hits are split because the panel is strongly skewed.

| Policy | Extra | High | Low | Hits | High hits | Low hits | Opposite | Unknown | Over 20 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [toolVSS-interleaved-sum](toolVSS-interleaved-sum.jsonl) | 950 | 703 | 247 | 19 | 18 | 1 | 4 | 927 | 0 |
| [wireVSS-interleaved-copied](wireVSS-interleaved-copied.jsonl) | 1425 | 1330 | 95 | 29 | 29 | 0 | 5 | 1391 | 80 |
| [toolVSS-refit16-sum](toolVSS-refit16-sum.jsonl) | 957 | 761 | 196 | 13 | 13 | 0 | 1 | 943 | 0 |
| [wireVSS-refit16-copied](wireVSS-refit16-copied.jsonl) | 1412 | 1257 | 155 | 27 | 25 | 2 | 4 | 1381 | 90 |
| [toolVSS-control16-sum](toolVSS-control16-sum.jsonl) | 854 | 734 | 120 | 16 | 16 | 0 | 4 | 834 | 0 |
| [wireVSS-control16-copied](wireVSS-control16-copied.jsonl) | 852 | 824 | 28 | 13 | 13 | 0 | 2 | 837 | 7 |
| [toolVSS-abstain16-sum](toolVSS-abstain16-sum.jsonl) | 477 | 402 | 75 | 7 | 7 | 0 | 2 | 468 | 0 |
| [wireVSS-abstain16-copied](wireVSS-abstain16-copied.jsonl) | 787 | 775 | 12 | 12 | 12 | 0 | 2 | 773 | 10 |

## Does the individual answer matter?

Compare with the expected number of hits after exchanging the reference with another visitor who answered the same question in the same length class. Average over all such other visitors per trial. Use only rows that have a peer, including failures, for both columns. Differences may reflect the writers or readers. The comparison measures a dependency, without validating any personality claim.

| Policy | Cases | Actual hits | Other visitors |
|---|---:|---:|---:|
| toolVSS-interleaved-sum | 1079 | 19 | 19.84 |
| wireVSS-interleaved-copied | 1079 | 29 | 18.91 |
| toolVSS-refit16-sum | 1079 | 13 | 13.39 |
| wireVSS-refit16-copied | 1079 | 27 | 23.12 |
| toolVSS-control16-sum | 1079 | 16 | 16.04 |
| wireVSS-control16-copied | 1079 | 13 | 15.92 |
| toolVSS-abstain16-sum | 1079 | 7 | 7.30 |
| wireVSS-abstain16-copied | 1079 | 12 | 13.54 |
