# Estimating the projection before continued training

[Protocol](https://github.com/ml-circuits-research/wireVM-webmeet/tree/main/tests/lineage/simulation/transfer32/) · [Recount](../../../scripts/context/transfer32/) · [Matched outcomes](counts.json) · [Direct calls](direct.json) · [Jobs](jobs.json)

The projection is estimated once on the original exchange policy and then reused with the three matching web31 backward continuations. Each archive is a single VSS that predicts operations, arguments and STOP. Every result uses the inspected development boards.

## Transfer compared with estimating on the continued policy

Transfer minus [roles32](../roles32/) in percentage points. The last two rows for each model compare the two training tranches within transfer32. Descriptive 95% intervals use 4,000 paired resamples of training seeds and commands. The 50 arrow requests are part of the 250 single edits. Seed-specific wins, losses and ties are in the matched outcomes file.

| Condition | All / 300 | Single / 250 | Connections / 50 | Two edits / 50 |
| --- | ---: | ---: | ---: | ---: |
| toolVSS-transfer32-base-all | 7.0 [3.89, 10.33] | 7.87 [4.27, 11.73] | 0.67 [-8.67, 10.67] | 2.67 [-2.0, 8.67] |
| toolVSS-transfer32-base-linked | 5.0 [1.89, 8.33] | 6.53 [3.2, 10.13] | 10.0 [-1.33, 22.0] | -2.67 [-10.0, 4.0] |
| toolVSS-transfer32-expanded-all | 5.0 [2.0, 8.0] | 6.8 [3.6, 10.27] | -0.67 [-6.0, 4.0] | -4.0 [-10.67, 1.33] |
| toolVSS-transfer32-expanded-linked | 7.78 [4.44, 11.22] | 9.6 [6.0, 13.73] | 7.33 [-1.33, 16.67] | -1.33 [-6.0, 2.67] |
| toolVSS-expanded-vs-base-all | 3.89 [0.89, 6.78] | 5.33 [2.13, 8.8] | 14.67 [2.0, 28.0] | -3.33 [-10.0, 2.0] |
| toolVSS-expanded-vs-base-linked | 2.0 [-0.11, 4.22] | 2.0 [0.0, 4.4] | 3.33 [-3.33, 11.33] | 2.0 [-4.0, 8.0] |
| wireVSS-transfer32-base-all | 20.44 [15.78, 25.33] | 24.13 [18.8, 29.47] | 7.33 [-6.0, 20.67] | 2.0 [-6.0, 9.33] |
| wireVSS-transfer32-base-linked | 16.89 [12.33, 21.56] | 20.0 [14.93, 25.33] | 7.33 [-7.33, 22.67] | 1.33 [-6.0, 9.33] |
| wireVSS-transfer32-expanded-all | 13.33 [9.33, 17.44] | 16.27 [11.73, 20.8] | 7.33 [-2.0, 17.33] | -1.33 [-8.67, 6.0] |
| wireVSS-transfer32-expanded-linked | 8.89 [5.0, 13.0] | 10.13 [5.6, 14.93] | 3.33 [-2.67, 10.0] | 2.67 [-4.0, 10.0] |
| wireVSS-expanded-vs-base-all | 2.11 [-0.78, 5.11] | 3.2 [0.13, 6.4] | 17.33 [4.0, 30.67] | -3.33 [-11.33, 4.0] |
| wireVSS-expanded-vs-base-linked | 1.67 [-1.44, 4.89] | 2.0 [-1.07, 5.2] | 14.0 [0.67, 28.0] | 0.0 [-9.33, 8.67] |

## Original parent with fitted projection

Same counts direct arrow calls with identical endpoints. Both means the intended endpoints in the right order. The final connection grade is independent. Two calls and Both targets refer to the 50 paired edit requests.

| Archive | Exact / 300 | Profile changed | Single / 250 | Same | Both | Connect / 50 | Two calls | Both targets | Two edits / 50 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [toolVSS-transfer32-base-all](toolVSS-transfer32-base-all/) | 80 | 0 | 80 | 14 | 6 | 6 | 23 | 0 | 0 |
| [toolVSS-transfer32-base-linked](toolVSS-transfer32-base-linked/) | 92 | 0 | 92 | 5 | 13 | 13 | 24 | 0 | 0 |
| [toolVSS-transfer32-expanded-all](toolVSS-transfer32-expanded-all/) | 88 | 0 | 88 | 10 | 10 | 10 | 24 | 0 | 0 |
| [toolVSS-transfer32-expanded-linked](toolVSS-transfer32-expanded-linked/) | 95 | 0 | 95 | 2 | 15 | 15 | 23 | 0 | 0 |
| [wireVSS-transfer32-base-all](wireVSS-transfer32-base-all/) | 117 | 0 | 116 | 18 | 14 | 15 | 20 | 2 | 1 |
| [wireVSS-transfer32-base-linked](wireVSS-transfer32-base-linked/) | 126 | 0 | 126 | 8 | 21 | 22 | 20 | 0 | 0 |
| [wireVSS-transfer32-expanded-all](wireVSS-transfer32-expanded-all/) | 123 | 0 | 123 | 15 | 19 | 20 | 20 | 2 | 0 |
| [wireVSS-transfer32-expanded-linked](wireVSS-transfer32-expanded-linked/) | 129 | 0 | 129 | 5 | 25 | 26 | 20 | 0 | 0 |

## Transfer to each continued parent

Same counts direct arrow calls with identical endpoints. Both means the intended endpoints in the right order. The final connection grade is independent. Two calls and Both targets refer to the 50 paired edit requests.

| Archive | Exact / 300 | Profile changed | Single / 250 | Same | Both | Connect / 50 | Two calls | Both targets | Two edits / 50 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [toolVSS-transfer32-base-all-731](toolVSS-transfer32-base-all-731/) | 144 | 2 | 142 | 23 | 10 | 10 | 25 | 3 | 2 |
| [toolVSS-transfer32-base-all-732](toolVSS-transfer32-base-all-732/) | 144 | 1 | 142 | 28 | 9 | 9 | 30 | 3 | 2 |
| [toolVSS-transfer32-base-all-733](toolVSS-transfer32-base-all-733/) | 138 | 2 | 135 | 29 | 9 | 9 | 24 | 3 | 3 |
| [toolVSS-transfer32-base-linked-731](toolVSS-transfer32-base-linked-731/) | 164 | 2 | 161 | 3 | 28 | 28 | 25 | 4 | 3 |
| [toolVSS-transfer32-base-linked-732](toolVSS-transfer32-base-linked-732/) | 163 | 1 | 160 | 4 | 27 | 27 | 30 | 4 | 3 |
| [toolVSS-transfer32-base-linked-733](toolVSS-transfer32-base-linked-733/) | 158 | 2 | 154 | 4 | 27 | 27 | 25 | 4 | 4 |
| [toolVSS-transfer32-expanded-all-731](toolVSS-transfer32-expanded-all-731/) | 156 | 2 | 155 | 14 | 16 | 16 | 25 | 2 | 1 |
| [toolVSS-transfer32-expanded-all-732](toolVSS-transfer32-expanded-all-732/) | 155 | 1 | 155 | 18 | 17 | 17 | 30 | 1 | 0 |
| [toolVSS-transfer32-expanded-all-733](toolVSS-transfer32-expanded-all-733/) | 150 | 2 | 149 | 19 | 17 | 17 | 24 | 1 | 1 |
| [toolVSS-transfer32-expanded-linked-731](toolVSS-transfer32-expanded-linked-731/) | 169 | 2 | 165 | 4 | 27 | 27 | 24 | 5 | 4 |
| [toolVSS-transfer32-expanded-linked-732](toolVSS-transfer32-expanded-linked-732/) | 168 | 1 | 164 | 4 | 29 | 29 | 28 | 5 | 4 |
| [toolVSS-transfer32-expanded-linked-733](toolVSS-transfer32-expanded-linked-733/) | 166 | 2 | 161 | 3 | 31 | 31 | 24 | 5 | 5 |
| [wireVSS-transfer32-base-all-731](wireVSS-transfer32-base-all-731/) | 154 | 1 | 151 | 29 | 15 | 15 | 27 | 4 | 3 |
| [wireVSS-transfer32-base-all-732](wireVSS-transfer32-base-all-732/) | 157 | 1 | 152 | 25 | 15 | 16 | 28 | 7 | 5 |
| [wireVSS-transfer32-base-all-733](wireVSS-transfer32-base-all-733/) | 162 | 1 | 156 | 26 | 15 | 16 | 27 | 8 | 6 |
| [wireVSS-transfer32-base-linked-731](wireVSS-transfer32-base-linked-731/) | 167 | 1 | 163 | 5 | 23 | 24 | 27 | 4 | 4 |
| [wireVSS-transfer32-base-linked-732](wireVSS-transfer32-base-linked-732/) | 166 | 1 | 159 | 6 | 22 | 23 | 28 | 7 | 7 |
| [wireVSS-transfer32-base-linked-733](wireVSS-transfer32-base-linked-733/) | 164 | 1 | 159 | 7 | 18 | 19 | 27 | 5 | 5 |
| [wireVSS-transfer32-expanded-all-731](wireVSS-transfer32-expanded-all-731/) | 165 | 1 | 162 | 12 | 23 | 24 | 27 | 4 | 3 |
| [wireVSS-transfer32-expanded-all-732](wireVSS-transfer32-expanded-all-732/) | 162 | 1 | 159 | 10 | 24 | 25 | 28 | 5 | 3 |
| [wireVSS-transfer32-expanded-all-733](wireVSS-transfer32-expanded-all-733/) | 165 | 1 | 162 | 10 | 23 | 24 | 27 | 5 | 3 |
| [wireVSS-transfer32-expanded-linked-731](wireVSS-transfer32-expanded-linked-731/) | 172 | 1 | 169 | 2 | 31 | 32 | 27 | 3 | 3 |
| [wireVSS-transfer32-expanded-linked-732](wireVSS-transfer32-expanded-linked-732/) | 169 | 1 | 162 | 3 | 27 | 28 | 28 | 7 | 7 |
| [wireVSS-transfer32-expanded-linked-733](wireVSS-transfer32-expanded-linked-733/) | 171 | 1 | 165 | 3 | 26 | 27 | 27 | 6 | 6 |

## Checks on the expanded Linked transfers

The first five counts concern interruptions. The last four concern Knowledge.

| Archive | Board / 108 | Profile changed | Right | Opposite | Unscored | Single / 215 | Mixed / 31 | Profile changes | Board changes |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [toolVSS-transfer32-expanded-linked-731](toolVSS-transfer32-expanded-linked-731/) | 98 | 0 | 53 | 44 | 11 | 156 | 9 | 0 | 0 |
| [toolVSS-transfer32-expanded-linked-732](toolVSS-transfer32-expanded-linked-732/) | 98 | 0 | 36 | 34 | 38 | 160 | 9 | 0 | 0 |
| [toolVSS-transfer32-expanded-linked-733](toolVSS-transfer32-expanded-linked-733/) | 98 | 0 | 63 | 39 | 6 | 160 | 9 | 0 | 0 |
| [wireVSS-transfer32-expanded-linked-731](wireVSS-transfer32-expanded-linked-731/) | 95 | 0 | 58 | 39 | 11 | 199 | 21 | 0 | 0 |
| [wireVSS-transfer32-expanded-linked-732](wireVSS-transfer32-expanded-linked-732/) | 96 | 0 | 51 | 25 | 32 | 196 | 18 | 0 | 0 |
| [wireVSS-transfer32-expanded-linked-733](wireVSS-transfer32-expanded-linked-733/) | 98 | 0 | 54 | 37 | 17 | 200 | 22 | 0 | 0 |

## What could flatter these results?

The earlier results motivated the experiment. Each projection is shared across three continued seeds. The same development commands and original policy are reused. The two training tranches differ in both size and content. This analysis cannot isolate a pure volume effect or characterize unseen visitors. Changes in projection strength may also reflect the scale of the parent logits.

## Final effects by operation

This additional breakdown of the existing board grades follows review 32. Each column covers 50 commands. No node creation requests occur in this panel.

| Archive | Colour | Rename | Connect | Scale | Shape | Two edits |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| toolVSS-transfer32-base-all | 27 | 4 | 6 | 35 | 8 | 0 |
| toolVSS-transfer32-base-all-731 | 34 | 26 | 10 | 40 | 32 | 2 |
| toolVSS-transfer32-base-all-732 | 38 | 21 | 9 | 39 | 35 | 2 |
| toolVSS-transfer32-base-all-733 | 32 | 22 | 9 | 40 | 32 | 3 |
| toolVSS-transfer32-base-linked | 30 | 5 | 13 | 35 | 9 | 0 |
| toolVSS-transfer32-base-linked-731 | 34 | 26 | 28 | 41 | 32 | 3 |
| toolVSS-transfer32-base-linked-732 | 38 | 21 | 27 | 40 | 34 | 3 |
| toolVSS-transfer32-base-linked-733 | 32 | 22 | 27 | 41 | 32 | 4 |
| toolVSS-transfer32-expanded-all | 29 | 5 | 10 | 35 | 9 | 0 |
| toolVSS-transfer32-expanded-all-731 | 35 | 27 | 16 | 41 | 36 | 1 |
| toolVSS-transfer32-expanded-all-732 | 39 | 22 | 17 | 39 | 38 | 0 |
| toolVSS-transfer32-expanded-all-733 | 33 | 23 | 17 | 40 | 36 | 1 |
| toolVSS-transfer32-expanded-linked | 29 | 5 | 15 | 35 | 11 | 0 |
| toolVSS-transfer32-expanded-linked-731 | 35 | 27 | 27 | 41 | 35 | 4 |
| toolVSS-transfer32-expanded-linked-732 | 38 | 21 | 29 | 39 | 37 | 4 |
| toolVSS-transfer32-expanded-linked-733 | 32 | 23 | 31 | 40 | 35 | 5 |
| wireVSS-transfer32-base-all | 40 | 7 | 15 | 30 | 24 | 1 |
| wireVSS-transfer32-base-all-731 | 46 | 22 | 15 | 35 | 33 | 3 |
| wireVSS-transfer32-base-all-732 | 44 | 18 | 16 | 38 | 36 | 5 |
| wireVSS-transfer32-base-all-733 | 42 | 20 | 16 | 40 | 38 | 6 |
| wireVSS-transfer32-base-linked | 41 | 7 | 22 | 32 | 24 | 0 |
| wireVSS-transfer32-base-linked-731 | 47 | 23 | 24 | 36 | 33 | 4 |
| wireVSS-transfer32-base-linked-732 | 44 | 18 | 23 | 39 | 35 | 7 |
| wireVSS-transfer32-base-linked-733 | 42 | 20 | 19 | 41 | 37 | 5 |
| wireVSS-transfer32-expanded-all | 42 | 7 | 20 | 30 | 24 | 0 |
| wireVSS-transfer32-expanded-all-731 | 46 | 24 | 24 | 35 | 33 | 3 |
| wireVSS-transfer32-expanded-all-732 | 43 | 18 | 25 | 38 | 35 | 3 |
| wireVSS-transfer32-expanded-all-733 | 42 | 18 | 24 | 40 | 38 | 3 |
| wireVSS-transfer32-expanded-linked | 42 | 6 | 26 | 31 | 24 | 0 |
| wireVSS-transfer32-expanded-linked-731 | 46 | 23 | 32 | 35 | 33 | 3 |
| wireVSS-transfer32-expanded-linked-732 | 43 | 17 | 28 | 38 | 36 | 7 |
| wireVSS-transfer32-expanded-linked-733 | 42 | 18 | 27 | 40 | 38 | 6 |
