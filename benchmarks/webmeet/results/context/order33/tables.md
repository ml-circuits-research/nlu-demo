# Additional two-edit training and action order

The same visible 300 commands, in the same order, for each model. All outcomes are actual final boards. The paired diagnostic permits either valid order. The same three training seeds were used for each condition. The controls use the same argument projection per seed. [Prior study](../blend31/) and [per-command diagnostics](direct.json).

## Two independent edits, 50 requests

| Model | Two calls | Both types | Both fields | Both targets | Final board |
| --- | ---: | ---: | ---: | ---: | ---: |
| [toolVSS-order33-repeat-731](toolVSS-order33-repeat-731/diagram.jsonl) | 35 | 25 | 21 | 4 | 4 |
| [toolVSS-order33-repeat-732](toolVSS-order33-repeat-732/diagram.jsonl) | 37 | 29 | 26 | 10 | 9 |
| [toolVSS-order33-repeat-733](toolVSS-order33-repeat-733/diagram.jsonl) | 34 | 27 | 24 | 7 | 7 |
| [toolVSS-order33-scene-731](toolVSS-order33-scene-731/diagram.jsonl) | 38 | 29 | 26 | 2 | 2 |
| [toolVSS-order33-scene-732](toolVSS-order33-scene-732/diagram.jsonl) | 35 | 28 | 24 | 7 | 7 |
| [toolVSS-order33-scene-733](toolVSS-order33-scene-733/diagram.jsonl) | 35 | 31 | 29 | 6 | 6 |
| [toolVSS-order33-request-731](toolVSS-order33-request-731/diagram.jsonl) | 34 | 25 | 23 | 4 | 4 |
| [toolVSS-order33-request-732](toolVSS-order33-request-732/diagram.jsonl) | 33 | 25 | 24 | 8 | 8 |
| [toolVSS-order33-request-733](toolVSS-order33-request-733/diagram.jsonl) | 34 | 29 | 26 | 6 | 6 |
| [wireVSS-order33-repeat-731](wireVSS-order33-repeat-731/diagram.jsonl) | 37 | 28 | 28 | 9 | 8 |
| [wireVSS-order33-repeat-732](wireVSS-order33-repeat-732/diagram.jsonl) | 34 | 24 | 23 | 7 | 6 |
| [wireVSS-order33-repeat-733](wireVSS-order33-repeat-733/diagram.jsonl) | 37 | 28 | 28 | 10 | 8 |
| [wireVSS-order33-scene-731](wireVSS-order33-scene-731/diagram.jsonl) | 36 | 26 | 25 | 5 | 4 |
| [wireVSS-order33-scene-732](wireVSS-order33-scene-732/diagram.jsonl) | 41 | 30 | 29 | 13 | 10 |
| [wireVSS-order33-scene-733](wireVSS-order33-scene-733/diagram.jsonl) | 35 | 26 | 25 | 10 | 8 |
| [wireVSS-order33-request-731](wireVSS-order33-request-731/diagram.jsonl) | 33 | 25 | 24 | 6 | 5 |
| [wireVSS-order33-request-732](wireVSS-order33-request-732/diagram.jsonl) | 39 | 31 | 30 | 14 | 14 |
| [wireVSS-order33-request-733](wireVSS-order33-request-733/diagram.jsonl) | 36 | 26 | 26 | 10 | 9 |

## Matched changes in exact boards

Percentage points, with a descriptive central 95% interval from 4,000 paired resamples of training seeds and commands. Commands share the same boards and prompt styles. The interval does not estimate generalization to new users. [Seed-specific wins, losses and ties](summary.json).

| Model | Change | Two edits | One edit |
| --- | ---: | ---: | ---: |
| toolVSS | scene-repeat | -3.33 [-8.0, 0.0] | -1.73 [-4.13, 0.4] |
| toolVSS | request-scene | 2.0 [-2.67, 8.0] | 1.33 [-0.8, 3.6] |
| toolVSS | request-repeat | -1.33 [-5.33, 1.33] | -0.4 [-2.53, 1.73] |
| wireVSS | scene-repeat | 0.0 [-10.67, 10.67] | -1.73 [-7.2, 3.6] |
| wireVSS | request-scene | 4.0 [-4.67, 14.67] | 1.47 [-2.8, 5.73] |
| wireVSS | request-repeat | 4.0 [-8.0, 19.33] | -0.27 [-4.53, 4.27] |

## Other commands and interruptions

| Model | Single / 250 | All / 300 | Unrelated profile changes | Knowledge / 215 | Mixed / 31 | Interruptions with board and right direction / 108 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| toolVSS-order33-repeat-731 | 145 | 149 | 0 | 158 | 7 | 58 |
| toolVSS-order33-repeat-732 | 148 | 157 | 0 | 161 | 10 | 43 |
| toolVSS-order33-repeat-733 | 144 | 151 | 0 | 156 | 9 | 45 |
| toolVSS-order33-scene-731 | 141 | 143 | 0 | 158 | 9 | 59 |
| toolVSS-order33-scene-732 | 142 | 149 | 0 | 160 | 10 | 37 |
| toolVSS-order33-scene-733 | 141 | 147 | 0 | 157 | 9 | 43 |
| toolVSS-order33-request-731 | 142 | 146 | 0 | 158 | 9 | 60 |
| toolVSS-order33-request-732 | 147 | 155 | 0 | 158 | 10 | 38 |
| toolVSS-order33-request-733 | 145 | 151 | 0 | 157 | 9 | 44 |
| wireVSS-order33-repeat-731 | 159 | 167 | 1 | 196 | 22 | 58 |
| wireVSS-order33-repeat-732 | 151 | 157 | 0 | 196 | 20 | 50 |
| wireVSS-order33-repeat-733 | 149 | 157 | 0 | 198 | 19 | 50 |
| wireVSS-order33-scene-731 | 143 | 147 | 0 | 201 | 21 | 60 |
| wireVSS-order33-scene-732 | 159 | 169 | 0 | 201 | 20 | 48 |
| wireVSS-order33-scene-733 | 144 | 152 | 0 | 201 | 21 | 56 |
| wireVSS-order33-request-731 | 150 | 155 | 1 | 202 | 23 | 59 |
| wireVSS-order33-request-732 | 155 | 169 | 0 | 198 | 20 | 45 |
| wireVSS-order33-request-733 | 152 | 161 | 1 | 198 | 19 | 55 |

## What might flatter this result

These failures motivated the intervention. Developers have seen this panel. The writer uses fictional diagrams with constrained edits. SOL proposed one order of changes. When both orders reach the goal, the text alone may leave order unspecified. No blinded, public-release or human performance claim follows.
