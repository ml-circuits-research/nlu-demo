# Is the earlier assignment even visible?

Through pworker gpu-04fd7c6d2388, rVSS supplied all 2,130 distinct development readings. Each of the three input configurations replayed the real VM fixture and inspected 3,520 final input circuits. No policy weights ran. See the [case definitions](../../../cases/context/distance/) and the [visibility audit](../../../scripts/context/distance-audit.mjs).

| Input configuration | Cue retained at lag 1 | Lag 5 | Lag 20 | Lag 50 | Identical counterfactuals per lag |
|---|---:|---:|---:|---:|---:|
| [Historical editor](editor/summary.json) | 0/320 | 0/320 | 0/320 | 0/320 | 160/160 |
| [Profile state without past readings](state/summary.json) | 0/320 | 0/320 | 0/320 | 0/320 | 160/160 |
| [Full exchange readings](full/summary.json) | 320/320 | 320/320 | 320/320 | 320/320 | 0/160 |

The factual roles were switched between two cards in each pair. The board, selection, clock and final request stayed the same. In both configurations that omit earlier syntax, the two cases present identical features even one turn later. The full configuration exposes different features even fifty turns later. This is a necessary condition for correct selection, not evidence that a model learned the distinction. The setup trajectory is supplied, and its calls receive no credit.

Each directory contains the exact setup and visibility ledgers as lossless gzip files. SHA-256 checksums refer to the decompressed JSONL. The original working logs are retained locally.
