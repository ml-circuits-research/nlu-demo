# Continued training on backward diagrams

[Study](README.md) · [Matched outcomes](counts.json) · [Recount](../../../scripts/context/fit31/)

The two continued fits share the same parent and training schedule for each seed. The same 300 inspected development commands and final-board checks are used throughout.

## Matched comparisons

The delta is the mean exact-board difference in percentage points. Each interval uses 4,000 paired bootstrap resamples of the three training draws and 300 shared commands with seed 731. It excludes backbone initialization variability and does not account for families of similar requests. The first two columns show the range of exact successes across seeds, out of 300.

| Input | Replay | Backward | Backward − replay, pp | 95% interval | Backward − parent, pp | 95% interval |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| toolVSS-web31-input1 | 21 to 25 | 31 to 32 | 2.78 | -0.33 to 6.0 | 3.44 | 0.33 to 6.67 |
| toolVSS-web31-input5 | 18 to 21 | 24 to 28 | 2.56 | -0.44 to 5.56 | 3.89 | 1.0 to 6.78 |
| toolVSS-web31-input4 | 15 to 18 | 28 to 31 | 4.67 | 1.33 to 7.89 | 4.67 | 1.56 to 7.78 |
| wireVSS-web31-input1 | 43 to 46 | 40 to 45 | -0.44 | -4.0 to 3.22 | -0.56 | -4.44 to 3.44 |
| wireVSS-web31-input5 | 34 to 42 | 35 to 46 | 0.33 | -3.89 to 4.33 | -1.0 | -5.33 to 3.44 |
| wireVSS-web31-input4 | 39 to 41 | 38 to 45 | 0.22 | -3.22 to 3.67 | 0.22 | -3.22 to 3.89 |

## Final boards and direct calls

Exact requires the requested final board and no unintended profile change. On the 250 single edits, Tools, Fields and Targets successively require the expected direct tool, property or resize direction, and target object or directed endpoints. These diagnostics count attempted calls even on a refusal. The final board grade stays independent. Won, lost and tied use the same 300 commands against the parent.

