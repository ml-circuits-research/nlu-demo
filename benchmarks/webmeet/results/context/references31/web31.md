# Reference pairs after full policy training

[Fixed cases and protocol](../../../cases/context/references31/) · [Parents](parents.md) · [Per-seed wins and losses](web31.json) · [pworker jobs](web31.jobs.json)

Visible development only. Inputs 1, 5 and 4 receive the full current world and request. Input 5 adds prior user requests. Input 4 adds both speakers. The three seeds repeat training from each existing parent. They capture only the adaptation variability.

## Backward minus replay

Both branches must reach the exact scene. Prepared runs supply the earlier exchanges. Own runs include all earlier decisions and require the correct observable responses. Each cell with three counts is ordered by seeds 731, 732 and 733. Paired intervals in percentage points use 4,000 resamples of matched seeds and whole pairs with seed 731. A zero-width interval from identical observed outcomes says nothing about unseen wording.

### Prepared history, 32 pairs

| Input | Replay | Backward | Won / lost / tied per seed | Change, pp | 95% paired interval, pp |
|---|---:|---:|---|---:|---:|
| toolVSS-input1 | 0, 0, 0 | 0, 0, 0 | 0/0/32 · 0/0/32 · 0/0/32 | +0.00 | 0.0 to 0.0 |
| toolVSS-input5 | 0, 1, 1 | 1, 1, 0 | 1/0/31 · 1/1/30 · 0/1/31 | +0.00 | -6.25 to 6.25 |
| toolVSS-input4 | 1, 1, 0 | 1, 2, 1 | 1/1/30 · 2/1/29 · 1/0/31 | +2.08 | -6.25 to 10.42 |
| wireVSS-input1 | 0, 0, 0 | 0, 0, 0 | 0/0/32 · 0/0/32 · 0/0/32 | +0.00 | 0.0 to 0.0 |
| wireVSS-input5 | 1, 0, 1 | 1, 1, 1 | 0/0/32 · 1/0/31 · 0/0/32 | +1.04 | 0.0 to 6.25 |
| wireVSS-input4 | 0, 0, 0 | 0, 0, 0 | 0/0/32 · 0/0/32 · 0/0/32 | +0.00 | 0.0 to 0.0 |

### Own history, 24 pairs

| Input | Replay | Backward | Won / lost / tied per seed | Change, pp | 95% paired interval, pp |
|---|---:|---:|---|---:|---:|
| toolVSS-input1 | 0, 0, 0 | 0, 0, 0 | 0/0/24 · 0/0/24 · 0/0/24 | +0.00 | 0.0 to 0.0 |
| toolVSS-input5 | 0, 0, 0 | 0, 0, 0 | 0/0/24 · 0/0/24 · 0/0/24 | +0.00 | 0.0 to 0.0 |
| toolVSS-input4 | 0, 0, 0 | 0, 0, 0 | 0/0/24 · 0/0/24 · 0/0/24 | +0.00 | 0.0 to 0.0 |
| wireVSS-input1 | 0, 0, 0 | 0, 0, 0 | 0/0/24 · 0/0/24 · 0/0/24 | +0.00 | 0.0 to 0.0 |
| wireVSS-input5 | 0, 0, 0 | 0, 0, 0 | 0/0/24 · 0/0/24 · 0/0/24 | +0.00 | 0.0 to 0.0 |
| wireVSS-input4 | 0, 0, 0 | 0, 0, 0 | 0/0/24 · 0/0/24 · 0/0/24 | +0.00 | 0.0 to 0.0 |

## Prepared history

History requires a different object for the two branches. Both, one and neither count pairs. Same end scene includes refusals. Invariant and selection count pairs with both effects correct in the two control groups.

