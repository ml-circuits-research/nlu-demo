# Reference pairs after argument training

[Fixed cases and protocol](../../../cases/context/references31/) · [Parents](parents.md) · [Per-seed wins and losses](fit31.json) · [pworker jobs](fit31.jobs.json)

Visible development only. Inputs 1, 5 and 4 receive the full current world and request. Input 5 adds prior user requests. Input 4 adds both speakers. The three seeds repeat training from each existing parent. They capture only the adaptation variability.

## Contrast minus random

Both branches must reach the exact scene. Prepared runs supply the earlier exchanges. Own runs include all earlier decisions and require the correct observable responses. Each cell with three counts is ordered by seeds 731, 732 and 733. Paired intervals in percentage points use 4,000 resamples of matched seeds and whole pairs with seed 731. A zero-width interval from identical observed outcomes says nothing about unseen wording.

### Prepared history, 32 pairs

| Input | Random | Contrast | Won / lost / tied per seed | Change, pp | 95% paired interval, pp |
|---|---:|---:|---|---:|---:|
| toolVSS-input1 | 0, 0, 0 | 0, 0, 0 | 0/0/32 · 0/0/32 · 0/0/32 | +0.00 | 0.0 to 0.0 |
| toolVSS-input5 | 6, 5, 5 | 8, 5, 4 | 2/0/30 · 1/1/30 · 1/2/29 | +1.04 | -7.29 to 9.38 |
| toolVSS-input4 | 10, 9, 9 | 13, 10, 9 | 3/0/29 · 2/1/29 · 2/2/28 | +4.17 | -5.21 to 14.58 |
| wireVSS-input1 | 0, 0, 0 | 0, 0, 0 | 0/0/32 · 0/0/32 · 0/0/32 | +0.00 | 0.0 to 0.0 |
| wireVSS-input5 | 7, 6, 5 | 9, 11, 6 | 2/0/30 · 5/0/27 · 1/0/31 | +8.33 | 0.0 to 19.79 |
| wireVSS-input4 | 11, 9, 7 | 13, 12, 11 | 3/1/28 · 3/0/29 · 4/0/28 | +9.38 | 1.04 to 19.79 |

### Own history, 24 pairs

| Input | Random | Contrast | Won / lost / tied per seed | Change, pp | 95% paired interval, pp |
|---|---:|---:|---|---:|---:|
| toolVSS-input1 | 0, 0, 0 | 0, 0, 0 | 0/0/24 · 0/0/24 · 0/0/24 | +0.00 | 0.0 to 0.0 |
| toolVSS-input5 | 1, 1, 1 | 1, 1, 0 | 0/0/24 · 0/0/24 · 0/1/23 | -1.39 | -8.33 to 0.0 |
| toolVSS-input4 | 0, 1, 1 | 0, 1, 0 | 0/0/24 · 0/0/24 · 0/1/23 | -1.39 | -8.33 to 0.0 |
| wireVSS-input1 | 0, 0, 0 | 0, 0, 0 | 0/0/24 · 0/0/24 · 0/0/24 | +0.00 | 0.0 to 0.0 |
| wireVSS-input5 | 0, 0, 0 | 0, 0, 0 | 0/0/24 · 0/0/24 · 0/0/24 | +0.00 | 0.0 to 0.0 |
| wireVSS-input4 | 2, 0, 0 | 2, 2, 1 | 0/0/24 · 2/0/22 · 1/0/23 | +4.17 | 0.0 to 13.89 |

## Prepared history

History requires a different object for the two branches. Both, one and neither count pairs. Same end scene includes refusals. Invariant and selection count pairs with both effects correct in the two control groups.

