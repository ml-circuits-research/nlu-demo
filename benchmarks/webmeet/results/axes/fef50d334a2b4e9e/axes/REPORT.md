# Axis comparison · fef50d334a2b4e9e

One shared training set with 2802 distinct sentences. The four wire options use only SOP syntax for prediction, including a sparse estimate from observed literals. The two MiniLM-trained rows swap in the frozen MiniLM embedding before fitting the same VSS sequence architectures. MiniLM rows with no “trained” qualifier use the original chat detector and rules. Inspect the individual JSONL files for every prediction.

A success requires every named axis with the correct direction, or silence on a control. Exact also rejects any extra observation. Unlabelled observations are not necessarily false. An empty reading fails the turn. A wrong direction is counted separately from a missing prediction. The displayed chat can still hand off a non-profile turn to its regular model.

## holdout

| Strategy | Success | Exact | Signed targets | Wrong direction | Missing target | Extra | Changed controls | No syntax |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [rvss-toolVSS](rvss-toolVSS.jsonl) | 68/72 | 46/72 | 65/66 | 0 | 1 | 31 | 3/12 | 0 |
| [rvss-wireVSS](rvss-wireVSS.jsonl) | 68/72 | 43/72 | 65/66 | 0 | 1 | 31 | 3/12 | 0 |
| [brainvss-toolVSS](brainvss-toolVSS.jsonl) | 68/72 | 42/72 | 65/66 | 0 | 1 | 36 | 3/12 | 0 |
| [brainvss-wireVSS](brainvss-wireVSS.jsonl) | 68/72 | 45/72 | 65/66 | 0 | 1 | 29 | 3/12 | 0 |
| [MiniLM-trained-toolVSS](MiniLM-trained-toolVSS.jsonl) | 62/72 | 58/72 | 55/66 | 5 | 6 | 6 | 1/12 | 0 |
| [MiniLM-trained-wireVSS](MiniLM-trained-wireVSS.jsonl) | 57/72 | 56/72 | 54/66 | 3 | 9 | 7 | 3/12 | 0 |
| [MiniLM-toolVSS](MiniLM-toolVSS.jsonl) | 64/72 | 54/72 | 63/66 | 1 | 2 | 18 | 5/12 | 0 |
| [MiniLM-wireVSS](MiniLM-wireVSS.jsonl) | 64/72 | 54/72 | 64/66 | 1 | 1 | 20 | 6/12 | 0 |

## contrasts

| Strategy | Success | Exact | Signed targets | Wrong direction | Missing target | Extra | Changed controls | No syntax |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [rvss-toolVSS](rvss-toolVSS.jsonl) | 46/48 | 32/48 | 46/48 | 1 | 1 | 19 | — | 0 |
| [rvss-wireVSS](rvss-wireVSS.jsonl) | 45/48 | 33/48 | 45/48 | 0 | 3 | 16 | — | 0 |
| [brainvss-toolVSS](brainvss-toolVSS.jsonl) | 44/48 | 28/48 | 44/48 | 0 | 4 | 21 | — | 0 |
| [brainvss-wireVSS](brainvss-wireVSS.jsonl) | 47/48 | 34/48 | 47/48 | 0 | 1 | 16 | — | 0 |
| [MiniLM-trained-toolVSS](MiniLM-trained-toolVSS.jsonl) | 42/48 | 38/48 | 42/48 | 0 | 6 | 5 | — | 0 |
| [MiniLM-trained-wireVSS](MiniLM-trained-wireVSS.jsonl) | 44/48 | 42/48 | 44/48 | 0 | 4 | 4 | — | 0 |
| [MiniLM-toolVSS](MiniLM-toolVSS.jsonl) | 46/48 | 36/48 | 46/48 | 0 | 2 | 12 | — | 0 |
| [MiniLM-wireVSS](MiniLM-wireVSS.jsonl) | 46/48 | 36/48 | 46/48 | 0 | 2 | 12 | — | 0 |

## scope

| Strategy | Success | Exact | Signed targets | Wrong direction | Missing target | Extra | Changed controls | No syntax |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [rvss-toolVSS](rvss-toolVSS.jsonl) | 17/24 | 17/24 | 15/23 | 5 | 3 | 1 | 0/8 | 1 |
| [rvss-wireVSS](rvss-wireVSS.jsonl) | 17/24 | 15/24 | 15/23 | 5 | 3 | 3 | 0/8 | 1 |
| [brainvss-toolVSS](brainvss-toolVSS.jsonl) | 18/24 | 18/24 | 17/23 | 5 | 1 | 1 | 0/8 | 0 |
| [brainvss-wireVSS](brainvss-wireVSS.jsonl) | 18/24 | 17/24 | 17/23 | 5 | 1 | 2 | 0/8 | 0 |
| [MiniLM-trained-toolVSS](MiniLM-trained-toolVSS.jsonl) | 4/24 | 3/24 | 6/23 | 9 | 8 | 6 | 5/8 | 0 |
| [MiniLM-trained-wireVSS](MiniLM-trained-wireVSS.jsonl) | 4/24 | 4/24 | 5/23 | 7 | 11 | 6 | 5/8 | 0 |
| [MiniLM-toolVSS](MiniLM-toolVSS.jsonl) | 17/24 | 17/24 | 17/23 | 2 | 4 | 1 | 1/8 | 0 |
| [MiniLM-wireVSS](MiniLM-wireVSS.jsonl) | 17/24 | 17/24 | 17/23 | 2 | 4 | 1 | 1/8 | 0 |

