# Learning object references on backward diagrams

[Protocol](https://github.com/ml-circuits-research/wireVM-webmeet/tree/main/tests/lineage/simulation/fit31) · [Counts and paired outcomes](counts.json) · [Recount](../../../scripts/context/fit31/) · [Reference pairs](../references31/) · [Jobs](jobs.json)

The full selected VSS policy chooses calls, arguments and stopping. Each candidate appends one learned argument projection to a frozen parent. Input 1 gives the real world, 5 adds prior requests and 4 adds assistant replies. These single commands have no prior chat. The 300 development requests were inspected before this experiment. Results do not estimate performance on real visitors.

## Matched comparisons

The delta is the mean exact-board difference in percentage points. Each interval uses 4,000 paired bootstrap resamples of the three training draws and 300 shared commands with seed 731. It excludes backbone initialization variability and does not account for families of similar requests. The first two columns show the range of exact successes across seeds, out of 300.

| Input | Random | Contrast | Contrast − random, pp | 95% interval | Contrast − parent, pp | 95% interval |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| toolVSS-input1 | 68 to 75 | 75 to 79 | 1.44 | -0.33 to 3.67 | 18.56 | 14.0 to 23.22 |
| toolVSS-input5 | 53 to 57 | 56 to 58 | 0.44 | -0.89 to 1.78 | 14.0 | 10.0 to 18.0 |
| toolVSS-input4 | 63 to 68 | 67 to 69 | 0.67 | -0.89 to 2.44 | 17.33 | 13.0 to 21.67 |
| wireVSS-input1 | 99 to 108 | 107 to 114 | 2.67 | 0.0 to 5.67 | 22.0 | 17.22 to 27.22 |
| wireVSS-input5 | 106 to 112 | 110 to 113 | 1.0 | -0.67 to 2.89 | 22.78 | 17.67 to 28.11 |
| wireVSS-input4 | 98 to 103 | 110 to 112 | 3.67 | 1.22 to 6.33 | 23.78 | 18.44 to 29.11 |

## Final boards and direct calls

Exact requires the requested final board and no unintended profile change. On the 250 single edits, Tools, Fields and Targets successively require the expected direct tool, property or resize direction, and target object or directed endpoints. These diagnostics count attempted calls even on a refusal. The final board grade stays independent. Won, lost and tied use the same 300 commands against the parent.

| Archive | Accepted | Exact / 300 | Tools | Fields | Targets | Exact / 250 | Exact / 50 | Won | Lost | Tied |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [toolVSS-input1-sum](../exchanges/toolVSS-input1-sum/) | 236 | 21 | 131 | 119 | 22 | 21 | 0 |  |  |  |
| [toolVSS-input1-random-731](toolVSS-input1-random-731/) | 218 | 68 | 129 | 117 | 72 | 68 | 0 | 48 | 1 | 251 |
| [toolVSS-input1-random-732](toolVSS-input1-random-732/) | 217 | 74 | 129 | 117 | 78 | 74 | 0 | 54 | 1 | 245 |
| [toolVSS-input1-random-733](toolVSS-input1-random-733/) | 217 | 75 | 129 | 117 | 79 | 75 | 0 | 55 | 1 | 244 |
| [toolVSS-input1-contrast-731](toolVSS-input1-contrast-731/) | 210 | 75 | 130 | 118 | 80 | 75 | 0 | 56 | 2 | 242 |
| [toolVSS-input1-contrast-732](toolVSS-input1-contrast-732/) | 210 | 79 | 130 | 118 | 83 | 79 | 0 | 60 | 2 | 238 |
| [toolVSS-input1-contrast-733](toolVSS-input1-contrast-733/) | 217 | 76 | 130 | 118 | 80 | 76 | 0 | 56 | 1 | 243 |
| [toolVSS-input5-sum](../exchanges/toolVSS-input5-sum/) | 224 | 15 | 112 | 97 | 17 | 15 | 0 |  |  |  |
| [toolVSS-input5-random-731](toolVSS-input5-random-731/) | 209 | 53 | 113 | 97 | 56 | 53 | 0 | 39 | 1 | 260 |
| [toolVSS-input5-random-732](toolVSS-input5-random-732/) | 208 | 57 | 113 | 97 | 61 | 57 | 0 | 43 | 1 | 256 |
| [toolVSS-input5-random-733](toolVSS-input5-random-733/) | 205 | 57 | 113 | 97 | 61 | 57 | 0 | 43 | 1 | 256 |
| [toolVSS-input5-contrast-731](toolVSS-input5-contrast-731/) | 204 | 56 | 113 | 97 | 60 | 56 | 0 | 42 | 1 | 257 |
| [toolVSS-input5-contrast-732](toolVSS-input5-contrast-732/) | 203 | 57 | 113 | 97 | 60 | 57 | 0 | 43 | 1 | 256 |
| [toolVSS-input5-contrast-733](toolVSS-input5-contrast-733/) | 207 | 58 | 113 | 97 | 62 | 58 | 0 | 44 | 1 | 255 |
| [toolVSS-input4-sum](../exchanges/toolVSS-input4-sum/) | 234 | 16 | 123 | 112 | 18 | 16 | 0 |  |  |  |
| [toolVSS-input4-random-731](toolVSS-input4-random-731/) | 210 | 63 | 126 | 114 | 66 | 63 | 0 | 48 | 1 | 251 |
| [toolVSS-input4-random-732](toolVSS-input4-random-732/) | 211 | 67 | 126 | 114 | 70 | 67 | 0 | 52 | 1 | 247 |
| [toolVSS-input4-random-733](toolVSS-input4-random-733/) | 211 | 68 | 126 | 114 | 71 | 68 | 0 | 52 | 0 | 248 |
| [toolVSS-input4-contrast-731](toolVSS-input4-contrast-731/) | 205 | 68 | 126 | 114 | 71 | 68 | 0 | 52 | 0 | 248 |
| [toolVSS-input4-contrast-732](toolVSS-input4-contrast-732/) | 206 | 67 | 126 | 114 | 70 | 67 | 0 | 51 | 0 | 249 |
| [toolVSS-input4-contrast-733](toolVSS-input4-contrast-733/) | 205 | 69 | 126 | 114 | 72 | 69 | 0 | 53 | 0 | 247 |
| [wireVSS-input1-copied](../exchanges/wireVSS-input1-copied/) | 234 | 45 | 171 | 166 | 48 | 45 | 0 |  |  |  |
| [wireVSS-input1-random-731](wireVSS-input1-random-731/) | 215 | 99 | 170 | 165 | 102 | 98 | 1 | 58 | 4 | 238 |
| [wireVSS-input1-random-732](wireVSS-input1-random-732/) | 217 | 108 | 170 | 165 | 112 | 107 | 1 | 65 | 2 | 233 |
| [wireVSS-input1-random-733](wireVSS-input1-random-733/) | 216 | 102 | 170 | 165 | 105 | 101 | 1 | 60 | 3 | 237 |
| [wireVSS-input1-contrast-731](wireVSS-input1-contrast-731/) | 210 | 114 | 171 | 166 | 117 | 114 | 0 | 72 | 3 | 225 |
| [wireVSS-input1-contrast-732](wireVSS-input1-contrast-732/) | 213 | 112 | 171 | 166 | 115 | 111 | 1 | 71 | 4 | 225 |
| [wireVSS-input1-contrast-733](wireVSS-input1-contrast-733/) | 213 | 107 | 171 | 166 | 110 | 107 | 0 | 66 | 4 | 230 |
| [wireVSS-input5-copied](../exchanges/wireVSS-input5-copied/) | 254 | 43 | 175 | 168 | 45 | 43 | 0 |  |  |  |
| [wireVSS-input5-random-731](wireVSS-input5-random-731/) | 237 | 107 | 175 | 168 | 112 | 107 | 0 | 70 | 6 | 224 |
| [wireVSS-input5-random-732](wireVSS-input5-random-732/) | 235 | 112 | 175 | 168 | 117 | 112 | 0 | 74 | 5 | 221 |
| [wireVSS-input5-random-733](wireVSS-input5-random-733/) | 235 | 106 | 175 | 168 | 113 | 106 | 0 | 68 | 5 | 227 |
| [wireVSS-input5-contrast-731](wireVSS-input5-contrast-731/) | 232 | 110 | 175 | 168 | 115 | 110 | 0 | 72 | 5 | 223 |
| [wireVSS-input5-contrast-732](wireVSS-input5-contrast-732/) | 230 | 113 | 175 | 168 | 118 | 113 | 0 | 76 | 6 | 218 |
| [wireVSS-input5-contrast-733](wireVSS-input5-contrast-733/) | 232 | 111 | 175 | 168 | 117 | 111 | 0 | 74 | 6 | 220 |
| [wireVSS-input4-copied](../exchanges/wireVSS-input4-copied/) | 244 | 40 | 178 | 170 | 42 | 40 | 0 |  |  |  |
| [wireVSS-input4-random-731](wireVSS-input4-random-731/) | 228 | 103 | 178 | 170 | 108 | 103 | 0 | 69 | 6 | 225 |
| [wireVSS-input4-random-732](wireVSS-input4-random-732/) | 226 | 100 | 178 | 170 | 104 | 99 | 1 | 67 | 7 | 226 |
| [wireVSS-input4-random-733](wireVSS-input4-random-733/) | 226 | 98 | 178 | 170 | 104 | 98 | 0 | 61 | 3 | 236 |
| [wireVSS-input4-contrast-731](wireVSS-input4-contrast-731/) | 223 | 110 | 178 | 170 | 115 | 110 | 0 | 76 | 6 | 218 |
| [wireVSS-input4-contrast-732](wireVSS-input4-contrast-732/) | 222 | 112 | 178 | 170 | 116 | 111 | 1 | 78 | 6 | 216 |
| [wireVSS-input4-contrast-733](wireVSS-input4-contrast-733/) | 226 | 112 | 178 | 170 | 116 | 112 | 0 | 78 | 6 | 216 |

## Operation families

Each family has 50 requests. Profile change counts collateral changes over all 300 boards.

| Archive | Colour | Rename | Connect | Scale | Shape | Two edits | Profile change |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [toolVSS-input1-sum](../exchanges/toolVSS-input1-sum/) | 7 | 0 | 2 | 10 | 2 | 0 | 0 |
| [toolVSS-input1-random-731](toolVSS-input1-random-731/) | 23 | 4 | 5 | 29 | 7 | 0 | 0 |
| [toolVSS-input1-random-732](toolVSS-input1-random-732/) | 24 | 4 | 5 | 34 | 7 | 0 | 0 |
| [toolVSS-input1-random-733](toolVSS-input1-random-733/) | 28 | 5 | 5 | 30 | 7 | 0 | 0 |
| [toolVSS-input1-contrast-731](toolVSS-input1-contrast-731/) | 27 | 4 | 2 | 35 | 7 | 0 | 0 |
| [toolVSS-input1-contrast-732](toolVSS-input1-contrast-732/) | 28 | 4 | 3 | 35 | 9 | 0 | 0 |
| [toolVSS-input1-contrast-733](toolVSS-input1-contrast-733/) | 28 | 4 | 4 | 33 | 7 | 0 | 0 |
| [toolVSS-input5-sum](../exchanges/toolVSS-input5-sum/) | 6 | 0 | 1 | 7 | 1 | 0 | 0 |
| [toolVSS-input5-random-731](toolVSS-input5-random-731/) | 19 | 2 | 2 | 26 | 4 | 0 | 0 |
| [toolVSS-input5-random-732](toolVSS-input5-random-732/) | 21 | 2 | 3 | 28 | 3 | 0 | 0 |
| [toolVSS-input5-random-733](toolVSS-input5-random-733/) | 24 | 2 | 1 | 26 | 4 | 0 | 0 |
| [toolVSS-input5-contrast-731](toolVSS-input5-contrast-731/) | 21 | 2 | 1 | 27 | 5 | 0 | 0 |
| [toolVSS-input5-contrast-732](toolVSS-input5-contrast-732/) | 21 | 2 | 1 | 28 | 5 | 0 | 0 |
| [toolVSS-input5-contrast-733](toolVSS-input5-contrast-733/) | 23 | 3 | 1 | 27 | 4 | 0 | 0 |
| [toolVSS-input4-sum](../exchanges/toolVSS-input4-sum/) | 5 | 2 | 0 | 7 | 2 | 0 | 1 |
| [toolVSS-input4-random-731](toolVSS-input4-random-731/) | 21 | 4 | 5 | 26 | 7 | 0 | 1 |
| [toolVSS-input4-random-732](toolVSS-input4-random-732/) | 22 | 4 | 6 | 28 | 7 | 0 | 1 |
| [toolVSS-input4-random-733](toolVSS-input4-random-733/) | 27 | 4 | 3 | 27 | 7 | 0 | 1 |
| [toolVSS-input4-contrast-731](toolVSS-input4-contrast-731/) | 24 | 4 | 3 | 29 | 8 | 0 | 1 |
| [toolVSS-input4-contrast-732](toolVSS-input4-contrast-732/) | 24 | 4 | 3 | 28 | 8 | 0 | 1 |
| [toolVSS-input4-contrast-733](toolVSS-input4-contrast-733/) | 26 | 4 | 4 | 28 | 7 | 0 | 1 |
| [wireVSS-input1-copied](../exchanges/wireVSS-input1-copied/) | 12 | 3 | 6 | 15 | 9 | 0 | 0 |
| [wireVSS-input1-random-731](wireVSS-input1-random-731/) | 33 | 6 | 10 | 28 | 21 | 1 | 0 |
| [wireVSS-input1-random-732](wireVSS-input1-random-732/) | 37 | 8 | 12 | 28 | 22 | 1 | 0 |
| [wireVSS-input1-random-733](wireVSS-input1-random-733/) | 35 | 5 | 11 | 28 | 22 | 1 | 0 |
| [wireVSS-input1-contrast-731](wireVSS-input1-contrast-731/) | 39 | 8 | 13 | 31 | 23 | 0 | 0 |
| [wireVSS-input1-contrast-732](wireVSS-input1-contrast-732/) | 40 | 7 | 12 | 30 | 22 | 1 | 0 |
| [wireVSS-input1-contrast-733](wireVSS-input1-contrast-733/) | 38 | 7 | 12 | 30 | 20 | 0 | 0 |
| [wireVSS-input5-copied](../exchanges/wireVSS-input5-copied/) | 10 | 3 | 7 | 15 | 8 | 0 | 0 |
| [wireVSS-input5-random-731](wireVSS-input5-random-731/) | 30 | 8 | 16 | 32 | 21 | 0 | 0 |
| [wireVSS-input5-random-732](wireVSS-input5-random-732/) | 33 | 8 | 15 | 33 | 23 | 0 | 0 |
| [wireVSS-input5-random-733](wireVSS-input5-random-733/) | 31 | 7 | 14 | 31 | 23 | 0 | 0 |
| [wireVSS-input5-contrast-731](wireVSS-input5-contrast-731/) | 31 | 9 | 15 | 33 | 22 | 0 | 0 |
| [wireVSS-input5-contrast-732](wireVSS-input5-contrast-732/) | 34 | 8 | 14 | 34 | 23 | 0 | 0 |
| [wireVSS-input5-contrast-733](wireVSS-input5-contrast-733/) | 34 | 7 | 14 | 34 | 22 | 0 | 0 |
| [wireVSS-input4-copied](../exchanges/wireVSS-input4-copied/) | 7 | 2 | 7 | 12 | 12 | 0 | 0 |
| [wireVSS-input4-random-731](wireVSS-input4-random-731/) | 27 | 10 | 11 | 33 | 22 | 0 | 0 |
| [wireVSS-input4-random-732](wireVSS-input4-random-732/) | 26 | 9 | 9 | 32 | 23 | 1 | 0 |
| [wireVSS-input4-random-733](wireVSS-input4-random-733/) | 26 | 8 | 11 | 30 | 23 | 0 | 0 |
| [wireVSS-input4-contrast-731](wireVSS-input4-contrast-731/) | 31 | 11 | 11 | 33 | 24 | 0 | 0 |
| [wireVSS-input4-contrast-732](wireVSS-input4-contrast-732/) | 34 | 9 | 11 | 32 | 25 | 1 | 0 |
| [wireVSS-input4-contrast-733](wireVSS-input4-contrast-733/) | 35 | 10 | 11 | 32 | 24 | 0 | 0 |

## Side effects for input 1

The 108 drawing interruptions reuse 32 commands. Board matches the original board-only criterion. Right, opposite and unscored are the next profile answer. The last two columns count changes on Knowledge turns. The same checks for 4 and 5 remain open.

| Archive | Board / 108 | Profile changed | Right | Opposite | Unscored | Single / 215 | Mixed / 31 | Profile changes | Board changes |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [toolVSS-input1-sum](../exchanges/toolVSS-input1-sum/) | 105 | 0 | 45 | 31 | 32 | 156 | 9 | 0 | 0 |
| [toolVSS-input1-random-731](toolVSS-input1-random-731/) | 108 | 0 | 45 | 31 | 32 | 156 | 9 | 0 | 0 |
| [toolVSS-input1-random-732](toolVSS-input1-random-732/) | 105 | 0 | 45 | 31 | 32 | 156 | 9 | 0 | 0 |
| [toolVSS-input1-random-733](toolVSS-input1-random-733/) | 105 | 0 | 45 | 31 | 32 | 156 | 9 | 0 | 0 |
| [toolVSS-input1-contrast-731](toolVSS-input1-contrast-731/) | 105 | 0 | 45 | 31 | 32 | 156 | 9 | 0 | 0 |
| [toolVSS-input1-contrast-732](toolVSS-input1-contrast-732/) | 108 | 0 | 45 | 31 | 32 | 156 | 9 | 0 | 0 |
| [toolVSS-input1-contrast-733](toolVSS-input1-contrast-733/) | 105 | 0 | 45 | 31 | 32 | 156 | 9 | 0 | 0 |
| [wireVSS-input1-copied](../exchanges/wireVSS-input1-copied/) | 108 | 0 | 64 | 39 | 5 | 204 | 23 | 0 | 0 |
| [wireVSS-input1-random-731](wireVSS-input1-random-731/) | 108 | 0 | 64 | 39 | 5 | 204 | 23 | 0 | 0 |
| [wireVSS-input1-random-732](wireVSS-input1-random-732/) | 108 | 0 | 64 | 39 | 5 | 204 | 23 | 0 | 0 |
| [wireVSS-input1-random-733](wireVSS-input1-random-733/) | 108 | 0 | 64 | 39 | 5 | 204 | 23 | 0 | 0 |
| [wireVSS-input1-contrast-731](wireVSS-input1-contrast-731/) | 108 | 0 | 64 | 39 | 5 | 204 | 23 | 0 | 0 |
| [wireVSS-input1-contrast-732](wireVSS-input1-contrast-732/) | 108 | 0 | 64 | 39 | 5 | 204 | 23 | 0 | 0 |
| [wireVSS-input1-contrast-733](wireVSS-input1-contrast-733/) | 108 | 0 | 64 | 39 | 5 | 204 | 23 | 0 | 0 |

## What could flatter these results?

The admitted examples come from synthetic writers and a second reader. Successful round trips may select easier language. Repeated draws of one diagram do not add independent speakers. A gain in editing these boards does not by itself establish better conversation or planning.
