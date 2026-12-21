# Axis comparison · f3b4cc9aacd3b470

One shared training set with 2802 distinct sentences. The four wire options use only SOP syntax for prediction, including a sparse estimate from observed literals. The two MiniLM-trained rows swap in the frozen MiniLM embedding before fitting the same VSS sequence architectures. MiniLM rows with no “trained” qualifier use the original chat detector and rules. Inspect the individual JSONL files for every prediction.

A success requires every named axis with the correct direction, or silence on a control. Exact also rejects any extra observation. Unlabelled observations are not necessarily false. An empty reading fails the turn. A wrong direction is counted separately from a missing prediction. The displayed chat can still hand off a non-profile turn to its regular model.

## holdout

| Strategy | Success | Exact | Signed targets | Wrong direction | Missing target | Extra | Changed controls | No syntax |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [rvss-toolVSS](rvss-toolVSS.jsonl) | 67/72 | 65/72 | 61/66 | 0 | 5 | 4 | 0/12 | 0 |
| [rvss-wireVSS](rvss-wireVSS.jsonl) | 67/72 | 63/72 | 61/66 | 0 | 5 | 6 | 0/12 | 0 |
| [brainvss-toolVSS](brainvss-toolVSS.jsonl) | 67/72 | 65/72 | 61/66 | 0 | 5 | 5 | 0/12 | 0 |
| [brainvss-wireVSS](brainvss-wireVSS.jsonl) | 68/72 | 66/72 | 62/66 | 0 | 4 | 4 | 0/12 | 0 |
| [MiniLM-trained-toolVSS](MiniLM-trained-toolVSS.jsonl) | 62/72 | 58/72 | 55/66 | 5 | 6 | 6 | 1/12 | 0 |
| [MiniLM-trained-wireVSS](MiniLM-trained-wireVSS.jsonl) | 57/72 | 56/72 | 54/66 | 3 | 9 | 7 | 3/12 | 0 |
| [MiniLM-toolVSS](MiniLM-toolVSS.jsonl) | 67/72 | 57/72 | 63/66 | 1 | 2 | 15 | 2/12 | 0 |
| [MiniLM-wireVSS](MiniLM-wireVSS.jsonl) | 68/72 | 58/72 | 64/66 | 1 | 1 | 15 | 2/12 | 0 |

## contrasts

| Strategy | Success | Exact | Signed targets | Wrong direction | Missing target | Extra | Changed controls | No syntax |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [rvss-toolVSS](rvss-toolVSS.jsonl) | 41/48 | 41/48 | 41/48 | 0 | 7 | 4 | — | 0 |
| [rvss-wireVSS](rvss-wireVSS.jsonl) | 43/48 | 43/48 | 43/48 | 0 | 5 | 2 | — | 0 |
| [brainvss-toolVSS](brainvss-toolVSS.jsonl) | 41/48 | 41/48 | 41/48 | 0 | 7 | 4 | — | 0 |
| [brainvss-wireVSS](brainvss-wireVSS.jsonl) | 43/48 | 43/48 | 43/48 | 0 | 5 | 2 | — | 0 |
| [MiniLM-trained-toolVSS](MiniLM-trained-toolVSS.jsonl) | 42/48 | 38/48 | 42/48 | 0 | 6 | 5 | — | 0 |
| [MiniLM-trained-wireVSS](MiniLM-trained-wireVSS.jsonl) | 44/48 | 42/48 | 44/48 | 0 | 4 | 4 | — | 0 |
| [MiniLM-toolVSS](MiniLM-toolVSS.jsonl) | 46/48 | 36/48 | 46/48 | 0 | 2 | 12 | — | 0 |
| [MiniLM-wireVSS](MiniLM-wireVSS.jsonl) | 46/48 | 36/48 | 46/48 | 0 | 2 | 12 | — | 0 |

## scope

| Strategy | Success | Exact | Signed targets | Wrong direction | Missing target | Extra | Changed controls | No syntax |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [rvss-toolVSS](rvss-toolVSS.jsonl) | 17/24 | 17/24 | 15/23 | 5 | 3 | 0 | 0/8 | 1 |
| [rvss-wireVSS](rvss-wireVSS.jsonl) | 15/24 | 15/24 | 13/23 | 5 | 5 | 0 | 0/8 | 1 |
| [brainvss-toolVSS](brainvss-toolVSS.jsonl) | 17/24 | 17/24 | 16/23 | 5 | 2 | 0 | 0/8 | 0 |
| [brainvss-wireVSS](brainvss-wireVSS.jsonl) | 15/24 | 15/24 | 14/23 | 5 | 4 | 0 | 0/8 | 0 |
| [MiniLM-trained-toolVSS](MiniLM-trained-toolVSS.jsonl) | 4/24 | 3/24 | 6/23 | 9 | 8 | 6 | 5/8 | 0 |
| [MiniLM-trained-wireVSS](MiniLM-trained-wireVSS.jsonl) | 4/24 | 4/24 | 5/23 | 7 | 11 | 6 | 5/8 | 0 |
| [MiniLM-toolVSS](MiniLM-toolVSS.jsonl) | 18/24 | 18/24 | 17/23 | 2 | 4 | 0 | 0/8 | 0 |
| [MiniLM-wireVSS](MiniLM-wireVSS.jsonl) | 18/24 | 18/24 | 17/23 | 2 | 4 | 0 | 0/8 | 0 |