| Archive | Accepted | Exact / 300 | Tools | Fields | Targets | Exact / 250 | Exact / 50 | Won | Lost | Tied |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [toolVSS-input1-sum](../exchanges/toolVSS-input1-sum/) | 236 | 21 | 131 | 119 | 22 | 21 | 0 |  |  |  |
| [toolVSS-web31-input1-replay-731](toolVSS-web31-input1-replay-731/) | 226 | 21 | 127 | 116 | 22 | 21 | 0 | 2 | 2 | 296 |
| [toolVSS-web31-input1-replay-732](toolVSS-web31-input1-replay-732/) | 239 | 23 | 134 | 122 | 24 | 23 | 0 | 3 | 1 | 296 |
| [toolVSS-web31-input1-replay-733](toolVSS-web31-input1-replay-733/) | 242 | 25 | 135 | 125 | 26 | 25 | 0 | 7 | 3 | 290 |
| [toolVSS-web31-input1-backward-731](toolVSS-web31-input1-backward-731/) | 253 | 31 | 203 | 197 | 32 | 31 | 0 | 19 | 9 | 272 |
| [toolVSS-web31-input1-backward-732](toolVSS-web31-input1-backward-732/) | 260 | 31 | 209 | 200 | 31 | 30 | 1 | 20 | 10 | 270 |
| [toolVSS-web31-input1-backward-733](toolVSS-web31-input1-backward-733/) | 261 | 32 | 205 | 195 | 32 | 31 | 1 | 18 | 7 | 275 |
| [toolVSS-input5-sum](../exchanges/toolVSS-input5-sum/) | 224 | 15 | 112 | 97 | 17 | 15 | 0 |  |  |  |
| [toolVSS-web31-input5-replay-731](toolVSS-web31-input5-replay-731/) | 239 | 18 | 119 | 104 | 19 | 18 | 0 | 4 | 1 | 295 |
| [toolVSS-web31-input5-replay-732](toolVSS-web31-input5-replay-732/) | 233 | 18 | 116 | 102 | 19 | 18 | 0 | 4 | 1 | 295 |
| [toolVSS-web31-input5-replay-733](toolVSS-web31-input5-replay-733/) | 239 | 21 | 121 | 107 | 23 | 21 | 0 | 6 | 0 | 294 |
| [toolVSS-web31-input5-backward-731](toolVSS-web31-input5-backward-731/) | 261 | 28 | 202 | 192 | 30 | 28 | 0 | 17 | 4 | 279 |
| [toolVSS-web31-input5-backward-732](toolVSS-web31-input5-backward-732/) | 263 | 28 | 209 | 200 | 30 | 28 | 0 | 18 | 5 | 277 |
| [toolVSS-web31-input5-backward-733](toolVSS-web31-input5-backward-733/) | 259 | 24 | 199 | 185 | 25 | 24 | 0 | 14 | 5 | 281 |
| [toolVSS-input4-sum](../exchanges/toolVSS-input4-sum/) | 234 | 16 | 123 | 112 | 18 | 16 | 0 |  |  |  |
| [toolVSS-web31-input4-replay-731](toolVSS-web31-input4-replay-731/) | 233 | 18 | 124 | 107 | 19 | 18 | 0 | 2 | 0 | 298 |
| [toolVSS-web31-input4-replay-732](toolVSS-web31-input4-replay-732/) | 235 | 15 | 127 | 109 | 17 | 15 | 0 | 0 | 1 | 299 |
| [toolVSS-web31-input4-replay-733](toolVSS-web31-input4-replay-733/) | 239 | 15 | 121 | 107 | 17 | 15 | 0 | 1 | 2 | 297 |
| [toolVSS-web31-input4-backward-731](toolVSS-web31-input4-backward-731/) | 251 | 28 | 203 | 189 | 29 | 28 | 0 | 18 | 6 | 276 |
| [toolVSS-web31-input4-backward-732](toolVSS-web31-input4-backward-732/) | 264 | 31 | 206 | 195 | 32 | 31 | 0 | 20 | 5 | 275 |
| [toolVSS-web31-input4-backward-733](toolVSS-web31-input4-backward-733/) | 252 | 31 | 197 | 184 | 31 | 31 | 0 | 21 | 6 | 273 |
| [wireVSS-input1-copied](../exchanges/wireVSS-input1-copied/) | 234 | 45 | 171 | 166 | 48 | 45 | 0 |  |  |  |
| [wireVSS-web31-input1-replay-731](wireVSS-web31-input1-replay-731/) | 235 | 45 | 171 | 166 | 49 | 45 | 0 | 9 | 9 | 282 |
| [wireVSS-web31-input1-replay-732](wireVSS-web31-input1-replay-732/) | 235 | 46 | 177 | 169 | 51 | 46 | 0 | 7 | 6 | 287 |
| [wireVSS-web31-input1-replay-733](wireVSS-web31-input1-replay-733/) | 233 | 43 | 164 | 156 | 47 | 43 | 0 | 3 | 5 | 292 |
| [wireVSS-web31-input1-backward-731](wireVSS-web31-input1-backward-731/) | 251 | 45 | 213 | 207 | 47 | 45 | 0 | 17 | 17 | 266 |
| [wireVSS-web31-input1-backward-732](wireVSS-web31-input1-backward-732/) | 253 | 45 | 210 | 204 | 46 | 44 | 1 | 22 | 22 | 256 |
| [wireVSS-web31-input1-backward-733](wireVSS-web31-input1-backward-733/) | 256 | 40 | 209 | 204 | 43 | 40 | 0 | 18 | 23 | 259 |
| [wireVSS-input5-copied](../exchanges/wireVSS-input5-copied/) | 254 | 43 | 175 | 168 | 45 | 43 | 0 |  |  |  |
| [wireVSS-web31-input5-replay-731](wireVSS-web31-input5-replay-731/) | 254 | 41 | 176 | 168 | 42 | 41 | 0 | 8 | 10 | 282 |
| [wireVSS-web31-input5-replay-732](wireVSS-web31-input5-replay-732/) | 240 | 34 | 162 | 154 | 37 | 34 | 0 | 4 | 13 | 283 |
| [wireVSS-web31-input5-replay-733](wireVSS-web31-input5-replay-733/) | 243 | 42 | 169 | 163 | 44 | 42 | 0 | 7 | 8 | 285 |
| [wireVSS-web31-input5-backward-731](wireVSS-web31-input5-backward-731/) | 254 | 46 | 215 | 212 | 46 | 44 | 2 | 25 | 22 | 253 |
| [wireVSS-web31-input5-backward-732](wireVSS-web31-input5-backward-732/) | 264 | 39 | 212 | 208 | 41 | 38 | 1 | 19 | 23 | 258 |
| [wireVSS-web31-input5-backward-733](wireVSS-web31-input5-backward-733/) | 255 | 35 | 209 | 206 | 35 | 34 | 1 | 15 | 23 | 262 |
| [wireVSS-input4-copied](../exchanges/wireVSS-input4-copied/) | 244 | 40 | 178 | 170 | 42 | 40 | 0 |  |  |  |
| [wireVSS-web31-input4-replay-731](wireVSS-web31-input4-replay-731/) | 247 | 40 | 179 | 174 | 42 | 40 | 0 | 7 | 7 | 286 |
| [wireVSS-web31-input4-replay-732](wireVSS-web31-input4-replay-732/) | 247 | 41 | 167 | 162 | 42 | 41 | 0 | 11 | 10 | 279 |
| [wireVSS-web31-input4-replay-733](wireVSS-web31-input4-replay-733/) | 246 | 39 | 178 | 168 | 41 | 39 | 0 | 6 | 7 | 287 |
| [wireVSS-web31-input4-backward-731](wireVSS-web31-input4-backward-731/) | 256 | 45 | 214 | 210 | 48 | 45 | 0 | 19 | 14 | 267 |
| [wireVSS-web31-input4-backward-732](wireVSS-web31-input4-backward-732/) | 262 | 39 | 210 | 206 | 42 | 39 | 0 | 17 | 18 | 265 |
| [wireVSS-web31-input4-backward-733](wireVSS-web31-input4-backward-733/) | 256 | 38 | 207 | 204 | 41 | 37 | 1 | 14 | 16 | 270 |