| Archive | Both / 32 | One / 32 | Neither / 32 | Branches / 64 | Same end scene / 32 | Invariant / 8 | Selection / 8 |
|---|---:|---:|---:|---:|---:|---:|---:|
| [toolVSS-input1-random-731](runs/toolVSS-input1-random-731/) | 0 | 10 | 22 | 10 | 32 | 6 | 6 |
| [toolVSS-input1-contrast-731](runs/toolVSS-input1-contrast-731/) | 0 | 9 | 23 | 9 | 32 | 6 | 6 |
| [toolVSS-input1-random-732](runs/toolVSS-input1-random-732/) | 0 | 9 | 23 | 9 | 32 | 6 | 6 |
| [toolVSS-input1-contrast-732](runs/toolVSS-input1-contrast-732/) | 0 | 10 | 22 | 10 | 32 | 6 | 6 |
| [toolVSS-input1-random-733](runs/toolVSS-input1-random-733/) | 0 | 11 | 21 | 11 | 32 | 6 | 6 |
| [toolVSS-input1-contrast-733](runs/toolVSS-input1-contrast-733/) | 0 | 10 | 22 | 10 | 32 | 6 | 6 |
| [toolVSS-input5-random-731](runs/toolVSS-input5-random-731/) | 6 | 7 | 19 | 19 | 20 | 4 | 6 |
| [toolVSS-input5-contrast-731](runs/toolVSS-input5-contrast-731/) | 8 | 6 | 18 | 22 | 19 | 5 | 6 |
| [toolVSS-input5-random-732](runs/toolVSS-input5-random-732/) | 5 | 5 | 22 | 15 | 21 | 5 | 6 |
| [toolVSS-input5-contrast-732](runs/toolVSS-input5-contrast-732/) | 5 | 7 | 20 | 17 | 21 | 5 | 6 |
| [toolVSS-input5-random-733](runs/toolVSS-input5-random-733/) | 5 | 8 | 19 | 18 | 21 | 6 | 6 |
| [toolVSS-input5-contrast-733](runs/toolVSS-input5-contrast-733/) | 4 | 10 | 18 | 18 | 20 | 6 | 6 |
| [toolVSS-input4-random-731](runs/toolVSS-input4-random-731/) | 10 | 6 | 16 | 26 | 16 | 4 | 6 |
| [toolVSS-input4-contrast-731](runs/toolVSS-input4-contrast-731/) | 13 | 4 | 15 | 30 | 13 | 5 | 6 |
| [toolVSS-input4-random-732](runs/toolVSS-input4-random-732/) | 9 | 6 | 17 | 24 | 16 | 3 | 6 |
| [toolVSS-input4-contrast-732](runs/toolVSS-input4-contrast-732/) | 10 | 7 | 15 | 27 | 16 | 3 | 6 |
| [toolVSS-input4-random-733](runs/toolVSS-input4-random-733/) | 9 | 8 | 15 | 26 | 16 | 5 | 6 |
| [toolVSS-input4-contrast-733](runs/toolVSS-input4-contrast-733/) | 9 | 8 | 15 | 26 | 17 | 6 | 6 |
| [wireVSS-input1-random-731](runs/wireVSS-input1-random-731/) | 0 | 13 | 19 | 13 | 32 | 6 | 4 |
| [wireVSS-input1-contrast-731](runs/wireVSS-input1-contrast-731/) | 0 | 13 | 19 | 13 | 32 | 6 | 4 |
| [wireVSS-input1-random-732](runs/wireVSS-input1-random-732/) | 0 | 14 | 18 | 14 | 32 | 6 | 4 |
| [wireVSS-input1-contrast-732](runs/wireVSS-input1-contrast-732/) | 0 | 11 | 21 | 11 | 32 | 6 | 4 |
| [wireVSS-input1-random-733](runs/wireVSS-input1-random-733/) | 0 | 13 | 19 | 13 | 32 | 6 | 4 |
| [wireVSS-input1-contrast-733](runs/wireVSS-input1-contrast-733/) | 0 | 9 | 23 | 9 | 32 | 6 | 4 |
| [wireVSS-input5-random-731](runs/wireVSS-input5-random-731/) | 7 | 9 | 16 | 23 | 18 | 6 | 6 |
| [wireVSS-input5-contrast-731](runs/wireVSS-input5-contrast-731/) | 9 | 8 | 15 | 26 | 18 | 6 | 6 |
| [wireVSS-input5-random-732](runs/wireVSS-input5-random-732/) | 6 | 10 | 16 | 22 | 21 | 6 | 6 |
| [wireVSS-input5-contrast-732](runs/wireVSS-input5-contrast-732/) | 11 | 6 | 15 | 28 | 17 | 6 | 6 |
| [wireVSS-input5-random-733](runs/wireVSS-input5-random-733/) | 5 | 10 | 17 | 20 | 19 | 6 | 5 |
| [wireVSS-input5-contrast-733](runs/wireVSS-input5-contrast-733/) | 6 | 11 | 15 | 23 | 20 | 6 | 6 |
| [wireVSS-input4-random-731](runs/wireVSS-input4-random-731/) | 11 | 9 | 12 | 31 | 11 | 4 | 7 |
| [wireVSS-input4-contrast-731](runs/wireVSS-input4-contrast-731/) | 13 | 7 | 12 | 33 | 13 | 6 | 7 |
| [wireVSS-input4-random-732](runs/wireVSS-input4-random-732/) | 9 | 10 | 13 | 28 | 13 | 4 | 7 |
| [wireVSS-input4-contrast-732](runs/wireVSS-input4-contrast-732/) | 12 | 8 | 12 | 32 | 13 | 5 | 7 |
| [wireVSS-input4-random-733](runs/wireVSS-input4-random-733/) | 7 | 11 | 14 | 25 | 14 | 6 | 7 |
| [wireVSS-input4-contrast-733](runs/wireVSS-input4-contrast-733/) | 11 | 9 | 12 | 31 | 13 | 6 | 7 |

