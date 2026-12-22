# Additional two-edit training and action order

The same visible 300 commands, in the same order, for each model. All outcomes are actual final boards. The paired diagnostic permits either valid order. The same three training seeds were used for each condition. The controls use the same argument projection per seed. [Prior study](../blend31/) and [per-command diagnostics](direct.json).

## Two independent edits, 50 requests

| Model | Two calls | Both types | Both fields | Both targets | Final board |
| --- | ---: | ---: | ---: | ---: | ---: |
| [toolVSS-order32-repeat-731](toolVSS-order32-repeat-731/diagram.jsonl) | 35 | 18 | 15 | 1 | 1 |
| [toolVSS-order32-repeat-732](toolVSS-order32-repeat-732/diagram.jsonl) | 28 | 14 | 12 | 2 | 2 |
| [toolVSS-order32-repeat-733](toolVSS-order32-repeat-733/diagram.jsonl) | 32 | 17 | 13 | 1 | 1 |
| [toolVSS-order32-scene-731](toolVSS-order32-scene-731/diagram.jsonl) | 36 | 26 | 21 | 1 | 1 |
| [toolVSS-order32-scene-732](toolVSS-order32-scene-732/diagram.jsonl) | 33 | 28 | 23 | 6 | 6 |
| [toolVSS-order32-scene-733](toolVSS-order32-scene-733/diagram.jsonl) | 36 | 28 | 24 | 5 | 5 |
| [toolVSS-order32-request-731](toolVSS-order32-request-731/diagram.jsonl) | 36 | 26 | 21 | 1 | 1 |
| [toolVSS-order32-request-732](toolVSS-order32-request-732/diagram.jsonl) | 32 | 27 | 22 | 6 | 6 |
| [toolVSS-order32-request-733](toolVSS-order32-request-733/diagram.jsonl) | 35 | 28 | 24 | 5 | 5 |
| [wireVSS-order32-repeat-731](wireVSS-order32-repeat-731/diagram.jsonl) | 26 | 17 | 16 | 2 | 2 |
| [wireVSS-order32-repeat-732](wireVSS-order32-repeat-732/diagram.jsonl) | 37 | 21 | 21 | 5 | 3 |
| [wireVSS-order32-repeat-733](wireVSS-order32-repeat-733/diagram.jsonl) | 32 | 22 | 20 | 7 | 5 |
| [wireVSS-order32-scene-731](wireVSS-order32-scene-731/diagram.jsonl) | 37 | 28 | 27 | 9 | 8 |
| [wireVSS-order32-scene-732](wireVSS-order32-scene-732/diagram.jsonl) | 38 | 27 | 26 | 12 | 11 |
| [wireVSS-order32-scene-733](wireVSS-order32-scene-733/diagram.jsonl) | 40 | 30 | 28 | 8 | 8 |
| [wireVSS-order32-request-731](wireVSS-order32-request-731/diagram.jsonl) | 37 | 30 | 30 | 8 | 8 |
| [wireVSS-order32-request-732](wireVSS-order32-request-732/diagram.jsonl) | 39 | 29 | 29 | 15 | 13 |
| [wireVSS-order32-request-733](wireVSS-order32-request-733/diagram.jsonl) | 38 | 30 | 27 | 6 | 6 |

## Matched changes in exact boards

Percentage points, with a descriptive central 95% interval from 4,000 paired resamples of training seeds and commands. Commands share the same boards and prompt styles. The interval does not estimate generalization to new users. [Seed-specific wins, losses and ties](summary.json).

| Model | Change | Two edits | One edit |
| --- | ---: | ---: | ---: |
| toolVSS | scene-repeat | 5.33 [0.0, 13.33] | 8.13 [4.4, 12.0] |
| toolVSS | request-scene | 0 [-2.67, 2.67] | 0.13 [-0.53, 0.8] |
| toolVSS | request-repeat | 5.33 [0.0, 13.33] | 8.27 [4.4, 12.13] |
| wireVSS | scene-repeat | 11.33 [0.67, 23.33] | 5.6 [1.6, 9.87] |
| wireVSS | request-scene | 0.0 [-6.67, 6.0] | -0.13 [-1.73, 1.2] |
| wireVSS | request-repeat | 11.33 [0.0, 24.67] | 5.47 [1.33, 9.6] |

## Other commands and interruptions

| Model | Single / 250 | All / 300 | Unrelated profile changes | Knowledge / 215 | Mixed / 31 | Interruptions with board and right direction / 108 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| toolVSS-order32-repeat-731 | 121 | 122 | 1 | 164 | 9 | 57 |
| toolVSS-order32-repeat-732 | 122 | 124 | 0 | 159 | 9 | 51 |
| toolVSS-order32-repeat-733 | 125 | 126 | 0 | 160 | 9 | 47 |
| toolVSS-order32-scene-731 | 141 | 142 | 0 | 163 | 9 | 55 |
| toolVSS-order32-scene-732 | 141 | 147 | 0 | 161 | 9 | 51 |
| toolVSS-order32-scene-733 | 147 | 152 | 0 | 158 | 9 | 45 |
| toolVSS-order32-request-731 | 141 | 142 | 0 | 164 | 9 | 56 |
| toolVSS-order32-request-732 | 142 | 148 | 0 | 161 | 9 | 52 |
| toolVSS-order32-request-733 | 147 | 152 | 0 | 157 | 9 | 45 |
| wireVSS-order32-repeat-731 | 145 | 147 | 0 | 198 | 17 | 51 |
| wireVSS-order32-repeat-732 | 144 | 147 | 1 | 198 | 16 | 62 |
| wireVSS-order32-repeat-733 | 144 | 149 | 1 | 200 | 19 | 57 |
| wireVSS-order32-scene-731 | 156 | 164 | 0 | 198 | 19 | 55 |
| wireVSS-order32-scene-732 | 164 | 175 | 0 | 196 | 20 | 46 |
| wireVSS-order32-scene-733 | 155 | 163 | 0 | 198 | 18 | 54 |
| wireVSS-order32-request-731 | 158 | 166 | 0 | 200 | 18 | 51 |
| wireVSS-order32-request-732 | 163 | 176 | 0 | 195 | 20 | 51 |
| wireVSS-order32-request-733 | 153 | 159 | 0 | 198 | 18 | 56 |

## What might flatter this result

These failures motivated the intervention. Developers have seen this panel. The writer uses fictional diagrams with constrained edits. SOL proposed one order of changes. When both orders reach the goal, the text alone may leave order unspecified. No blinded, public-release or human performance claim follows.