## fresh

| Strategy | Success | Exact | Signed targets | Wrong direction | Missing target | Extra | Changed controls | No syntax |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [rvss-toolVSS](rvss-toolVSS.jsonl) | 12/40 | 8/40 | 30/67 | 1 | 36 | 26 | — | 0 |
| [rvss-wireVSS](rvss-wireVSS.jsonl) | 11/40 | 7/40 | 28/67 | 1 | 38 | 29 | — | 0 |
| [brainvss-toolVSS](brainvss-toolVSS.jsonl) | 12/40 | 6/40 | 31/67 | 1 | 35 | 26 | — | 0 |
| [brainvss-wireVSS](brainvss-wireVSS.jsonl) | 12/40 | 7/40 | 30/67 | 1 | 36 | 27 | — | 0 |
| [MiniLM-trained-toolVSS](MiniLM-trained-toolVSS.jsonl) | 4/40 | 4/40 | 10/67 | 3 | 54 | 21 | — | 0 |
| [MiniLM-trained-wireVSS](MiniLM-trained-wireVSS.jsonl) | 2/40 | 2/40 | 9/67 | 4 | 54 | 19 | — | 0 |
| [MiniLM-toolVSS](MiniLM-toolVSS.jsonl) | 11/40 | 6/40 | 25/67 | 2 | 40 | 21 | — | 0 |
| [MiniLM-wireVSS](MiniLM-wireVSS.jsonl) | 11/40 | 6/40 | 25/67 | 2 | 40 | 21 | — | 0 |

## discovery

| Strategy | Success | Exact | Signed targets | Wrong direction | Missing target | Extra | Changed controls | No syntax |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [rvss-toolVSS](rvss-toolVSS.jsonl) | 62/65 | 48/65 | 56/59 | 0 | 3 | 16 | 0/7 | 0 |
| [rvss-wireVSS](rvss-wireVSS.jsonl) | 58/65 | 47/65 | 52/59 | 1 | 6 | 15 | 0/7 | 0 |
| [brainvss-toolVSS](brainvss-toolVSS.jsonl) | 62/65 | 49/65 | 56/59 | 0 | 3 | 13 | 0/7 | 0 |
| [brainvss-wireVSS](brainvss-wireVSS.jsonl) | 59/65 | 48/65 | 53/59 | 0 | 6 | 13 | 0/7 | 0 |
| [MiniLM-trained-toolVSS](MiniLM-trained-toolVSS.jsonl) | 56/65 | 51/65 | 51/59 | 3 | 5 | 10 | 1/7 | 0 |
| [MiniLM-trained-wireVSS](MiniLM-trained-wireVSS.jsonl) | 55/65 | 51/65 | 49/59 | 5 | 5 | 12 | 1/7 | 0 |
| [MiniLM-toolVSS](MiniLM-toolVSS.jsonl) | 65/65 | 53/65 | 59/59 | 0 | 0 | 14 | 0/7 | 0 |
| [MiniLM-wireVSS](MiniLM-wireVSS.jsonl) | 65/65 | 53/65 | 59/59 | 0 | 0 | 14 | 0/7 | 0 |

## mixed

| Strategy | Success | Exact | Signed targets | Wrong direction | Missing target | Extra | Changed controls | No syntax |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [rvss-toolVSS](rvss-toolVSS.jsonl) | 20/22 | 18/22 | 8/10 | 0 | 2 | 4 | 0/12 | 0 |
| [rvss-wireVSS](rvss-wireVSS.jsonl) | 20/22 | 18/22 | 8/10 | 0 | 2 | 4 | 0/12 | 0 |
| [brainvss-toolVSS](brainvss-toolVSS.jsonl) | 20/22 | 17/22 | 8/10 | 0 | 2 | 6 | 0/12 | 0 |
| [brainvss-wireVSS](brainvss-wireVSS.jsonl) | 22/22 | 19/22 | 10/10 | 0 | 0 | 3 | 0/12 | 0 |
| [MiniLM-trained-toolVSS](MiniLM-trained-toolVSS.jsonl) | 16/22 | 15/22 | 9/10 | 1 | 0 | 6 | 5/12 | 0 |
| [MiniLM-trained-wireVSS](MiniLM-trained-wireVSS.jsonl) | 19/22 | 17/22 | 7/10 | 0 | 3 | 4 | 0/12 | 0 |
| [MiniLM-toolVSS](MiniLM-toolVSS.jsonl) | 22/22 | 18/22 | 10/10 | 0 | 0 | 5 | 0/12 | 0 |
| [MiniLM-wireVSS](MiniLM-wireVSS.jsonl) | 22/22 | 19/22 | 10/10 | 0 | 0 | 4 | 0/12 | 0 |