### What changed between the two prepared histories?

Both branches must reach the correct final board. One pair means two separate conversations. Each family has eight pairs.

| Archive | Earlier user mention | Earlier assistant answer | Both speakers | Count interruption |
|---|---:|---:|---:|---:|
| [toolVSS-input1-random-731](runs/toolVSS-input1-random-731/) | 0 | 0 | 0 | 0 |
| [toolVSS-input1-contrast-731](runs/toolVSS-input1-contrast-731/) | 0 | 0 | 0 | 0 |
| [toolVSS-input1-random-732](runs/toolVSS-input1-random-732/) | 0 | 0 | 0 | 0 |
| [toolVSS-input1-contrast-732](runs/toolVSS-input1-contrast-732/) | 0 | 0 | 0 | 0 |
| [toolVSS-input1-random-733](runs/toolVSS-input1-random-733/) | 0 | 0 | 0 | 0 |
| [toolVSS-input1-contrast-733](runs/toolVSS-input1-contrast-733/) | 0 | 0 | 0 | 0 |
| [toolVSS-input5-random-731](runs/toolVSS-input5-random-731/) | 1 | 0 | 5 | 0 |
| [toolVSS-input5-contrast-731](runs/toolVSS-input5-contrast-731/) | 1 | 0 | 6 | 1 |
| [toolVSS-input5-random-732](runs/toolVSS-input5-random-732/) | 1 | 0 | 4 | 0 |
| [toolVSS-input5-contrast-732](runs/toolVSS-input5-contrast-732/) | 1 | 0 | 3 | 1 |
| [toolVSS-input5-random-733](runs/toolVSS-input5-random-733/) | 1 | 0 | 4 | 0 |
| [toolVSS-input5-contrast-733](runs/toolVSS-input5-contrast-733/) | 0 | 0 | 4 | 0 |
| [toolVSS-input4-random-731](runs/toolVSS-input4-random-731/) | 1 | 2 | 6 | 1 |
| [toolVSS-input4-contrast-731](runs/toolVSS-input4-contrast-731/) | 1 | 3 | 6 | 3 |
| [toolVSS-input4-random-732](runs/toolVSS-input4-random-732/) | 1 | 3 | 4 | 1 |
| [toolVSS-input4-contrast-732](runs/toolVSS-input4-contrast-732/) | 1 | 2 | 5 | 2 |
| [toolVSS-input4-random-733](runs/toolVSS-input4-random-733/) | 1 | 2 | 5 | 1 |
| [toolVSS-input4-contrast-733](runs/toolVSS-input4-contrast-733/) | 1 | 2 | 4 | 2 |
| [wireVSS-input1-random-731](runs/wireVSS-input1-random-731/) | 0 | 0 | 0 | 0 |
| [wireVSS-input1-contrast-731](runs/wireVSS-input1-contrast-731/) | 0 | 0 | 0 | 0 |
| [wireVSS-input1-random-732](runs/wireVSS-input1-random-732/) | 0 | 0 | 0 | 0 |
| [wireVSS-input1-contrast-732](runs/wireVSS-input1-contrast-732/) | 0 | 0 | 0 | 0 |
| [wireVSS-input1-random-733](runs/wireVSS-input1-random-733/) | 0 | 0 | 0 | 0 |
| [wireVSS-input1-contrast-733](runs/wireVSS-input1-contrast-733/) | 0 | 0 | 0 | 0 |
| [wireVSS-input5-random-731](runs/wireVSS-input5-random-731/) | 0 | 0 | 3 | 4 |
| [wireVSS-input5-contrast-731](runs/wireVSS-input5-contrast-731/) | 1 | 0 | 4 | 4 |
| [wireVSS-input5-random-732](runs/wireVSS-input5-random-732/) | 0 | 0 | 3 | 3 |
| [wireVSS-input5-contrast-732](runs/wireVSS-input5-contrast-732/) | 1 | 0 | 5 | 5 |
| [wireVSS-input5-random-733](runs/wireVSS-input5-random-733/) | 0 | 0 | 3 | 2 |
| [wireVSS-input5-contrast-733](runs/wireVSS-input5-contrast-733/) | 0 | 0 | 3 | 3 |
| [wireVSS-input4-random-731](runs/wireVSS-input4-random-731/) | 3 | 1 | 2 | 5 |
| [wireVSS-input4-contrast-731](runs/wireVSS-input4-contrast-731/) | 3 | 0 | 5 | 5 |
| [wireVSS-input4-random-732](runs/wireVSS-input4-random-732/) | 1 | 1 | 2 | 5 |
| [wireVSS-input4-contrast-732](runs/wireVSS-input4-contrast-732/) | 3 | 1 | 3 | 5 |
| [wireVSS-input4-random-733](runs/wireVSS-input4-random-733/) | 1 | 1 | 1 | 4 |
| [wireVSS-input4-contrast-733](runs/wireVSS-input4-contrast-733/) | 2 | 1 | 3 | 5 |

