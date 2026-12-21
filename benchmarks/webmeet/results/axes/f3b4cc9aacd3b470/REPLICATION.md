# Repeated fits · f3b4cc9aacd3b470

The release uses seed 3487. We repeated both versions with seeds 3488 and 3489, without selecting or deploying the best run. All three pairs start from the same released checkpoints, use 26 epochs and keep the same thresholds. A seed affects initialization, dropout and batch order. The four syntax strategies use the literal counts fitted to each corpus. The separate MiniLM-trained controls use only the embeddings and their trained policy. The original MiniLM detector is fixed.

Each cell shows successful messages before and after adding 437 examples. The final columns give mean changes in number of messages, averaged across the three fits. Exact requires no additional axis. The same stories occur in each run. Repeating a fit does not increase the number of independent conversations. [All counts](replication.json) · [Paired differences by story](EFFECTS.md)

## 12 new stories · 60 turns

| Strategy | 3487 | 3488 | 3489 | Mean gain | Mean exact gain |
|---|---:|---:|---:|---:|---:|
| rvss-toolVSS | 30 → 30 | 30 → 31 | 31 → 32 | 0.7 | -0.3 |
| rvss-wireVSS | 29 → 30 | 30 → 31 | 30 → 32 | 1.3 | 3.0 |
| brainvss-toolVSS | 31 → 30 | 28 → 30 | 30 → 32 | 1.0 | 1.0 |
| brainvss-wireVSS | 27 → 29 | 30 → 31 | 30 → 30 | 1.0 | 1.3 |
| MiniLM-trained-toolVSS | 22 → 28 | 23 → 28 | 24 → 28 | 5.0 | 3.3 |
| MiniLM-trained-wireVSS | 27 → 27 | 23 → 26 | 23 → 29 | 3.0 | 2.3 |

## 32 development stories · 160 turns

| Strategy | 3487 | 3488 | 3489 | Mean gain | Mean exact gain |
|---|---:|---:|---:|---:|---:|
| rvss-toolVSS | 67 → 72 | 68 → 66 | 65 → 70 | 2.7 | 3.7 |
| rvss-wireVSS | 67 → 71 | 67 → 68 | 66 → 69 | 2.7 | 2.7 |
| brainvss-toolVSS | 66 → 74 | 66 → 70 | 67 → 71 | 5.3 | 5.0 |
| brainvss-wireVSS | 70 → 72 | 69 → 72 | 69 → 73 | 3.0 | 2.7 |
| MiniLM-trained-toolVSS | 28 → 42 | 27 → 38 | 29 → 35 | 10.3 | 8.0 |
| MiniLM-trained-wireVSS | 35 → 38 | 34 → 35 | 38 → 43 | 3.0 | 0.0 |