## fresh

| Strategy | Success | Exact | Signed targets | Wrong direction | Missing target | Extra | Changed controls | No syntax |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [rvss-toolVSS](rvss-toolVSS.jsonl) | 14/40 | 5/40 | 35/67 | 1 | 31 | 45 | — | 0 |
| [rvss-wireVSS](rvss-wireVSS.jsonl) | 15/40 | 4/40 | 37/67 | 1 | 29 | 45 | — | 0 |
| [brainvss-toolVSS](brainvss-toolVSS.jsonl) | 15/40 | 4/40 | 36/67 | 1 | 30 | 44 | — | 0 |
| [brainvss-wireVSS](brainvss-wireVSS.jsonl) | 14/40 | 5/40 | 35/67 | 1 | 31 | 45 | — | 0 |
| [MiniLM-trained-toolVSS](MiniLM-trained-toolVSS.jsonl) | 4/40 | 4/40 | 10/67 | 3 | 54 | 21 | — | 0 |
| [MiniLM-trained-wireVSS](MiniLM-trained-wireVSS.jsonl) | 2/40 | 2/40 | 9/67 | 4 | 54 | 19 | — | 0 |
| [MiniLM-toolVSS](MiniLM-toolVSS.jsonl) | 11/40 | 6/40 | 25/67 | 2 | 40 | 21 | — | 0 |
| [MiniLM-wireVSS](MiniLM-wireVSS.jsonl) | 11/40 | 6/40 | 25/67 | 2 | 40 | 21 | — | 0 |

## discovery

| Strategy | Success | Exact | Signed targets | Wrong direction | Missing target | Extra | Changed controls | No syntax |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [rvss-toolVSS](rvss-toolVSS.jsonl) | 64/65 | 33/65 | 58/59 | 0 | 1 | 43 | 0/7 | 0 |
| [rvss-wireVSS](rvss-wireVSS.jsonl) | 63/65 | 32/65 | 57/59 | 1 | 1 | 44 | 0/7 | 0 |
| [brainvss-toolVSS](brainvss-toolVSS.jsonl) | 63/65 | 33/65 | 57/59 | 0 | 2 | 42 | 0/7 | 0 |
| [brainvss-wireVSS](brainvss-wireVSS.jsonl) | 63/65 | 31/65 | 57/59 | 0 | 2 | 46 | 0/7 | 0 |
| [MiniLM-trained-toolVSS](MiniLM-trained-toolVSS.jsonl) | 56/65 | 51/65 | 51/59 | 3 | 5 | 10 | 1/7 | 0 |
| [MiniLM-trained-wireVSS](MiniLM-trained-wireVSS.jsonl) | 55/65 | 51/65 | 49/59 | 5 | 5 | 12 | 1/7 | 0 |
| [MiniLM-toolVSS](MiniLM-toolVSS.jsonl) | 65/65 | 53/65 | 59/59 | 0 | 0 | 14 | 0/7 | 0 |
| [MiniLM-wireVSS](MiniLM-wireVSS.jsonl) | 65/65 | 53/65 | 59/59 | 0 | 0 | 14 | 0/7 | 0 |

## mixed

| Strategy | Success | Exact | Signed targets | Wrong direction | Missing target | Extra | Changed controls | No syntax |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [rvss-toolVSS](rvss-toolVSS.jsonl) | 22/22 | 15/22 | 10/10 | 0 | 0 | 10 | 0/12 | 0 |
| [rvss-wireVSS](rvss-wireVSS.jsonl) | 22/22 | 15/22 | 10/10 | 0 | 0 | 10 | 0/12 | 0 |
| [brainvss-toolVSS](brainvss-toolVSS.jsonl) | 22/22 | 15/22 | 10/10 | 0 | 0 | 10 | 0/12 | 0 |
| [brainvss-wireVSS](brainvss-wireVSS.jsonl) | 22/22 | 15/22 | 10/10 | 0 | 0 | 10 | 0/12 | 0 |
| [MiniLM-trained-toolVSS](MiniLM-trained-toolVSS.jsonl) | 16/22 | 15/22 | 9/10 | 1 | 0 | 6 | 5/12 | 0 |
| [MiniLM-trained-wireVSS](MiniLM-trained-wireVSS.jsonl) | 19/22 | 17/22 | 7/10 | 0 | 3 | 4 | 0/12 | 0 |
| [MiniLM-toolVSS](MiniLM-toolVSS.jsonl) | 22/22 | 18/22 | 10/10 | 0 | 0 | 5 | 0/12 | 0 |
| [MiniLM-wireVSS](MiniLM-wireVSS.jsonl) | 22/22 | 19/22 | 10/10 | 0 | 0 | 4 | 0/12 | 0 |

