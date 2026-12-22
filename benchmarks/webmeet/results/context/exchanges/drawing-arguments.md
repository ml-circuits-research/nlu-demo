# How often did the policy point to the requested object?

Exploratory analysis of saved [drawing cases](../../../cases/context/clutter/requests.jsonl). All cases start on six-node boards without preceding chat. Differences among full-world inputs on this panel therefore reflect training differences. No model reads this analysis.

Tools requires exactly one direct call per requested edit and the expected tool types. Fields also requires the right colour or shape property, or the correct resize direction. Targets also requires the named objects, including both ordered endpoints of each arrow. Two edits can appear in either order. These counts include rejected attempts. Exact is the unchanged final-world grade. A different valid sequence can pass that grade.

## One edit per message

| Model | Cases | Tools | Fields | Targets | Exact |
|---|---:|---:|---:|---:|---:|
| [toolVSS-input1-sum](toolVSS-input1-sum/diagram.jsonl) | 250 | 131 | 119 | 22 | 21 |
| [toolVSS-input5-sum](toolVSS-input5-sum/diagram.jsonl) | 250 | 112 | 97 | 17 | 15 |
| [toolVSS-input4-sum](toolVSS-input4-sum/diagram.jsonl) | 250 | 123 | 112 | 18 | 16 |
| [toolVSS-input2-sum](toolVSS-input2-sum/diagram.jsonl) | 250 | 106 | 94 | 11 | 11 |
| [toolVSS-input3-sum](toolVSS-input3-sum/diagram.jsonl) | 250 | 120 | 108 | 10 | 9 |
| [wireVSS-input1-copied](wireVSS-input1-copied/diagram.jsonl) | 250 | 171 | 166 | 48 | 45 |
| [wireVSS-input5-copied](wireVSS-input5-copied/diagram.jsonl) | 250 | 175 | 168 | 45 | 43 |
| [wireVSS-input4-copied](wireVSS-input4-copied/diagram.jsonl) | 250 | 178 | 170 | 42 | 40 |
| [wireVSS-input2-copied](wireVSS-input2-copied/diagram.jsonl) | 250 | 138 | 127 | 25 | 27 |
| [wireVSS-input3-copied](wireVSS-input3-copied/diagram.jsonl) | 250 | 145 | 137 | 20 | 20 |

## Two edits in one message

| Model | Cases | Tools | Fields | Targets | Exact |
|---|---:|---:|---:|---:|---:|
| [toolVSS-input1-sum](toolVSS-input1-sum/diagram.jsonl) | 50 | 11 | 8 | 1 | 0 |
| [toolVSS-input5-sum](toolVSS-input5-sum/diagram.jsonl) | 50 | 8 | 7 | 1 | 0 |
| [toolVSS-input4-sum](toolVSS-input4-sum/diagram.jsonl) | 50 | 7 | 6 | 1 | 0 |
| [toolVSS-input2-sum](toolVSS-input2-sum/diagram.jsonl) | 50 | 8 | 6 | 0 | 0 |
| [toolVSS-input3-sum](toolVSS-input3-sum/diagram.jsonl) | 50 | 6 | 6 | 0 | 0 |
| [wireVSS-input1-copied](wireVSS-input1-copied/diagram.jsonl) | 50 | 9 | 9 | 0 | 0 |
| [wireVSS-input5-copied](wireVSS-input5-copied/diagram.jsonl) | 50 | 10 | 8 | 0 | 0 |
| [wireVSS-input4-copied](wireVSS-input4-copied/diagram.jsonl) | 50 | 11 | 9 | 0 | 0 |
| [wireVSS-input2-copied](wireVSS-input2-copied/diagram.jsonl) | 50 | 8 | 6 | 0 | 0 |
| [wireVSS-input3-copied](wireVSS-input3-copied/diagram.jsonl) | 50 | 10 | 9 | 0 | 0 |

[Per-case checks](drawing-arguments.json) · [Counting code](../../../scripts/context/exchanges/drawing-arguments.mjs)
