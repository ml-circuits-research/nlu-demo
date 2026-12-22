# Did the policy score the axis of the question?

Exploratory analysis added after seeing toolVSS input 3. It partitions the same 497 confirmed answers per run. No new examples, decisions or changes to the grades.

The first three columns require an observation on the expected axis in this turn. They use its first recorded score. Other axes only means at least one observation and none on the expected axis. Those other observations were never judged for correctness. Unavailable includes rejected, blocked, unreadable and over-budget turns.

| Archive | Right | Opposite | Neutral | Other axes only | No observation | Unavailable |
|---|---:|---:|---:|---:|---:|---:|
| [toolVSS-input1-sum](toolVSS-input1-sum/visitors.jsonl) | 267 | 169 | 0 | 1 | 52 | 8 |
| [toolVSS-input5-sum](toolVSS-input5-sum/visitors.jsonl) | 256 | 173 | 0 | 2 | 53 | 13 |
| [toolVSS-input4-sum](toolVSS-input4-sum/visitors.jsonl) | 253 | 173 | 0 | 1 | 54 | 16 |
| [toolVSS-input2-sum](toolVSS-input2-sum/visitors.jsonl) | 7 | 2 | 0 | 414 | 13 | 61 |
| [toolVSS-input3-sum](toolVSS-input3-sum/visitors.jsonl) | 12 | 2 | 0 | 417 | 12 | 54 |
| [wireVSS-input1-copied](wireVSS-input1-copied/visitors.jsonl) | 240 | 205 | 0 | 7 | 6 | 39 |
| [wireVSS-input5-copied](wireVSS-input5-copied/visitors.jsonl) | 245 | 184 | 0 | 21 | 14 | 33 |
| [wireVSS-input4-copied](wireVSS-input4-copied/visitors.jsonl) | 191 | 158 | 0 | 15 | 12 | 121 |
| [wireVSS-input2-copied](wireVSS-input2-copied/visitors.jsonl) | 22 | 13 | 0 | 376 | 13 | 73 |
| [wireVSS-input3-copied](wireVSS-input3-copied/visitors.jsonl) | 21 | 22 | 0 | 400 | 8 | 46 |
