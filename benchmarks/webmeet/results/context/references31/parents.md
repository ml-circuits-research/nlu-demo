# Frozen exchange policies

[Frozen protocol](../../../cases/context/references31/) · [All counts](parents.json) · [pworker jobs](parents.jobs.json) · [Attempts](attempts/)

Visible development results. Inputs 1, 5 and 4 include the current world and current request. Input 5 adds earlier user messages. Input 4 adds earlier user and assistant messages in order. A prepared history supplies only the context before the evaluated final request.

## Prepared history

History requires a different object for the two branches. Both, one and neither count pairs. Same end scene includes refusals. Invariant and selection count pairs with both effects correct in the two control groups.

| Archive | Both / 32 | One / 32 | Neither / 32 | Branches / 64 | Same end scene / 32 | Invariant / 8 | Selection / 8 |
|---|---:|---:|---:|---:|---:|---:|---:|
| [toolVSS-input1-sum](runs/toolVSS-input1-sum/) | 0 | 7 | 25 | 7 | 32 | 5 | 6 |
| [toolVSS-input5-sum](runs/toolVSS-input5-sum/) | 1 | 6 | 25 | 8 | 26 | 4 | 6 |
| [toolVSS-input4-sum](runs/toolVSS-input4-sum/) | 0 | 9 | 23 | 9 | 27 | 4 | 6 |
| [wireVSS-input1-copied](runs/wireVSS-input1-copied/) | 0 | 12 | 20 | 12 | 32 | 5 | 4 |
| [wireVSS-input5-copied](runs/wireVSS-input5-copied/) | 1 | 11 | 20 | 13 | 21 | 4 | 4 |
| [wireVSS-input4-copied](runs/wireVSS-input4-copied/) | 0 | 10 | 22 | 10 | 24 | 4 | 7 |

### What changed between the two prepared histories?

Both branches must reach the correct final board. One pair means two separate conversations. Each family has eight pairs.

| Archive | Earlier user mention | Earlier assistant answer | Both speakers | Count interruption |
|---|---:|---:|---:|---:|
| [toolVSS-input1-sum](runs/toolVSS-input1-sum/) | 0 | 0 | 0 | 0 |
| [toolVSS-input5-sum](runs/toolVSS-input5-sum/) | 0 | 0 | 1 | 0 |
| [toolVSS-input4-sum](runs/toolVSS-input4-sum/) | 0 | 0 | 0 | 0 |
| [wireVSS-input1-copied](runs/wireVSS-input1-copied/) | 0 | 0 | 0 | 0 |
| [wireVSS-input5-copied](runs/wireVSS-input5-copied/) | 0 | 0 | 1 | 0 |
| [wireVSS-input4-copied](runs/wireVSS-input4-copied/) | 0 | 0 | 0 | 0 |

## Model conducts the conversation

The policy starts from the board and chooses all operations. Setup counts branches with the correct earlier responses and state. Final counts final effects including accidental recoveries. Passed requires the complete setup and final effect in the same branch. Answer-only pairs are excluded here as specified before fitting.

| Archive | Setup / 48 | Final / 48 | Passed / 48 | Both / 24 | One / 24 | Neither / 24 | Invariant / 8 | Selection / 8 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [toolVSS-input1-sum](runs/toolVSS-input1-sum/) | 14 | 6 | 2 | 0 | 2 | 22 | 0 | 1 |
| [toolVSS-input5-sum](runs/toolVSS-input5-sum/) | 10 | 6 | 2 | 0 | 2 | 22 | 0 | 1 |
| [toolVSS-input4-sum](runs/toolVSS-input4-sum/) | 7 | 6 | 1 | 0 | 1 | 23 | 0 | 1 |
| [wireVSS-input1-copied](runs/wireVSS-input1-copied/) | 20 | 7 | 3 | 0 | 3 | 21 | 0 | 0 |
| [wireVSS-input5-copied](runs/wireVSS-input5-copied/) | 13 | 11 | 2 | 0 | 2 | 22 | 0 | 0 |
| [wireVSS-input4-copied](runs/wireVSS-input4-copied/) | 15 | 7 | 3 | 0 | 3 | 21 | 0 | 0 |
