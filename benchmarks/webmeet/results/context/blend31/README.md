# Can both training changes help the same policy?

[Registered comparison](https://github.com/ml-circuits-research/wireVM-webmeet/tree/main/tests/lineage/simulation/blend31/) · [Recount](../../../scripts/context/blend31/) · [Calls](direct.json) · [Matched outcomes](counts.json) · [Jobs](jobs.json)

Each row uses one VSS policy and the full board plus the current request. The pointer is the learned fit31 contrast tensor. Replay and backward use the corresponding web31 continued weights. The combined versions keep both sets of parameters unchanged. Each comparison reuses the same training seed.

## Paired differences on 300 inspected development boards

Entries report the first policy minus the second in percentage points. Descriptive intervals resample three paired training seeds and 300 matched commands together 4,000 times. The same development panel motivated this follow-up. Intervals exclude uncertainty in the original backbone fit and cross-command similarities. Wins, losses and ties compare the exact board outcome in seed order 731, 732 and 733.

| Model | First | Second | Difference, pp | 95% interval | Won | Lost | Tied |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| toolVSS | backward+pointer | replay+pointer | 17.33 | 12.11 to 22.67 | 67 / 57 / 53 | 6 / 6 / 9 | 227 / 237 / 238 |
| toolVSS | replay+pointer | pointer | 0.22 | -2.33 to 2.67 | 1 / 4 / 10 | 7 / 2 / 4 | 292 / 294 / 286 |
| toolVSS | replay+pointer | replay | 18.11 | 13.44 to 22.78 | 50 / 60 / 59 | 2 / 2 / 2 | 248 / 238 / 239 |
| toolVSS | backward+pointer | pointer | 17.56 | 12.67 to 22.33 | 62 / 59 / 59 | 7 / 6 / 9 | 231 / 235 / 232 |
| toolVSS | backward+pointer | backward | 32.67 | 26.78 to 38.11 | 104 / 107 / 100 | 5 / 6 / 6 | 191 / 187 / 194 |
| wireVSS | backward+pointer | replay+pointer | 14.22 | 9.89 to 18.56 | 52 / 46 / 53 | 10 / 8 / 5 | 238 / 246 / 242 |
| wireVSS | replay+pointer | pointer | -1.22 | -3.78 to 1.33 | 9 / 8 / 4 | 14 / 8 / 10 | 277 / 284 / 286 |
| wireVSS | replay+pointer | replay | 20.89 | 16.33 to 25.89 | 67 / 69 / 62 | 3 / 3 / 4 | 230 / 228 / 234 |
| wireVSS | backward+pointer | pointer | 13.0 | 8.67 to 17.22 | 47 / 48 / 48 | 10 / 10 / 6 | 243 / 242 / 246 |
| wireVSS | backward+pointer | backward | 35.56 | 30.22 to 40.67 | 110 / 107 / 111 | 4 / 2 / 2 | 186 / 191 / 187 |

## Exact final boards and direct calls

Accepted and Exact cover all 300 requests. The next four columns cover 250 single edits. Tools, Fields, Objects count successive requirements on the attempted direct call. From, To, Both and Reversed concern directed endpoints on the 50 connection requests. Final effects are graded independently, including the last column for the 50 two-edit messages.

| Archive | Accepted | Exact | Tools | Fields | Objects | Exact / 250 | From | To | Both | Reversed | Exact / 50 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [toolVSS-input1-contrast-731](../fit31/toolVSS-input1-contrast-731/) | 210 | 75 | 130 | 118 | 80 | 75 | 11 | 11 | 2 | 6 | 0 |
| [toolVSS-web31-input1-replay-731](../web31/toolVSS-web31-input1-replay-731/) | 226 | 21 | 127 | 116 | 22 | 21 | 8 | 10 | 3 | 2 | 0 |
| [toolVSS-blend31-input1-replay-731](../blend31/toolVSS-blend31-input1-replay-731/) | 204 | 69 | 127 | 115 | 73 | 69 | 12 | 13 | 2 | 6 | 0 |
| [toolVSS-web31-input1-backward-731](../web31/toolVSS-web31-input1-backward-731/) | 253 | 31 | 203 | 197 | 32 | 31 | 11 | 9 | 2 | 1 | 0 |
| [toolVSS-blend31-input1-backward-731](../blend31/toolVSS-blend31-input1-backward-731/) | 222 | 130 | 204 | 198 | 136 | 129 | 21 | 21 | 4 | 5 | 1 |
| [toolVSS-input1-contrast-732](../fit31/toolVSS-input1-contrast-732/) | 210 | 79 | 130 | 118 | 83 | 79 | 13 | 11 | 3 | 5 | 0 |
| [toolVSS-web31-input1-replay-732](../web31/toolVSS-web31-input1-replay-732/) | 239 | 23 | 134 | 122 | 24 | 23 | 7 | 10 | 2 | 2 | 0 |
| [toolVSS-blend31-input1-replay-732](../blend31/toolVSS-blend31-input1-replay-732/) | 217 | 81 | 135 | 122 | 84 | 81 | 13 | 12 | 3 | 5 | 0 |
| [toolVSS-web31-input1-backward-732](../web31/toolVSS-web31-input1-backward-732/) | 260 | 31 | 209 | 200 | 31 | 30 | 9 | 11 | 2 | 1 | 1 |
| [toolVSS-blend31-input1-backward-732](../blend31/toolVSS-blend31-input1-backward-732/) | 221 | 132 | 209 | 200 | 139 | 132 | 25 | 21 | 4 | 4 | 0 |
| [toolVSS-input1-contrast-733](../fit31/toolVSS-input1-contrast-733/) | 217 | 76 | 130 | 118 | 80 | 76 | 14 | 12 | 4 | 4 | 0 |
| [toolVSS-web31-input1-replay-733](../web31/toolVSS-web31-input1-replay-733/) | 242 | 25 | 135 | 125 | 26 | 25 | 7 | 9 | 4 | 2 | 0 |
| [toolVSS-blend31-input1-replay-733](../blend31/toolVSS-blend31-input1-replay-733/) | 226 | 82 | 133 | 123 | 85 | 82 | 13 | 12 | 4 | 4 | 0 |
| [toolVSS-web31-input1-backward-733](../web31/toolVSS-web31-input1-backward-733/) | 261 | 32 | 205 | 195 | 32 | 31 | 11 | 11 | 4 | 1 | 1 |
| [toolVSS-blend31-input1-backward-733](../blend31/toolVSS-blend31-input1-backward-733/) | 224 | 126 | 205 | 195 | 133 | 126 | 25 | 22 | 4 | 4 | 0 |
| [wireVSS-input1-contrast-731](../fit31/wireVSS-input1-contrast-731/) | 210 | 114 | 171 | 166 | 117 | 114 | 21 | 28 | 11 | 2 | 0 |
| [wireVSS-web31-input1-replay-731](../web31/wireVSS-web31-input1-replay-731/) | 235 | 45 | 171 | 166 | 49 | 45 | 16 | 21 | 6 | 0 | 0 |
| [wireVSS-blend31-input1-replay-731](../blend31/wireVSS-blend31-input1-replay-731/) | 216 | 109 | 171 | 166 | 113 | 109 | 24 | 29 | 14 | 3 | 0 |
| [wireVSS-web31-input1-backward-731](../web31/wireVSS-web31-input1-backward-731/) | 251 | 45 | 213 | 207 | 47 | 45 | 13 | 18 | 2 | 1 | 0 |
| [wireVSS-blend31-input1-backward-731](../blend31/wireVSS-blend31-input1-backward-731/) | 230 | 151 | 213 | 207 | 157 | 150 | 29 | 28 | 14 | 3 | 1 |
| [wireVSS-input1-contrast-732](../fit31/wireVSS-input1-contrast-732/) | 213 | 112 | 171 | 166 | 115 | 111 | 22 | 27 | 11 | 2 | 1 |
| [wireVSS-web31-input1-replay-732](../web31/wireVSS-web31-input1-replay-732/) | 235 | 46 | 177 | 169 | 51 | 46 | 12 | 24 | 6 | 1 | 0 |
| [wireVSS-blend31-input1-replay-732](../blend31/wireVSS-blend31-input1-replay-732/) | 216 | 112 | 177 | 169 | 118 | 112 | 22 | 28 | 12 | 3 | 0 |
| [wireVSS-web31-input1-backward-732](../web31/wireVSS-web31-input1-backward-732/) | 253 | 45 | 210 | 204 | 46 | 44 | 11 | 16 | 1 | 0 | 1 |
| [wireVSS-blend31-input1-backward-732](../blend31/wireVSS-blend31-input1-backward-732/) | 235 | 150 | 210 | 204 | 154 | 146 | 25 | 26 | 11 | 3 | 4 |
| [wireVSS-input1-contrast-733](../fit31/wireVSS-input1-contrast-733/) | 213 | 107 | 171 | 166 | 110 | 107 | 20 | 28 | 10 | 2 | 0 |
| [wireVSS-web31-input1-replay-733](../web31/wireVSS-web31-input1-replay-733/) | 233 | 43 | 164 | 156 | 47 | 43 | 12 | 19 | 5 | 0 | 0 |
| [wireVSS-blend31-input1-replay-733](../blend31/wireVSS-blend31-input1-replay-733/) | 215 | 101 | 164 | 156 | 106 | 101 | 18 | 26 | 10 | 4 | 0 |
| [wireVSS-web31-input1-backward-733](../web31/wireVSS-web31-input1-backward-733/) | 256 | 40 | 209 | 204 | 43 | 40 | 12 | 15 | 1 | 0 | 0 |
| [wireVSS-blend31-input1-backward-733](../blend31/wireVSS-blend31-input1-backward-733/) | 232 | 149 | 209 | 204 | 153 | 145 | 26 | 26 | 11 | 1 | 4 |

## Interruption and Knowledge checks

The first five counts are from 108 interruptions with 32 distinct drawing commands. The last four come from the 246 Knowledge conversations.

| Archive | Board / 108 | Profile changed | Right | Opposite | Unscored | Single / 215 | Mixed / 31 | Profile changes | Board changes |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [toolVSS-input1-contrast-731](../fit31/toolVSS-input1-contrast-731/) | 105 | 0 | 45 | 31 | 32 | 156 | 9 | 0 | 0 |
| [toolVSS-web31-input1-replay-731](../web31/toolVSS-web31-input1-replay-731/) | 105 | 0 | 52 | 46 | 10 | 160 | 10 | 0 | 0 |
| [toolVSS-blend31-input1-replay-731](../blend31/toolVSS-blend31-input1-replay-731/) | 108 | 0 | 52 | 46 | 10 | 160 | 10 | 0 | 0 |
| [toolVSS-web31-input1-backward-731](../web31/toolVSS-web31-input1-backward-731/) | 102 | 0 | 52 | 45 | 11 | 156 | 9 | 0 | 0 |
| [toolVSS-blend31-input1-backward-731](../blend31/toolVSS-blend31-input1-backward-731/) | 102 | 0 | 53 | 44 | 11 | 156 | 9 | 0 | 0 |
| [toolVSS-input1-contrast-732](../fit31/toolVSS-input1-contrast-732/) | 108 | 0 | 45 | 31 | 32 | 156 | 9 | 0 | 0 |
| [toolVSS-web31-input1-replay-732](../web31/toolVSS-web31-input1-replay-732/) | 105 | 0 | 32 | 33 | 43 | 155 | 9 | 0 | 0 |
| [toolVSS-blend31-input1-replay-732](../blend31/toolVSS-blend31-input1-replay-732/) | 108 | 0 | 33 | 32 | 43 | 155 | 9 | 0 | 0 |
| [toolVSS-web31-input1-backward-732](../web31/toolVSS-web31-input1-backward-732/) | 105 | 0 | 37 | 34 | 37 | 160 | 9 | 0 | 0 |
| [toolVSS-blend31-input1-backward-732](../blend31/toolVSS-blend31-input1-backward-732/) | 105 | 0 | 37 | 34 | 37 | 160 | 9 | 0 | 0 |
| [toolVSS-input1-contrast-733](../fit31/toolVSS-input1-contrast-733/) | 105 | 0 | 45 | 31 | 32 | 156 | 9 | 0 | 0 |
| [toolVSS-web31-input1-replay-733](../web31/toolVSS-web31-input1-replay-733/) | 105 | 0 | 68 | 33 | 7 | 157 | 10 | 0 | 0 |
| [toolVSS-blend31-input1-replay-733](../blend31/toolVSS-blend31-input1-replay-733/) | 108 | 0 | 68 | 33 | 7 | 157 | 10 | 0 | 0 |
| [toolVSS-web31-input1-backward-733](../web31/toolVSS-web31-input1-backward-733/) | 102 | 0 | 63 | 39 | 6 | 160 | 9 | 0 | 0 |
| [toolVSS-blend31-input1-backward-733](../blend31/toolVSS-blend31-input1-backward-733/) | 105 | 0 | 63 | 39 | 6 | 160 | 9 | 0 | 0 |
| [wireVSS-input1-contrast-731](../fit31/wireVSS-input1-contrast-731/) | 108 | 0 | 64 | 39 | 5 | 204 | 23 | 0 | 0 |
| [wireVSS-web31-input1-replay-731](../web31/wireVSS-web31-input1-replay-731/) | 108 | 0 | 62 | 36 | 10 | 206 | 20 | 0 | 0 |
| [wireVSS-blend31-input1-replay-731](../blend31/wireVSS-blend31-input1-replay-731/) | 108 | 0 | 62 | 36 | 10 | 206 | 20 | 0 | 0 |
| [wireVSS-web31-input1-backward-731](../web31/wireVSS-web31-input1-backward-731/) | 108 | 0 | 58 | 39 | 11 | 199 | 21 | 0 | 0 |
| [wireVSS-blend31-input1-backward-731](../blend31/wireVSS-blend31-input1-backward-731/) | 108 | 0 | 58 | 39 | 11 | 199 | 21 | 0 | 0 |
| [wireVSS-input1-contrast-732](../fit31/wireVSS-input1-contrast-732/) | 108 | 0 | 64 | 39 | 5 | 204 | 23 | 0 | 0 |
| [wireVSS-web31-input1-replay-732](../web31/wireVSS-web31-input1-replay-732/) | 108 | 0 | 36 | 17 | 55 | 203 | 24 | 0 | 0 |
| [wireVSS-blend31-input1-replay-732](../blend31/wireVSS-blend31-input1-replay-732/) | 108 | 0 | 36 | 17 | 55 | 203 | 24 | 0 | 0 |
| [wireVSS-web31-input1-backward-732](../web31/wireVSS-web31-input1-backward-732/) | 108 | 0 | 53 | 24 | 31 | 196 | 18 | 0 | 0 |
| [wireVSS-blend31-input1-backward-732](../blend31/wireVSS-blend31-input1-backward-732/) | 108 | 0 | 53 | 24 | 31 | 196 | 18 | 0 | 0 |
| [wireVSS-input1-contrast-733](../fit31/wireVSS-input1-contrast-733/) | 108 | 0 | 64 | 39 | 5 | 204 | 23 | 0 | 0 |
| [wireVSS-web31-input1-replay-733](../web31/wireVSS-web31-input1-replay-733/) | 108 | 0 | 59 | 42 | 7 | 202 | 23 | 0 | 0 |
| [wireVSS-blend31-input1-replay-733](../blend31/wireVSS-blend31-input1-replay-733/) | 108 | 0 | 59 | 42 | 7 | 202 | 23 | 0 | 0 |
| [wireVSS-web31-input1-backward-733](../web31/wireVSS-web31-input1-backward-733/) | 108 | 0 | 53 | 37 | 18 | 200 | 22 | 0 | 0 |
| [wireVSS-blend31-input1-backward-733](../blend31/wireVSS-blend31-input1-backward-733/) | 108 | 0 | 53 | 37 | 18 | 200 | 22 | 0 | 0 |

## What could flatter these results?

This follow-up was motivated by visible development results. The synthetic writing, repeated commands, shared training examples and reuse of the original backbones limit the independence of these outcomes. The single-command boards contain no history. The tests do not establish how the combined model behaves with long requests or new users.