## Operation families

Each family has 50 requests. Profile change counts collateral changes over all 300 boards.

| Archive | Colour | Rename | Connect | Scale | Shape | Two edits | Profile change |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [toolVSS-input1-sum](../exchanges/toolVSS-input1-sum/) | 7 | 0 | 2 | 10 | 2 | 0 | 0 |
| [toolVSS-web31-input1-replay-731](toolVSS-web31-input1-replay-731/) | 6 | 1 | 3 | 9 | 2 | 0 | 0 |
| [toolVSS-web31-input1-replay-732](toolVSS-web31-input1-replay-732/) | 7 | 2 | 2 | 10 | 2 | 0 | 0 |
| [toolVSS-web31-input1-replay-733](toolVSS-web31-input1-replay-733/) | 7 | 2 | 4 | 9 | 3 | 0 | 1 |
| [toolVSS-web31-input1-backward-731](toolVSS-web31-input1-backward-731/) | 6 | 5 | 2 | 9 | 9 | 0 | 2 |
| [toolVSS-web31-input1-backward-732](toolVSS-web31-input1-backward-732/) | 6 | 4 | 2 | 9 | 9 | 1 | 1 |
| [toolVSS-web31-input1-backward-733](toolVSS-web31-input1-backward-733/) | 6 | 4 | 4 | 9 | 8 | 1 | 2 |
| [toolVSS-input5-sum](../exchanges/toolVSS-input5-sum/) | 6 | 0 | 1 | 7 | 1 | 0 | 0 |
| [toolVSS-web31-input5-replay-731](toolVSS-web31-input5-replay-731/) | 5 | 2 | 2 | 7 | 2 | 0 | 0 |
| [toolVSS-web31-input5-replay-732](toolVSS-web31-input5-replay-732/) | 5 | 2 | 2 | 7 | 2 | 0 | 0 |
| [toolVSS-web31-input5-replay-733](toolVSS-web31-input5-replay-733/) | 6 | 2 | 2 | 9 | 2 | 0 | 0 |
| [toolVSS-web31-input5-backward-731](toolVSS-web31-input5-backward-731/) | 4 | 4 | 1 | 12 | 7 | 0 | 1 |
| [toolVSS-web31-input5-backward-732](toolVSS-web31-input5-backward-732/) | 5 | 4 | 1 | 12 | 6 | 0 | 0 |
| [toolVSS-web31-input5-backward-733](toolVSS-web31-input5-backward-733/) | 4 | 2 | 1 | 11 | 6 | 0 | 1 |
| [toolVSS-input4-sum](../exchanges/toolVSS-input4-sum/) | 5 | 2 | 0 | 7 | 2 | 0 | 1 |
| [toolVSS-web31-input4-replay-731](toolVSS-web31-input4-replay-731/) | 5 | 2 | 2 | 7 | 2 | 0 | 0 |
| [toolVSS-web31-input4-replay-732](toolVSS-web31-input4-replay-732/) | 5 | 2 | 0 | 7 | 1 | 0 | 0 |
| [toolVSS-web31-input4-replay-733](toolVSS-web31-input4-replay-733/) | 6 | 1 | 0 | 7 | 1 | 0 | 0 |
| [toolVSS-web31-input4-backward-731](toolVSS-web31-input4-backward-731/) | 3 | 5 | 2 | 12 | 6 | 0 | 2 |
| [toolVSS-web31-input4-backward-732](toolVSS-web31-input4-backward-732/) | 6 | 5 | 2 | 12 | 6 | 0 | 1 |
| [toolVSS-web31-input4-backward-733](toolVSS-web31-input4-backward-733/) | 6 | 6 | 2 | 11 | 6 | 0 | 2 |
| [wireVSS-input1-copied](../exchanges/wireVSS-input1-copied/) | 12 | 3 | 6 | 15 | 9 | 0 | 0 |
| [wireVSS-web31-input1-replay-731](wireVSS-web31-input1-replay-731/) | 10 | 2 | 6 | 15 | 12 | 0 | 0 |
| [wireVSS-web31-input1-replay-732](wireVSS-web31-input1-replay-732/) | 13 | 2 | 6 | 15 | 10 | 0 | 0 |
| [wireVSS-web31-input1-replay-733](wireVSS-web31-input1-replay-733/) | 12 | 2 | 5 | 15 | 9 | 0 | 0 |
| [wireVSS-web31-input1-backward-731](wireVSS-web31-input1-backward-731/) | 12 | 7 | 3 | 13 | 10 | 0 | 1 |
| [wireVSS-web31-input1-backward-732](wireVSS-web31-input1-backward-732/) | 12 | 6 | 1 | 11 | 14 | 1 | 1 |
| [wireVSS-web31-input1-backward-733](wireVSS-web31-input1-backward-733/) | 10 | 8 | 1 | 13 | 8 | 0 | 1 |
| [wireVSS-input5-copied](../exchanges/wireVSS-input5-copied/) | 10 | 3 | 7 | 15 | 8 | 0 | 0 |
| [wireVSS-web31-input5-replay-731](wireVSS-web31-input5-replay-731/) | 8 | 2 | 7 | 15 | 9 | 0 | 0 |
| [wireVSS-web31-input5-replay-732](wireVSS-web31-input5-replay-732/) | 8 | 4 | 6 | 9 | 7 | 0 | 0 |
| [wireVSS-web31-input5-replay-733](wireVSS-web31-input5-replay-733/) | 8 | 3 | 7 | 14 | 10 | 0 | 0 |
| [wireVSS-web31-input5-backward-731](wireVSS-web31-input5-backward-731/) | 10 | 6 | 3 | 13 | 12 | 2 | 0 |
| [wireVSS-web31-input5-backward-732](wireVSS-web31-input5-backward-732/) | 7 | 7 | 5 | 13 | 6 | 1 | 0 |
| [wireVSS-web31-input5-backward-733](wireVSS-web31-input5-backward-733/) | 7 | 4 | 4 | 14 | 5 | 1 | 0 |
| [wireVSS-input4-copied](../exchanges/wireVSS-input4-copied/) | 7 | 2 | 7 | 12 | 12 | 0 | 0 |
| [wireVSS-web31-input4-replay-731](wireVSS-web31-input4-replay-731/) | 7 | 4 | 5 | 14 | 10 | 0 | 0 |
| [wireVSS-web31-input4-replay-732](wireVSS-web31-input4-replay-732/) | 7 | 4 | 8 | 15 | 7 | 0 | 0 |
| [wireVSS-web31-input4-replay-733](wireVSS-web31-input4-replay-733/) | 8 | 2 | 8 | 14 | 7 | 0 | 0 |
| [wireVSS-web31-input4-backward-731](wireVSS-web31-input4-backward-731/) | 12 | 6 | 5 | 13 | 9 | 0 | 0 |
| [wireVSS-web31-input4-backward-732](wireVSS-web31-input4-backward-732/) | 8 | 5 | 5 | 10 | 11 | 0 | 0 |
| [wireVSS-web31-input4-backward-733](wireVSS-web31-input4-backward-733/) | 10 | 3 | 5 | 11 | 8 | 1 | 0 |

