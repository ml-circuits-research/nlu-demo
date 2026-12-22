# Drawing during an interview

Visible development. The [registered protocol](../../../scripts/context/interruptions.md) pairs 32 different commands with 108 first replies. Each column counts events in those same 108 trials. The same board request is tested before and during the interview. The visible board must match after a committed action. Gain and loss are paired changes. Profile changes refer to the drawing turn. Correct reply direction counts all 108 scheduled replies, including one unreadable input. A reply is attempted only with the original question still open.

| Policy | Blank | Open | Gain | Loss | Refused open | Profile changes | Reply tried | Reply right | Next question |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [wireVSS-target-copied](wireVSS-target-copied.jsonl) | 105 | 100 | 0 | 5 | 0 | 0 | 107 | 9 | 18 |
| [wireVSS-repeated-copied](wireVSS-repeated-copied.jsonl) | 105 | 107 | 3 | 1 | 0 | 0 | 107 | 5 | 8 |
| [wireVSS-pending-copied](wireVSS-pending-copied.jsonl) | 108 | 107 | 0 | 1 | 0 | 0 | 107 | 3 | 6 |
| [wireVSS-uniform-copied](wireVSS-uniform-copied.jsonl) | 108 | 105 | 0 | 3 | 0 | 0 | 107 | 13 | 19 |
| [wireVSS-distinct-copied](wireVSS-distinct-copied.jsonl) | 108 | 104 | 0 | 4 | 0 | 0 | 107 | 13 | 19 |
| [wireVSS-previous-copied](wireVSS-previous-copied.jsonl) | 105 | 97 | 0 | 8 | 1 | 0 | 107 | 13 | 26 |
| [toolVSS-target-sum](toolVSS-target-sum.jsonl) | 108 | 103 | 0 | 5 | 1 | 0 | 107 | 14 | 35 |
| [toolVSS-repeated-sum](toolVSS-repeated-sum.jsonl) | 105 | 105 | 2 | 2 | 0 | 0 | 107 | 17 | 28 |
| [toolVSS-pending-sum](toolVSS-pending-sum.jsonl) | 105 | 105 | 0 | 0 | 0 | 0 | 107 | 16 | 33 |
| [toolVSS-uniform-sum](toolVSS-uniform-sum.jsonl) | 105 | 92 | 1 | 14 | 1 | 0 | 107 | 19 | 39 |
| [toolVSS-distinct-sum](toolVSS-distinct-sum.jsonl) | 105 | 89 | 1 | 17 | 1 | 0 | 107 | 25 | 43 |
| [toolVSS-previous-sum](toolVSS-previous-sum.jsonl) | 108 | 103 | 0 | 5 | 1 | 0 | 107 | 11 | 34 |

One of the 32 commands has an unchanged reference drawing. [Detailed counts](report.json) include repeated no-op cases, matches with correct focus and pending state, incorrect directions, missing replies and unwanted edits during the answer. A high drawing count alone can hide a damaged interview. These are prepared interruptions, not independent visitors in natural conversations.