## challenge

| Strategy | Success | Exact | Signed targets | Wrong direction | Missing target | Extra | Changed controls | No syntax |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [rvss-toolVSS](rvss-toolVSS.jsonl) | 19/40 | 0/40 | 19/40 | 2 | 19 | 74 | — | 0 |
| [rvss-wireVSS](rvss-wireVSS.jsonl) | 18/40 | 0/40 | 18/40 | 2 | 20 | 73 | — | 0 |
| [brainvss-toolVSS](brainvss-toolVSS.jsonl) | 18/40 | 0/40 | 18/40 | 2 | 20 | 77 | — | 0 |
| [brainvss-wireVSS](brainvss-wireVSS.jsonl) | 22/40 | 0/40 | 22/40 | 3 | 15 | 71 | — | 0 |
| [MiniLM-trained-toolVSS](MiniLM-trained-toolVSS.jsonl) | 11/40 | 9/40 | 11/40 | 4 | 25 | 20 | — | 0 |
| [MiniLM-trained-wireVSS](MiniLM-trained-wireVSS.jsonl) | 9/40 | 7/40 | 9/40 | 4 | 27 | 20 | — | 0 |
| [MiniLM-toolVSS](MiniLM-toolVSS.jsonl) | 21/40 | 6/40 | 21/40 | 1 | 18 | 40 | — | 0 |
| [MiniLM-wireVSS](MiniLM-wireVSS.jsonl) | 21/40 | 6/40 | 21/40 | 1 | 18 | 40 | — | 0 |

## unseen

| Strategy | Success | Exact | Signed targets | Wrong direction | Missing target | Extra | Changed controls | No syntax |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [rvss-toolVSS](rvss-toolVSS.jsonl) | 33/40 | 7/40 | 33/40 | 2 | 5 | 50 | — | 0 |
| [rvss-wireVSS](rvss-wireVSS.jsonl) | 34/40 | 8/40 | 34/40 | 2 | 4 | 51 | — | 0 |
| [brainvss-toolVSS](brainvss-toolVSS.jsonl) | 34/40 | 7/40 | 34/40 | 2 | 4 | 52 | — | 0 |
| [brainvss-wireVSS](brainvss-wireVSS.jsonl) | 35/40 | 10/40 | 35/40 | 2 | 3 | 51 | — | 0 |
| [MiniLM-trained-toolVSS](MiniLM-trained-toolVSS.jsonl) | 16/40 | 11/40 | 16/40 | 3 | 21 | 23 | — | 0 |
| [MiniLM-trained-wireVSS](MiniLM-trained-wireVSS.jsonl) | 14/40 | 9/40 | 14/40 | 6 | 20 | 16 | — | 0 |
| [MiniLM-toolVSS](MiniLM-toolVSS.jsonl) | 31/40 | 13/40 | 31/40 | 0 | 9 | 22 | — | 0 |
| [MiniLM-wireVSS](MiniLM-wireVSS.jsonl) | 31/40 | 13/40 | 31/40 | 0 | 9 | 22 | — | 0 |

## reserve

| Strategy | Success | Exact | Signed targets | Wrong direction | Missing target | Extra | Changed controls | No syntax |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [rvss-toolVSS](rvss-toolVSS.jsonl) | 16/40 | 7/40 | 20/55 | 3 | 32 | 42 | — | 0 |
| [rvss-wireVSS](rvss-wireVSS.jsonl) | 16/40 | 6/40 | 20/55 | 3 | 32 | 39 | — | 0 |
| [brainvss-toolVSS](brainvss-toolVSS.jsonl) | 17/40 | 5/40 | 22/55 | 1 | 32 | 46 | — | 0 |
| [brainvss-wireVSS](brainvss-wireVSS.jsonl) | 17/40 | 6/40 | 23/55 | 1 | 31 | 43 | — | 0 |
| [MiniLM-trained-toolVSS](MiniLM-trained-toolVSS.jsonl) | 11/40 | 10/40 | 12/55 | 1 | 42 | 16 | — | 0 |
| [MiniLM-trained-wireVSS](MiniLM-trained-wireVSS.jsonl) | 13/40 | 11/40 | 14/55 | 3 | 38 | 17 | — | 0 |
| [MiniLM-toolVSS](MiniLM-toolVSS.jsonl) | 17/40 | 8/40 | 27/55 | 3 | 25 | 23 | — | 0 |
| [MiniLM-wireVSS](MiniLM-wireVSS.jsonl) | 17/40 | 8/40 | 27/55 | 3 | 25 | 23 | — | 0 |
