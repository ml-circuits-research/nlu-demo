# Next 20 training visitors

Internal check on training data. [Protocol](../../../scripts/context/next-visitors.md). Each policy sees one real question, a clean world and one reading. The binary word control always gives a direction. Excluded references stay in the raw data. Errors, follow-ups and extra observations count all scheduled replies. No call is limited to committed abstentions on a verified empty requested dimension. Words same counts the word reader on the directional replies that received a sign.

| Policy | Length | Total | Excluded | Directional | Empty | Right | Opposite | Unsupported | Neutral | Missing | No call | Precision | Coverage | Words same | Errors | Follow-ups | Extra |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [words](words.jsonl) | all | 1080 | 213 | 440 | 427 | 332 | 108 | 427 | 0 | 0 | 0 | 38.3% | 100.0% | 332 | — | — | — |
| [words](words.jsonl) | short | 259 | 57 | 93 | 109 | 70 | 23 | 109 | 0 | 0 | 0 | 34.7% | 100.0% | 70 | — | — | — |
| [words](words.jsonl) | medium | 549 | 98 | 232 | 219 | 179 | 53 | 219 | 0 | 0 | 0 | 39.7% | 100.0% | 179 | — | — | — |
| [words](words.jsonl) | long | 272 | 58 | 115 | 99 | 83 | 32 | 99 | 0 | 0 | 0 | 38.8% | 100.0% | 83 | — | — | — |
| [toolVSS-interleaved-sum](toolVSS-interleaved-sum.jsonl) | all | 1080 | 213 | 440 | 427 | 192 | 167 | 309 | 0 | 199 | 83 | 28.7% | 81.6% | 270 | 65 | 1007 | 950 |
| [toolVSS-interleaved-sum](toolVSS-interleaved-sum.jsonl) | short | 259 | 57 | 93 | 109 | 18 | 17 | 14 | 0 | 153 | 71 | 36.7% | 37.6% | 28 | 29 | 223 | 2 |
| [toolVSS-interleaved-sum](toolVSS-interleaved-sum.jsonl) | medium | 549 | 98 | 232 | 219 | 122 | 107 | 203 | 0 | 19 | 12 | 28.2% | 98.7% | 176 | 6 | 542 | 354 |
| [toolVSS-interleaved-sum](toolVSS-interleaved-sum.jsonl) | long | 272 | 58 | 115 | 99 | 52 | 43 | 92 | 0 | 27 | 0 | 27.8% | 82.6% | 66 | 30 | 242 | 594 |
| [toolVSS-control16-sum](toolVSS-control16-sum.jsonl) | all | 1080 | 213 | 440 | 427 | 225 | 140 | 299 | 0 | 203 | 100 | 33.9% | 83.0% | 275 | 44 | 1021 | 854 |
| [toolVSS-control16-sum](toolVSS-control16-sum.jsonl) | short | 259 | 57 | 93 | 109 | 16 | 13 | 10 | 0 | 163 | 78 | 41.0% | 31.2% | 23 | 27 | 218 | 3 |
| [toolVSS-control16-sum](toolVSS-control16-sum.jsonl) | medium | 549 | 98 | 232 | 219 | 145 | 83 | 193 | 0 | 30 | 22 | 34.4% | 98.3% | 175 | 6 | 542 | 268 |
| [toolVSS-control16-sum](toolVSS-control16-sum.jsonl) | long | 272 | 58 | 115 | 99 | 64 | 44 | 96 | 0 | 10 | 0 | 31.4% | 93.9% | 77 | 11 | 261 | 583 |
| [toolVSS-abstain16-sum](toolVSS-abstain16-sum.jsonl) | all | 1080 | 213 | 440 | 427 | 187 | 113 | 224 | 0 | 343 | 171 | 35.7% | 68.2% | 226 | 48 | 1020 | 477 |
| [toolVSS-abstain16-sum](toolVSS-abstain16-sum.jsonl) | short | 259 | 57 | 93 | 109 | 2 | 5 | 4 | 0 | 191 | 80 | 18.2% | 7.5% | 6 | 31 | 217 | 0 |
| [toolVSS-abstain16-sum](toolVSS-abstain16-sum.jsonl) | medium | 549 | 98 | 232 | 219 | 125 | 62 | 133 | 0 | 131 | 82 | 39.1% | 80.6% | 145 | 5 | 543 | 97 |
| [toolVSS-abstain16-sum](toolVSS-abstain16-sum.jsonl) | long | 272 | 58 | 115 | 99 | 60 | 46 | 87 | 0 | 21 | 9 | 31.1% | 92.2% | 75 | 12 | 260 | 380 |
| [toolVSS-refit16-sum](toolVSS-refit16-sum.jsonl) | all | 1080 | 213 | 440 | 427 | 267 | 92 | 303 | 0 | 205 | 89 | 40.3% | 81.6% | 270 | 65 | 1007 | 957 |
| [toolVSS-refit16-sum](toolVSS-refit16-sum.jsonl) | short | 259 | 57 | 93 | 109 | 21 | 14 | 14 | 0 | 153 | 71 | 42.9% | 37.6% | 28 | 29 | 223 | 2 |
| [toolVSS-refit16-sum](toolVSS-refit16-sum.jsonl) | medium | 549 | 98 | 232 | 219 | 168 | 61 | 203 | 0 | 19 | 12 | 38.9% | 98.7% | 176 | 6 | 542 | 355 |
| [toolVSS-refit16-sum](toolVSS-refit16-sum.jsonl) | long | 272 | 58 | 115 | 99 | 78 | 17 | 86 | 0 | 33 | 6 | 43.1% | 82.6% | 66 | 30 | 242 | 600 |
| [wireVSS-interleaved-copied](wireVSS-interleaved-copied.jsonl) | all | 1080 | 213 | 440 | 427 | 214 | 126 | 255 | 0 | 272 | 118 | 36.0% | 77.3% | 259 | 132 | 915 | 1487 |
| [wireVSS-interleaved-copied](wireVSS-interleaved-copied.jsonl) | short | 259 | 57 | 93 | 109 | 33 | 25 | 32 | 0 | 112 | 58 | 36.7% | 62.4% | 45 | 33 | 194 | 64 |
| [wireVSS-interleaved-copied](wireVSS-interleaved-copied.jsonl) | medium | 549 | 98 | 232 | 219 | 139 | 70 | 155 | 0 | 87 | 53 | 38.2% | 90.1% | 162 | 24 | 524 | 800 |
| [wireVSS-interleaved-copied](wireVSS-interleaved-copied.jsonl) | long | 272 | 58 | 115 | 99 | 42 | 31 | 68 | 0 | 73 | 7 | 29.8% | 63.5% | 52 | 75 | 197 | 623 |
| [wireVSS-control16-copied](wireVSS-control16-copied.jsonl) | all | 1080 | 213 | 440 | 427 | 228 | 140 | 266 | 0 | 233 | 141 | 36.0% | 83.6% | 278 | 40 | 1016 | 887 |
| [wireVSS-control16-copied](wireVSS-control16-copied.jsonl) | short | 259 | 57 | 93 | 109 | 39 | 25 | 37 | 0 | 101 | 56 | 38.6% | 68.8% | 50 | 27 | 208 | 44 |
| [wireVSS-control16-copied](wireVSS-control16-copied.jsonl) | medium | 549 | 98 | 232 | 219 | 128 | 75 | 147 | 0 | 101 | 69 | 36.6% | 87.5% | 157 | 4 | 545 | 403 |
| [wireVSS-control16-copied](wireVSS-control16-copied.jsonl) | long | 272 | 58 | 115 | 99 | 61 | 40 | 82 | 0 | 31 | 16 | 33.3% | 87.8% | 71 | 9 | 263 | 440 |
| [wireVSS-abstain16-copied](wireVSS-abstain16-copied.jsonl) | all | 1080 | 213 | 440 | 427 | 181 | 117 | 187 | 0 | 382 | 219 | 37.3% | 67.7% | 225 | 47 | 1011 | 831 |
| [wireVSS-abstain16-copied](wireVSS-abstain16-copied.jsonl) | short | 259 | 57 | 93 | 109 | 26 | 20 | 13 | 0 | 143 | 80 | 44.1% | 49.5% | 34 | 31 | 206 | 46 |
| [wireVSS-abstain16-copied](wireVSS-abstain16-copied.jsonl) | medium | 549 | 98 | 232 | 219 | 102 | 60 | 108 | 0 | 181 | 108 | 37.8% | 69.8% | 126 | 5 | 544 | 370 |
| [wireVSS-abstain16-copied](wireVSS-abstain16-copied.jsonl) | long | 272 | 58 | 115 | 99 | 53 | 37 | 66 | 0 | 58 | 31 | 34.0% | 78.3% | 65 | 11 | 261 | 415 |
| [wireVSS-refit16-copied](wireVSS-refit16-copied.jsonl) | all | 1080 | 213 | 440 | 427 | 243 | 98 | 250 | 0 | 276 | 123 | 41.1% | 77.5% | 259 | 133 | 914 | 1474 |
| [wireVSS-refit16-copied](wireVSS-refit16-copied.jsonl) | short | 259 | 57 | 93 | 109 | 37 | 21 | 32 | 0 | 112 | 58 | 41.1% | 62.4% | 45 | 33 | 194 | 65 |
| [wireVSS-refit16-copied](wireVSS-refit16-copied.jsonl) | medium | 549 | 98 | 232 | 219 | 157 | 52 | 152 | 0 | 90 | 56 | 43.5% | 90.1% | 162 | 24 | 524 | 796 |
| [wireVSS-refit16-copied](wireVSS-refit16-copied.jsonl) | long | 272 | 58 | 115 | 99 | 49 | 25 | 66 | 0 | 74 | 9 | 35.0% | 64.3% | 52 | 76 | 196 | 613 |
