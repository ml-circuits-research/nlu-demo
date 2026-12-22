# Which earlier turns help?

[Protocol](https://github.com/ml-circuits-research/wireVM-webmeet/tree/main/tests/lineage/simulation/exchanges) · [Calls and reader jobs](jobs.json) · [Counts and paired outcomes](five.json) · [Two-turn commands](../../../cases/context/exchanges/drawing-pairs.jsonl) · [Two-turn scores](pairs/counts.json)

Every row is a separate five-pass adaptation of the same parent per architecture. The model selects all calls, arguments and stopping. All panels are visible development. Each conversation follows the model’s own committed state. No combined score. Click the archive name to inspect its logs and training digest.

All conditions include the current request and any calls and observations already made within that request. The primary comparison keeps the real board and profile, including any question text stored there. Input 1 uses the world only, 5 adds past requests, and 4 adds assistant replies in order. Outputs can duplicate the world. This experiment changes both the training and inference representation. It does not compare against the public joint100 checkpoint, which has additional fitted projections.

Inputs 2 (requests) and 3 (whole conversation) are secondary controls. The sequence excludes the world. Anonymous ordinal output keys and the typed legality mask keep references executable. Identical first-decision vectors on four boards are required for these controls. Later operations see their own execution results. This output interface differs from the ordinary world pointers.

## Profile

The first question is supplied. The 108 interviews have 540 scheduled answers. Only the 497 confirmed directions enter the right, opposite and other columns. Other includes neutral, omitted, blocked and over-20 decisions. Later counts only answers 2 to 5. Finished means the fifth answer was committed.

| Archive | Right / 497 | Opposite / 497 | Other / 497 | Right after first / 400 | Right at end / 497 | Finished / 108 |
|---|---:|---:|---:|---:|---:|---:|
| [toolVSS-input1-sum](toolVSS-input1-sum/) | 267 | 169 | 61 | 211 | 265 | 106 |
| [toolVSS-input5-sum](toolVSS-input5-sum/) | 256 | 173 | 68 | 196 | 247 | 105 |
| [toolVSS-input4-sum](toolVSS-input4-sum/) | 253 | 173 | 71 | 198 | 242 | 104 |
| [toolVSS-input2-sum](toolVSS-input2-sum/) | 7 | 2 | 488 | 3 | 17 | 77 |
| [toolVSS-input3-sum](toolVSS-input3-sum/) | 12 | 2 | 483 | 10 | 22 | 85 |
| [wireVSS-input1-copied](wireVSS-input1-copied/) | 240 | 205 | 52 | 192 | 225 | 95 |
| [wireVSS-input5-copied](wireVSS-input5-copied/) | 245 | 184 | 68 | 191 | 230 | 94 |
| [wireVSS-input4-copied](wireVSS-input4-copied/) | 191 | 158 | 148 | 143 | 179 | 48 |
| [wireVSS-input2-copied](wireVSS-input2-copied/) | 22 | 13 | 462 | 18 | 45 | 73 |
| [wireVSS-input3-copied](wireVSS-input3-copied/) | 21 | 22 | 454 | 16 | 53 | 82 |

## Drawing

The 300 independent commands start on six-node boards with no prior messages. The separate interruption test repeats 32 shorter commands across 108 interviews. Return counts the correct direction after the interruption. The same command can contribute to several visitors.

| Archive | Accepted / 300 | Exact / 300 | Exact two edits / 50 | During interview / 108 | Return / 108 | Both / 108 |
|---|---:|---:|---:|---:|---:|---:|
| [toolVSS-input1-sum](toolVSS-input1-sum/) | 236 | 21 | 0 | 105 | 45 | 44 |
| [toolVSS-input5-sum](toolVSS-input5-sum/) | 224 | 15 | 0 | 102 | 62 | 58 |
| [toolVSS-input4-sum](toolVSS-input4-sum/) | 234 | 16 | 0 | 103 | 55 | 53 |
| [toolVSS-input2-sum](toolVSS-input2-sum/) | 197 | 11 | 0 | 39 | 4 | 1 |
| [toolVSS-input3-sum](toolVSS-input3-sum/) | 206 | 9 | 0 | 39 | 3 | 1 |
| [wireVSS-input1-copied](wireVSS-input1-copied/) | 234 | 45 | 0 | 108 | 64 | 64 |
| [wireVSS-input5-copied](wireVSS-input5-copied/) | 254 | 43 | 0 | 104 | 53 | 52 |
| [wireVSS-input4-copied](wireVSS-input4-copied/) | 244 | 40 | 0 | 108 | 55 | 55 |
| [wireVSS-input2-copied](wireVSS-input2-copied/) | 224 | 27 | 0 | 42 | 6 | 2 |
| [wireVSS-input3-copied](wireVSS-input3-copied/) | 230 | 20 | 0 | 45 | 7 | 2 |

## Knowledge

Exact executor reply plus evidence for a cited question. The 31 four-turn conversations include personal memory and sourced facts. Matching all four is stricter than matching one answer.

| Archive | Single / 215 | Turns / 124 | Complete / 31 |
|---|---:|---:|---:|
| [toolVSS-input1-sum](toolVSS-input1-sum/) | 156 | 75 | 9 |
| [toolVSS-input5-sum](toolVSS-input5-sum/) | 164 | 70 | 10 |
| [toolVSS-input4-sum](toolVSS-input4-sum/) | 165 | 71 | 8 |
| [toolVSS-input2-sum](toolVSS-input2-sum/) | 161 | 63 | 5 |
| [toolVSS-input3-sum](toolVSS-input3-sum/) | 162 | 64 | 5 |
| [wireVSS-input1-copied](wireVSS-input1-copied/) | 204 | 108 | 23 |
| [wireVSS-input5-copied](wireVSS-input5-copied/) | 205 | 106 | 20 |
| [wireVSS-input4-copied](wireVSS-input4-copied/) | 204 | 110 | 23 |
| [wireVSS-input2-copied](wireVSS-input2-copied/) | 204 | 104 | 18 |
| [wireVSS-input3-copied](wireVSS-input3-copied/) | 199 | 108 | 20 |

## Additional drawing diagnostic

These prompts use the same generator family as older training examples. Both the first operation and its continuation must have the correct effect. This panel was added after seeing initial board results. [Selection and scoring](../../../scripts/context/exchanges/pairs.md).

| Archive | Select then edit / 200 | Ask then connect / 24 |
|---|---:|---:|
| [toolVSS-input1-sum](pairs/toolVSS-input1-sum.jsonl) | 186 | 12 |
| [toolVSS-input5-sum](pairs/toolVSS-input5-sum.jsonl) | 191 | 12 |
| [toolVSS-input4-sum](pairs/toolVSS-input4-sum.jsonl) | 183 | 15 |
| [wireVSS-input1-copied](pairs/wireVSS-input1-copied.jsonl) | 186 | 19 |
| [wireVSS-input5-copied](pairs/wireVSS-input5-copied.jsonl) | 186 | 20 |
| [wireVSS-input4-copied](pairs/wireVSS-input4-copied.jsonl) | 189 | 20 |

## Paired profile differences

Wins and losses count cases where only one model got the direction right. Intervals are descriptive 95% bootstrap intervals in percentage points, resampling whole visitors 4,000 times with seed 731. They do not measure training variability. Each model has one training seed.

| Archive | Won | Lost | Difference, pp | 95% interval, pp |
|---|---:|---:|---:|---:|
| toolVSS 5-1 | 62 | 73 | -2.2 | -7.0 to 2.6 |
| toolVSS 4-5 | 50 | 53 | -0.6 | -4.8 to 3.9 |
| toolVSS 4-1 | 68 | 82 | -2.8 | -8.2 to 2.6 |
| toolVSS 3-2 | 8 | 3 | +1.0 | -0.4 to 2.5 |
| toolVSS 4-3 | 241 | 0 | +48.5 | 43.8 to 53.1 |
| wireVSS 5-1 | 91 | 86 | +1.0 | -4.0 to 6.1 |
| wireVSS 4-5 | 55 | 109 | -10.9 | -15.7 to -6.1 |
| wireVSS 4-1 | 60 | 109 | -9.9 | -15.0 to -4.9 |
| wireVSS 3-2 | 14 | 15 | -0.2 | -2.3 to 1.8 |
| wireVSS 4-3 | 177 | 7 | +34.2 | 29.8 to 38.7 |

## What can make these results look better?

The opening question and subsequent question choices are arranged for the visitor. The training replay uses correct earlier effects. Several development families overlap the training generator, and repeated commands are correlated. Reaching five answers does not mean the profile is accurate. A supplied question does not test opening a conversation spontaneously.