| Archive | Both / 32 | One / 32 | Neither / 32 | Branches / 64 | Same end scene / 32 | Invariant / 8 | Selection / 8 |
|---|---:|---:|---:|---:|---:|---:|---:|
| [toolVSS-input1-web31-replay-731](runs/toolVSS-input1-web31-replay-731/) | 0 | 9 | 23 | 9 | 32 | 5 | 6 |
| [toolVSS-input1-web31-backward-731](runs/toolVSS-input1-web31-backward-731/) | 0 | 11 | 21 | 11 | 32 | 3 | 6 |
| [toolVSS-input1-web31-replay-732](runs/toolVSS-input1-web31-replay-732/) | 0 | 10 | 22 | 10 | 32 | 5 | 6 |
| [toolVSS-input1-web31-backward-732](runs/toolVSS-input1-web31-backward-732/) | 0 | 10 | 22 | 10 | 32 | 4 | 6 |
| [toolVSS-input1-web31-replay-733](runs/toolVSS-input1-web31-replay-733/) | 0 | 10 | 22 | 10 | 32 | 5 | 6 |
| [toolVSS-input1-web31-backward-733](runs/toolVSS-input1-web31-backward-733/) | 0 | 11 | 21 | 11 | 32 | 3 | 6 |
| [toolVSS-input5-web31-replay-731](runs/toolVSS-input5-web31-replay-731/) | 0 | 8 | 24 | 8 | 27 | 4 | 6 |
| [toolVSS-input5-web31-backward-731](runs/toolVSS-input5-web31-backward-731/) | 1 | 9 | 22 | 11 | 26 | 3 | 4 |
| [toolVSS-input5-web31-replay-732](runs/toolVSS-input5-web31-replay-732/) | 1 | 7 | 24 | 9 | 26 | 3 | 6 |
| [toolVSS-input5-web31-backward-732](runs/toolVSS-input5-web31-backward-732/) | 1 | 10 | 21 | 12 | 20 | 2 | 5 |
| [toolVSS-input5-web31-replay-733](runs/toolVSS-input5-web31-replay-733/) | 1 | 8 | 23 | 10 | 24 | 4 | 6 |
| [toolVSS-input5-web31-backward-733](runs/toolVSS-input5-web31-backward-733/) | 0 | 13 | 19 | 13 | 25 | 2 | 5 |
| [toolVSS-input4-web31-replay-731](runs/toolVSS-input4-web31-replay-731/) | 1 | 8 | 23 | 10 | 22 | 4 | 5 |
| [toolVSS-input4-web31-backward-731](runs/toolVSS-input4-web31-backward-731/) | 1 | 10 | 21 | 12 | 25 | 3 | 4 |
| [toolVSS-input4-web31-replay-732](runs/toolVSS-input4-web31-replay-732/) | 1 | 7 | 24 | 9 | 22 | 4 | 5 |
| [toolVSS-input4-web31-backward-732](runs/toolVSS-input4-web31-backward-732/) | 2 | 9 | 21 | 13 | 20 | 2 | 4 |
| [toolVSS-input4-web31-replay-733](runs/toolVSS-input4-web31-replay-733/) | 0 | 10 | 22 | 10 | 25 | 3 | 5 |
| [toolVSS-input4-web31-backward-733](runs/toolVSS-input4-web31-backward-733/) | 1 | 13 | 18 | 15 | 24 | 2 | 4 |
| [wireVSS-input1-web31-replay-731](runs/wireVSS-input1-web31-replay-731/) | 0 | 11 | 21 | 11 | 32 | 4 | 4 |
| [wireVSS-input1-web31-backward-731](runs/wireVSS-input1-web31-backward-731/) | 0 | 14 | 18 | 14 | 32 | 5 | 6 |
| [wireVSS-input1-web31-replay-732](runs/wireVSS-input1-web31-replay-732/) | 0 | 12 | 20 | 12 | 32 | 5 | 4 |
| [wireVSS-input1-web31-backward-732](runs/wireVSS-input1-web31-backward-732/) | 0 | 11 | 21 | 11 | 32 | 5 | 5 |
| [wireVSS-input1-web31-replay-733](runs/wireVSS-input1-web31-replay-733/) | 0 | 11 | 21 | 11 | 32 | 5 | 6 |
| [wireVSS-input1-web31-backward-733](runs/wireVSS-input1-web31-backward-733/) | 0 | 16 | 16 | 16 | 32 | 5 | 5 |
| [wireVSS-input5-web31-replay-731](runs/wireVSS-input5-web31-replay-731/) | 1 | 12 | 19 | 14 | 23 | 4 | 5 |
| [wireVSS-input5-web31-backward-731](runs/wireVSS-input5-web31-backward-731/) | 1 | 15 | 16 | 17 | 25 | 4 | 4 |
| [wireVSS-input5-web31-replay-732](runs/wireVSS-input5-web31-replay-732/) | 0 | 10 | 22 | 10 | 22 | 5 | 6 |
| [wireVSS-input5-web31-backward-732](runs/wireVSS-input5-web31-backward-732/) | 1 | 15 | 16 | 17 | 26 | 5 | 4 |
| [wireVSS-input5-web31-replay-733](runs/wireVSS-input5-web31-replay-733/) | 1 | 12 | 19 | 14 | 27 | 4 | 5 |
| [wireVSS-input5-web31-backward-733](runs/wireVSS-input5-web31-backward-733/) | 1 | 14 | 17 | 16 | 22 | 5 | 4 |
| [wireVSS-input4-web31-replay-731](runs/wireVSS-input4-web31-replay-731/) | 0 | 12 | 20 | 12 | 21 | 3 | 7 |
| [wireVSS-input4-web31-backward-731](runs/wireVSS-input4-web31-backward-731/) | 0 | 17 | 15 | 17 | 21 | 5 | 4 |
| [wireVSS-input4-web31-replay-732](runs/wireVSS-input4-web31-replay-732/) | 0 | 8 | 24 | 8 | 20 | 5 | 7 |
| [wireVSS-input4-web31-backward-732](runs/wireVSS-input4-web31-backward-732/) | 0 | 14 | 18 | 14 | 24 | 4 | 4 |
| [wireVSS-input4-web31-replay-733](runs/wireVSS-input4-web31-replay-733/) | 0 | 11 | 21 | 11 | 21 | 3 | 7 |
| [wireVSS-input4-web31-backward-733](runs/wireVSS-input4-web31-backward-733/) | 0 | 20 | 12 | 20 | 26 | 6 | 4 |

