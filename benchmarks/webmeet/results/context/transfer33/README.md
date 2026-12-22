# Learned argument transfer after training on two edits

All requests were visible during development. The starting boards, commands, grading criteria and comparison seeds stay fixed. The operation and STOP weights are unchanged within each comparison. Subsequent decisions can still change because the model receives the calls it chose. [Protocol](https://github.com/ml-circuits-research/wireVM-webmeet/tree/main/tests/lineage/simulation/transfer33) · [Raw comparisons](summary.json) · [pworker IDs](jobs.json)

## toolVSS order32

| Seed and model | Single / 250 | Pair / 50 | Arrow endpoints / 50 | Arrow effect / 50 | All / 300 | Knowledge / 215 | Mixed / 31 | Return and board / 108 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [731 before](../order32/toolVSS-order32-scene-731/diagram.jsonl) | 141 | 1 | 4 | 4 | 142 | 163 | 9 | 55 |
| [731 after](toolVSS-transfer33-order32-731/diagram.jsonl) | 178 | 6 | 29 | 29 | 184 | 163 | 9 | 51 |
| [732 before](../order32/toolVSS-order32-scene-732/diagram.jsonl) | 141 | 6 | 5 | 5 | 147 | 161 | 9 | 51 |
| [732 after](toolVSS-transfer33-order32-732/diagram.jsonl) | 174 | 6 | 30 | 30 | 180 | 161 | 9 | 43 |
| [733 before](../order32/toolVSS-order32-scene-733/diagram.jsonl) | 147 | 5 | 4 | 4 | 152 | 158 | 9 | 45 |
| [733 after](toolVSS-transfer33-order32-733/diagram.jsonl) | 181 | 7 | 30 | 30 | 188 | 158 | 9 | 42 |

Changes in percentage points, with paired 95% intervals over commands and three training orders.

* pair 4.67 pp [-5.33, 14.0]
* single 13.87 pp [9.73, 18.4]
* connect 50.67 pp [36.0, 66.0]

## toolVSS order33

| Seed and model | Single / 250 | Pair / 50 | Arrow endpoints / 50 | Arrow effect / 50 | All / 300 | Knowledge / 215 | Mixed / 31 | Return and board / 108 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [731 before](../order33/toolVSS-order33-request-731/diagram.jsonl) | 142 | 4 | 5 | 5 | 146 | 158 | 9 | 60 |
| [731 after](toolVSS-transfer33-order33-731/diagram.jsonl) | 175 | 9 | 30 | 30 | 184 | 158 | 9 | 54 |
| [732 before](../order33/toolVSS-order33-request-732/diagram.jsonl) | 147 | 8 | 4 | 4 | 155 | 158 | 10 | 38 |
| [732 after](toolVSS-transfer33-order33-732/diagram.jsonl) | 180 | 9 | 30 | 30 | 189 | 158 | 10 | 35 |
| [733 before](../order33/toolVSS-order33-request-733/diagram.jsonl) | 145 | 6 | 6 | 6 | 151 | 157 | 9 | 44 |
| [733 after](toolVSS-transfer33-order33-733/diagram.jsonl) | 175 | 10 | 30 | 30 | 185 | 157 | 9 | 39 |

Changes in percentage points, with paired 95% intervals over commands and three training orders.

* pair 6.67 pp [-4.67, 18.0]
* single 12.8 pp [8.67, 17.33]
* connect 50.0 pp [35.33, 64.67]

## wireVSS order32

| Seed and model | Single / 250 | Pair / 50 | Arrow endpoints / 50 | Arrow effect / 50 | All / 300 | Knowledge / 215 | Mixed / 31 | Return and board / 108 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [731 before](../order32/wireVSS-order32-scene-731/diagram.jsonl) | 156 | 8 | 17 | 18 | 164 | 198 | 19 | 55 |
| [731 after](wireVSS-transfer33-order32-731/diagram.jsonl) | 170 | 10 | 27 | 28 | 180 | 198 | 19 | 46 |
| [732 before](../order32/wireVSS-order32-scene-732/diagram.jsonl) | 164 | 11 | 16 | 17 | 175 | 196 | 20 | 46 |
| [732 after](wireVSS-transfer33-order32-732/diagram.jsonl) | 181 | 9 | 29 | 29 | 190 | 196 | 20 | 43 |
| [733 before](../order32/wireVSS-order32-scene-733/diagram.jsonl) | 155 | 8 | 13 | 14 | 163 | 198 | 18 | 54 |
| [733 after](wireVSS-transfer33-order32-733/diagram.jsonl) | 178 | 13 | 29 | 29 | 191 | 198 | 18 | 50 |

Changes in percentage points, with paired 95% intervals over commands and three training orders.

* pair 3.33 pp [-8.0, 15.33]
* single 7.2 pp [2.93, 11.6]
* connect 24.67 pp [8.0, 40.67]

## wireVSS order33

| Seed and model | Single / 250 | Pair / 50 | Arrow endpoints / 50 | Arrow effect / 50 | All / 300 | Knowledge / 215 | Mixed / 31 | Return and board / 108 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [731 before](../order33/wireVSS-order33-request-731/diagram.jsonl) | 150 | 5 | 15 | 16 | 155 | 202 | 23 | 59 |
| [731 after](wireVSS-transfer33-order33-731/diagram.jsonl) | 168 | 8 | 27 | 28 | 176 | 202 | 23 | 57 |
| [732 before](../order33/wireVSS-order33-request-732/diagram.jsonl) | 155 | 14 | 16 | 17 | 169 | 198 | 20 | 45 |
| [732 after](wireVSS-transfer33-order33-732/diagram.jsonl) | 170 | 7 | 27 | 27 | 177 | 198 | 20 | 40 |
| [733 before](../order33/wireVSS-order33-request-733/diagram.jsonl) | 152 | 9 | 16 | 17 | 161 | 198 | 19 | 55 |
| [733 after](wireVSS-transfer33-order33-733/diagram.jsonl) | 169 | 10 | 28 | 28 | 179 | 198 | 19 | 49 |

Changes in percentage points, with paired 95% intervals over commands and three training orders.

* pair -2.0 pp [-18.0, 12.67]
* single 6.67 pp [2.93, 10.8]
* connect 22.0 pp [6.0, 38.0]

## What could flatter this result

The expanded projection uses the same source diagrams that trained the operation weights. Reusing them can favor familiar styles. This comparison also changes the amount of pointer supervision and the alternatives used for fitting. These public diagnostics cannot certify transfer to novel, long or crowded diagrams.