## challenge

| Strategy | Success | Exact | Signed targets | Wrong direction | Missing target | Extra | Changed controls | No syntax |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [rvss-toolVSS](rvss-toolVSS.jsonl) | 17/40 | 1/40 | 17/40 | 1 | 22 | 45 | — | 0 |
| [rvss-wireVSS](rvss-wireVSS.jsonl) | 16/40 | 2/40 | 16/40 | 1 | 23 | 46 | — | 0 |
| [brainvss-toolVSS](brainvss-toolVSS.jsonl) | 18/40 | 4/40 | 18/40 | 2 | 20 | 43 | — | 0 |
| [brainvss-wireVSS](brainvss-wireVSS.jsonl) | 15/40 | 1/40 | 15/40 | 2 | 23 | 49 | — | 0 |
| [MiniLM-trained-toolVSS](MiniLM-trained-toolVSS.jsonl) | 11/40 | 9/40 | 11/40 | 4 | 25 | 20 | — | 0 |
| [MiniLM-trained-wireVSS](MiniLM-trained-wireVSS.jsonl) | 9/40 | 7/40 | 9/40 | 4 | 27 | 20 | — | 0 |
| [MiniLM-toolVSS](MiniLM-toolVSS.jsonl) | 21/40 | 6/40 | 21/40 | 1 | 18 | 40 | — | 0 |
| [MiniLM-wireVSS](MiniLM-wireVSS.jsonl) | 21/40 | 6/40 | 21/40 | 1 | 18 | 40 | — | 0 |

## unseen

| Strategy | Success | Exact | Signed targets | Wrong direction | Missing target | Extra | Changed controls | No syntax |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [rvss-toolVSS](rvss-toolVSS.jsonl) | 27/40 | 15/40 | 27/40 | 2 | 11 | 28 | — | 0 |
| [rvss-wireVSS](rvss-wireVSS.jsonl) | 28/40 | 15/40 | 28/40 | 1 | 11 | 29 | — | 0 |
| [brainvss-toolVSS](brainvss-toolVSS.jsonl) | 27/40 | 16/40 | 27/40 | 2 | 11 | 28 | — | 0 |
| [brainvss-wireVSS](brainvss-wireVSS.jsonl) | 28/40 | 16/40 | 28/40 | 2 | 10 | 26 | — | 0 |
| [MiniLM-trained-toolVSS](MiniLM-trained-toolVSS.jsonl) | 16/40 | 11/40 | 16/40 | 3 | 21 | 23 | — | 0 |
| [MiniLM-trained-wireVSS](MiniLM-trained-wireVSS.jsonl) | 14/40 | 9/40 | 14/40 | 6 | 20 | 16 | — | 0 |
| [MiniLM-toolVSS](MiniLM-toolVSS.jsonl) | 31/40 | 13/40 | 31/40 | 0 | 9 | 22 | — | 0 |
| [MiniLM-wireVSS](MiniLM-wireVSS.jsonl) | 31/40 | 13/40 | 31/40 | 0 | 9 | 22 | — | 0 |

## reserve

| Strategy | Success | Exact | Signed targets | Wrong direction | Missing target | Extra | Changed controls | No syntax |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [rvss-toolVSS](rvss-toolVSS.jsonl) | 16/40 | 7/40 | 17/55 | 3 | 35 | 29 | — | 0 |
| [rvss-wireVSS](rvss-wireVSS.jsonl) | 16/40 | 7/40 | 17/55 | 3 | 35 | 27 | — | 0 |
| [brainvss-toolVSS](brainvss-toolVSS.jsonl) | 17/40 | 7/40 | 20/55 | 1 | 34 | 29 | — | 0 |
| [brainvss-wireVSS](brainvss-wireVSS.jsonl) | 17/40 | 7/40 | 20/55 | 1 | 34 | 30 | — | 0 |
| [MiniLM-trained-toolVSS](MiniLM-trained-toolVSS.jsonl) | 11/40 | 10/40 | 12/55 | 1 | 42 | 16 | — | 0 |
| [MiniLM-trained-wireVSS](MiniLM-trained-wireVSS.jsonl) | 13/40 | 11/40 | 14/55 | 3 | 38 | 17 | — | 0 |
| [MiniLM-toolVSS](MiniLM-toolVSS.jsonl) | 17/40 | 8/40 | 27/55 | 3 | 25 | 23 | — | 0 |
| [MiniLM-wireVSS](MiniLM-wireVSS.jsonl) | 17/40 | 8/40 | 27/55 | 3 | 25 | 23 | — | 0 |