### What changed between the two prepared histories?

Both branches must reach the correct final board. One pair means two separate conversations. Each family has eight pairs.

| Archive | Earlier user mention | Earlier assistant answer | Both speakers | Count interruption |
|---|---:|---:|---:|---:|
| [toolVSS-input1-web31-replay-731](runs/toolVSS-input1-web31-replay-731/) | 0 | 0 | 0 | 0 |
| [toolVSS-input1-web31-backward-731](runs/toolVSS-input1-web31-backward-731/) | 0 | 0 | 0 | 0 |
| [toolVSS-input1-web31-replay-732](runs/toolVSS-input1-web31-replay-732/) | 0 | 0 | 0 | 0 |
| [toolVSS-input1-web31-backward-732](runs/toolVSS-input1-web31-backward-732/) | 0 | 0 | 0 | 0 |
| [toolVSS-input1-web31-replay-733](runs/toolVSS-input1-web31-replay-733/) | 0 | 0 | 0 | 0 |
| [toolVSS-input1-web31-backward-733](runs/toolVSS-input1-web31-backward-733/) | 0 | 0 | 0 | 0 |
| [toolVSS-input5-web31-replay-731](runs/toolVSS-input5-web31-replay-731/) | 0 | 0 | 0 | 0 |
| [toolVSS-input5-web31-backward-731](runs/toolVSS-input5-web31-backward-731/) | 1 | 0 | 0 | 0 |
| [toolVSS-input5-web31-replay-732](runs/toolVSS-input5-web31-replay-732/) | 0 | 0 | 1 | 0 |
| [toolVSS-input5-web31-backward-732](runs/toolVSS-input5-web31-backward-732/) | 1 | 0 | 0 | 0 |
| [toolVSS-input5-web31-replay-733](runs/toolVSS-input5-web31-replay-733/) | 0 | 0 | 1 | 0 |
| [toolVSS-input5-web31-backward-733](runs/toolVSS-input5-web31-backward-733/) | 0 | 0 | 0 | 0 |
| [toolVSS-input4-web31-replay-731](runs/toolVSS-input4-web31-replay-731/) | 0 | 0 | 1 | 0 |
| [toolVSS-input4-web31-backward-731](runs/toolVSS-input4-web31-backward-731/) | 1 | 0 | 0 | 0 |
| [toolVSS-input4-web31-replay-732](runs/toolVSS-input4-web31-replay-732/) | 0 | 0 | 1 | 0 |
| [toolVSS-input4-web31-backward-732](runs/toolVSS-input4-web31-backward-732/) | 1 | 1 | 0 | 0 |
| [toolVSS-input4-web31-replay-733](runs/toolVSS-input4-web31-replay-733/) | 0 | 0 | 0 | 0 |
| [toolVSS-input4-web31-backward-733](runs/toolVSS-input4-web31-backward-733/) | 1 | 0 | 0 | 0 |
| [wireVSS-input1-web31-replay-731](runs/wireVSS-input1-web31-replay-731/) | 0 | 0 | 0 | 0 |
| [wireVSS-input1-web31-backward-731](runs/wireVSS-input1-web31-backward-731/) | 0 | 0 | 0 | 0 |
| [wireVSS-input1-web31-replay-732](runs/wireVSS-input1-web31-replay-732/) | 0 | 0 | 0 | 0 |
| [wireVSS-input1-web31-backward-732](runs/wireVSS-input1-web31-backward-732/) | 0 | 0 | 0 | 0 |
| [wireVSS-input1-web31-replay-733](runs/wireVSS-input1-web31-replay-733/) | 0 | 0 | 0 | 0 |
| [wireVSS-input1-web31-backward-733](runs/wireVSS-input1-web31-backward-733/) | 0 | 0 | 0 | 0 |
| [wireVSS-input5-web31-replay-731](runs/wireVSS-input5-web31-replay-731/) | 0 | 0 | 1 | 0 |
| [wireVSS-input5-web31-backward-731](runs/wireVSS-input5-web31-backward-731/) | 0 | 0 | 1 | 0 |
| [wireVSS-input5-web31-replay-732](runs/wireVSS-input5-web31-replay-732/) | 0 | 0 | 0 | 0 |
| [wireVSS-input5-web31-backward-732](runs/wireVSS-input5-web31-backward-732/) | 0 | 0 | 1 | 0 |
| [wireVSS-input5-web31-replay-733](runs/wireVSS-input5-web31-replay-733/) | 0 | 0 | 1 | 0 |
| [wireVSS-input5-web31-backward-733](runs/wireVSS-input5-web31-backward-733/) | 0 | 0 | 1 | 0 |
| [wireVSS-input4-web31-replay-731](runs/wireVSS-input4-web31-replay-731/) | 0 | 0 | 0 | 0 |
| [wireVSS-input4-web31-backward-731](runs/wireVSS-input4-web31-backward-731/) | 0 | 0 | 0 | 0 |
| [wireVSS-input4-web31-replay-732](runs/wireVSS-input4-web31-replay-732/) | 0 | 0 | 0 | 0 |
| [wireVSS-input4-web31-backward-732](runs/wireVSS-input4-web31-backward-732/) | 0 | 0 | 0 | 0 |
| [wireVSS-input4-web31-replay-733](runs/wireVSS-input4-web31-replay-733/) | 0 | 0 | 0 | 0 |
| [wireVSS-input4-web31-backward-733](runs/wireVSS-input4-web31-backward-733/) | 0 | 0 | 0 | 0 |