## Model conducts the conversation

The policy starts from the board and chooses all operations. Setup counts branches with the correct earlier responses and state. Final counts final effects including accidental recoveries. Passed requires the complete setup and final effect in the same branch. Answer-only pairs are excluded here as specified before fitting.

| Archive | Setup / 48 | Final / 48 | Passed / 48 | Both / 24 | One / 24 | Neither / 24 | Invariant / 8 | Selection / 8 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [toolVSS-input1-random-731](runs/toolVSS-input1-random-731/) | 14 | 8 | 3 | 0 | 3 | 21 | 1 | 1 |
| [toolVSS-input1-contrast-731](runs/toolVSS-input1-contrast-731/) | 14 | 8 | 2 | 0 | 2 | 22 | 1 | 1 |
| [toolVSS-input1-random-732](runs/toolVSS-input1-random-732/) | 14 | 7 | 3 | 0 | 3 | 21 | 1 | 1 |
| [toolVSS-input1-contrast-732](runs/toolVSS-input1-contrast-732/) | 15 | 6 | 3 | 0 | 3 | 21 | 1 | 1 |
| [toolVSS-input1-random-733](runs/toolVSS-input1-random-733/) | 14 | 9 | 3 | 0 | 3 | 21 | 1 | 1 |
| [toolVSS-input1-contrast-733](runs/toolVSS-input1-contrast-733/) | 14 | 7 | 3 | 0 | 3 | 21 | 1 | 1 |
| [toolVSS-input5-random-731](runs/toolVSS-input5-random-731/) | 12 | 14 | 4 | 1 | 2 | 21 | 0 | 0 |
| [toolVSS-input5-contrast-731](runs/toolVSS-input5-contrast-731/) | 12 | 13 | 5 | 1 | 3 | 20 | 0 | 1 |
| [toolVSS-input5-random-732](runs/toolVSS-input5-random-732/) | 13 | 11 | 3 | 1 | 1 | 22 | 1 | 1 |
| [toolVSS-input5-contrast-732](runs/toolVSS-input5-contrast-732/) | 13 | 11 | 4 | 1 | 2 | 21 | 1 | 1 |
| [toolVSS-input5-random-733](runs/toolVSS-input5-random-733/) | 13 | 12 | 4 | 1 | 2 | 21 | 1 | 1 |
| [toolVSS-input5-contrast-733](runs/toolVSS-input5-contrast-733/) | 12 | 13 | 3 | 0 | 3 | 21 | 1 | 1 |
| [toolVSS-input4-random-731](runs/toolVSS-input4-random-731/) | 8 | 11 | 5 | 0 | 5 | 19 | 0 | 1 |
| [toolVSS-input4-contrast-731](runs/toolVSS-input4-contrast-731/) | 8 | 13 | 5 | 0 | 5 | 19 | 0 | 2 |
| [toolVSS-input4-random-732](runs/toolVSS-input4-random-732/) | 10 | 10 | 4 | 1 | 2 | 21 | 1 | 2 |
| [toolVSS-input4-contrast-732](runs/toolVSS-input4-contrast-732/) | 10 | 12 | 6 | 1 | 4 | 19 | 1 | 2 |
| [toolVSS-input4-random-733](runs/toolVSS-input4-random-733/) | 10 | 11 | 6 | 1 | 4 | 19 | 1 | 2 |
| [toolVSS-input4-contrast-733](runs/toolVSS-input4-contrast-733/) | 8 | 11 | 4 | 0 | 4 | 20 | 1 | 2 |
| [wireVSS-input1-random-731](runs/wireVSS-input1-random-731/) | 21 | 8 | 4 | 0 | 4 | 20 | 0 | 0 |
| [wireVSS-input1-contrast-731](runs/wireVSS-input1-contrast-731/) | 21 | 7 | 4 | 0 | 4 | 20 | 0 | 0 |
| [wireVSS-input1-random-732](runs/wireVSS-input1-random-732/) | 21 | 8 | 4 | 0 | 4 | 20 | 0 | 0 |
| [wireVSS-input1-contrast-732](runs/wireVSS-input1-contrast-732/) | 21 | 5 | 2 | 0 | 2 | 22 | 0 | 0 |
| [wireVSS-input1-random-733](runs/wireVSS-input1-random-733/) | 21 | 7 | 3 | 0 | 3 | 21 | 0 | 0 |
| [wireVSS-input1-contrast-733](runs/wireVSS-input1-contrast-733/) | 21 | 5 | 2 | 0 | 2 | 22 | 0 | 0 |
| [wireVSS-input5-random-731](runs/wireVSS-input5-random-731/) | 13 | 16 | 3 | 0 | 3 | 21 | 0 | 0 |
| [wireVSS-input5-contrast-731](runs/wireVSS-input5-contrast-731/) | 13 | 18 | 4 | 0 | 4 | 20 | 0 | 0 |
| [wireVSS-input5-random-732](runs/wireVSS-input5-random-732/) | 13 | 14 | 3 | 0 | 3 | 21 | 0 | 0 |
| [wireVSS-input5-contrast-732](runs/wireVSS-input5-contrast-732/) | 13 | 16 | 4 | 0 | 4 | 20 | 0 | 0 |
| [wireVSS-input5-random-733](runs/wireVSS-input5-random-733/) | 13 | 13 | 3 | 0 | 3 | 21 | 0 | 0 |
| [wireVSS-input5-contrast-733](runs/wireVSS-input5-contrast-733/) | 13 | 15 | 3 | 0 | 3 | 21 | 0 | 0 |
| [wireVSS-input4-random-731](runs/wireVSS-input4-random-731/) | 15 | 18 | 9 | 2 | 5 | 17 | 0 | 0 |
| [wireVSS-input4-contrast-731](runs/wireVSS-input4-contrast-731/) | 15 | 21 | 10 | 2 | 6 | 16 | 0 | 0 |
| [wireVSS-input4-random-732](runs/wireVSS-input4-random-732/) | 15 | 18 | 7 | 0 | 7 | 17 | 0 | 0 |
| [wireVSS-input4-contrast-732](runs/wireVSS-input4-contrast-732/) | 15 | 20 | 10 | 2 | 6 | 16 | 0 | 0 |
| [wireVSS-input4-random-733](runs/wireVSS-input4-random-733/) | 15 | 15 | 6 | 0 | 6 | 18 | 0 | 0 |
| [wireVSS-input4-contrast-733](runs/wireVSS-input4-contrast-733/) | 15 | 20 | 9 | 1 | 7 | 16 | 0 | 0 |