## Side effects for input 1

The 108 drawing interruptions reuse 32 commands. Board matches the original board-only criterion. Right, opposite and unscored are the next profile answer. The last two columns count changes on Knowledge turns. The same checks for 4 and 5 remain open.

| Archive | Board / 108 | Profile changed | Right | Opposite | Unscored | Single / 215 | Mixed / 31 | Profile changes | Board changes |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [toolVSS-input1-sum](../exchanges/toolVSS-input1-sum/) | 105 | 0 | 45 | 31 | 32 | 156 | 9 | 0 | 0 |
| [toolVSS-web31-input1-replay-731](toolVSS-web31-input1-replay-731/) | 105 | 0 | 52 | 46 | 10 | 160 | 10 | 0 | 0 |
| [toolVSS-web31-input1-replay-732](toolVSS-web31-input1-replay-732/) | 105 | 0 | 32 | 33 | 43 | 155 | 9 | 0 | 0 |
| [toolVSS-web31-input1-replay-733](toolVSS-web31-input1-replay-733/) | 105 | 0 | 68 | 33 | 7 | 157 | 10 | 0 | 0 |
| [toolVSS-web31-input1-backward-731](toolVSS-web31-input1-backward-731/) | 102 | 0 | 52 | 45 | 11 | 156 | 9 | 0 | 0 |
| [toolVSS-web31-input1-backward-732](toolVSS-web31-input1-backward-732/) | 105 | 0 | 37 | 34 | 37 | 160 | 9 | 0 | 0 |
| [toolVSS-web31-input1-backward-733](toolVSS-web31-input1-backward-733/) | 102 | 0 | 63 | 39 | 6 | 160 | 9 | 0 | 0 |
| [wireVSS-input1-copied](../exchanges/wireVSS-input1-copied/) | 108 | 0 | 64 | 39 | 5 | 204 | 23 | 0 | 0 |
| [wireVSS-web31-input1-replay-731](wireVSS-web31-input1-replay-731/) | 108 | 0 | 62 | 36 | 10 | 206 | 20 | 0 | 0 |
| [wireVSS-web31-input1-replay-732](wireVSS-web31-input1-replay-732/) | 108 | 0 | 36 | 17 | 55 | 203 | 24 | 0 | 0 |
| [wireVSS-web31-input1-replay-733](wireVSS-web31-input1-replay-733/) | 108 | 0 | 59 | 42 | 7 | 202 | 23 | 0 | 0 |
| [wireVSS-web31-input1-backward-731](wireVSS-web31-input1-backward-731/) | 108 | 0 | 58 | 39 | 11 | 199 | 21 | 0 | 0 |
| [wireVSS-web31-input1-backward-732](wireVSS-web31-input1-backward-732/) | 108 | 0 | 53 | 24 | 31 | 196 | 18 | 0 | 0 |
| [wireVSS-web31-input1-backward-733](wireVSS-web31-input1-backward-733/) | 108 | 0 | 53 | 37 | 18 | 200 | 22 | 0 | 0 |

## What could flatter these results?

The admitted examples come from synthetic writers and a second reader. Successful round trips may select easier language. Repeated draws of one diagram do not add independent speakers. A gain in editing these boards does not by itself establish better conversation or planning.