## Model conducts the conversation

The policy starts from the board and chooses all operations. Setup counts branches with the correct earlier responses and state. Final counts final effects including accidental recoveries. Passed requires the complete setup and final effect in the same branch. Answer-only pairs are excluded here as specified before fitting.

| Archive | Setup / 48 | Final / 48 | Passed / 48 | Both / 24 | One / 24 | Neither / 24 | Invariant / 8 | Selection / 8 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [toolVSS-input1-web31-replay-731](runs/toolVSS-input1-web31-replay-731/) | 13 | 4 | 2 | 0 | 2 | 22 | 0 | 1 |
| [toolVSS-input1-web31-backward-731](runs/toolVSS-input1-web31-backward-731/) | 6 | 6 | 1 | 0 | 1 | 23 | 0 | 0 |
| [toolVSS-input1-web31-replay-732](runs/toolVSS-input1-web31-replay-732/) | 14 | 7 | 4 | 0 | 4 | 20 | 0 | 1 |
| [toolVSS-input1-web31-backward-732](runs/toolVSS-input1-web31-backward-732/) | 10 | 7 | 2 | 0 | 2 | 22 | 0 | 0 |
| [toolVSS-input1-web31-replay-733](runs/toolVSS-input1-web31-replay-733/) | 15 | 6 | 3 | 0 | 3 | 21 | 0 | 1 |
| [toolVSS-input1-web31-backward-733](runs/toolVSS-input1-web31-backward-733/) | 6 | 4 | 1 | 0 | 1 | 23 | 0 | 0 |
| [toolVSS-input5-web31-replay-731](runs/toolVSS-input5-web31-replay-731/) | 12 | 5 | 3 | 0 | 3 | 21 | 0 | 1 |
| [toolVSS-input5-web31-backward-731](runs/toolVSS-input5-web31-backward-731/) | 3 | 8 | 2 | 0 | 2 | 22 | 0 | 0 |
| [toolVSS-input5-web31-replay-732](runs/toolVSS-input5-web31-replay-732/) | 11 | 6 | 3 | 0 | 3 | 21 | 0 | 1 |
| [toolVSS-input5-web31-backward-732](runs/toolVSS-input5-web31-backward-732/) | 5 | 5 | 2 | 0 | 2 | 22 | 0 | 0 |
| [toolVSS-input5-web31-replay-733](runs/toolVSS-input5-web31-replay-733/) | 11 | 8 | 4 | 0 | 4 | 20 | 0 | 1 |
| [toolVSS-input5-web31-backward-733](runs/toolVSS-input5-web31-backward-733/) | 5 | 8 | 3 | 0 | 3 | 21 | 0 | 0 |
| [toolVSS-input4-web31-replay-731](runs/toolVSS-input4-web31-replay-731/) | 11 | 5 | 1 | 0 | 1 | 23 | 0 | 1 |
| [toolVSS-input4-web31-backward-731](runs/toolVSS-input4-web31-backward-731/) | 2 | 9 | 1 | 0 | 1 | 23 | 0 | 0 |
| [toolVSS-input4-web31-replay-732](runs/toolVSS-input4-web31-replay-732/) | 13 | 5 | 2 | 0 | 2 | 22 | 0 | 1 |
| [toolVSS-input4-web31-backward-732](runs/toolVSS-input4-web31-backward-732/) | 3 | 8 | 1 | 0 | 1 | 23 | 0 | 0 |
| [toolVSS-input4-web31-replay-733](runs/toolVSS-input4-web31-replay-733/) | 12 | 7 | 4 | 0 | 4 | 20 | 0 | 1 |
| [toolVSS-input4-web31-backward-733](runs/toolVSS-input4-web31-backward-733/) | 3 | 9 | 1 | 0 | 1 | 23 | 0 | 0 |
| [wireVSS-input1-web31-replay-731](runs/wireVSS-input1-web31-replay-731/) | 17 | 8 | 4 | 0 | 4 | 20 | 0 | 0 |
| [wireVSS-input1-web31-backward-731](runs/wireVSS-input1-web31-backward-731/) | 15 | 10 | 2 | 0 | 2 | 22 | 0 | 0 |
| [wireVSS-input1-web31-replay-732](runs/wireVSS-input1-web31-replay-732/) | 15 | 5 | 1 | 0 | 1 | 23 | 0 | 0 |
| [wireVSS-input1-web31-backward-732](runs/wireVSS-input1-web31-backward-732/) | 16 | 7 | 2 | 0 | 2 | 22 | 0 | 0 |
| [wireVSS-input1-web31-replay-733](runs/wireVSS-input1-web31-replay-733/) | 16 | 5 | 2 | 0 | 2 | 22 | 0 | 0 |
| [wireVSS-input1-web31-backward-733](runs/wireVSS-input1-web31-backward-733/) | 21 | 12 | 6 | 0 | 6 | 18 | 0 | 0 |
| [wireVSS-input5-web31-replay-731](runs/wireVSS-input5-web31-replay-731/) | 16 | 12 | 5 | 0 | 5 | 19 | 0 | 0 |
| [wireVSS-input5-web31-backward-731](runs/wireVSS-input5-web31-backward-731/) | 12 | 13 | 3 | 0 | 3 | 21 | 0 | 0 |
| [wireVSS-input5-web31-replay-732](runs/wireVSS-input5-web31-replay-732/) | 13 | 7 | 1 | 0 | 1 | 23 | 0 | 0 |
| [wireVSS-input5-web31-backward-732](runs/wireVSS-input5-web31-backward-732/) | 15 | 13 | 6 | 0 | 6 | 18 | 0 | 0 |
| [wireVSS-input5-web31-replay-733](runs/wireVSS-input5-web31-replay-733/) | 16 | 10 | 5 | 0 | 5 | 19 | 0 | 0 |
| [wireVSS-input5-web31-backward-733](runs/wireVSS-input5-web31-backward-733/) | 15 | 11 | 4 | 0 | 4 | 20 | 0 | 0 |
| [wireVSS-input4-web31-replay-731](runs/wireVSS-input4-web31-replay-731/) | 11 | 4 | 1 | 0 | 1 | 23 | 0 | 0 |
| [wireVSS-input4-web31-backward-731](runs/wireVSS-input4-web31-backward-731/) | 12 | 13 | 4 | 0 | 4 | 20 | 0 | 0 |
| [wireVSS-input4-web31-replay-732](runs/wireVSS-input4-web31-replay-732/) | 16 | 7 | 3 | 0 | 3 | 21 | 0 | 0 |
| [wireVSS-input4-web31-backward-732](runs/wireVSS-input4-web31-backward-732/) | 15 | 11 | 5 | 0 | 5 | 19 | 0 | 0 |
| [wireVSS-input4-web31-replay-733](runs/wireVSS-input4-web31-replay-733/) | 18 | 4 | 1 | 0 | 1 | 23 | 0 | 0 |
| [wireVSS-input4-web31-backward-733](runs/wireVSS-input4-web31-backward-733/) | 18 | 14 | 7 | 0 | 7 | 17 | 0 | 0 |
