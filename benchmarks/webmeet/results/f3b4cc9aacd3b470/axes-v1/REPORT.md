# Axis comparison · f3b4cc9aacd3b470

One shared training set with 2365 distinct sentences. The four wire options use only SOP syntax for prediction, including a sparse estimate from observed literals. The two MiniLM-trained rows swap in the frozen MiniLM embedding before fitting the same VSS sequence architectures. MiniLM rows with no “trained” qualifier use the original chat detector and rules. Inspect the individual JSONL files for every prediction.

A success requires every named axis with the correct direction, or silence on a control. Exact also rejects any extra observation. Unlabelled observations are not necessarily false. An empty reading fails the turn. A wrong direction is counted separately from a missing prediction. The displayed chat can still hand off a non-profile turn to its regular model.

## holdout

| Strategy | Success | Exact | Signed targets | Wrong direction | Missing target | Extra | Changed controls | No syntax |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [rvss-toolVSS](rvss-toolVSS.jsonl) | 66/72 | 63/72 | 60/66 | 0 | 6 | 6 | 0/12 | 0 |
| [rvss-wireVSS](rvss-wireVSS.jsonl) | 66/72 | 63/72 | 60/66 | 0 | 6 | 6 | 0/12 | 0 |
| [brainvss-toolVSS](brainvss-toolVSS.jsonl) | 67/72 | 63/72 | 61/66 | 0 | 5 | 6 | 0/12 | 0 |
| [brainvss-wireVSS](brainvss-wireVSS.jsonl) | 67/72 | 62/72 | 61/66 | 0 | 5 | 7 | 0/12 | 0 |
| [MiniLM-trained-toolVSS](MiniLM-trained-toolVSS.jsonl) | 57/72 | 52/72 | 53/66 | 5 | 8 | 10 | 3/12 | 0 |
| [MiniLM-trained-wireVSS](MiniLM-trained-wireVSS.jsonl) | 57/72 | 54/72 | 52/66 | 6 | 8 | 8 | 2/12 | 0 |

## contrasts

| Strategy | Success | Exact | Signed targets | Wrong direction | Missing target | Extra | Changed controls | No syntax |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [rvss-toolVSS](rvss-toolVSS.jsonl) | 43/48 | 43/48 | 43/48 | 0 | 5 | 4 | — | 0 |
| [rvss-wireVSS](rvss-wireVSS.jsonl) | 44/48 | 44/48 | 44/48 | 0 | 4 | 3 | — | 0 |
| [brainvss-toolVSS](brainvss-toolVSS.jsonl) | 40/48 | 40/48 | 40/48 | 0 | 8 | 5 | — | 0 |
| [brainvss-wireVSS](brainvss-wireVSS.jsonl) | 43/48 | 43/48 | 43/48 | 0 | 5 | 3 | — | 0 |
| [MiniLM-trained-toolVSS](MiniLM-trained-toolVSS.jsonl) | 48/48 | 42/48 | 48/48 | 0 | 0 | 6 | — | 0 |
| [MiniLM-trained-wireVSS](MiniLM-trained-wireVSS.jsonl) | 46/48 | 43/48 | 46/48 | 0 | 2 | 5 | — | 0 |

## scope

| Strategy | Success | Exact | Signed targets | Wrong direction | Missing target | Extra | Changed controls | No syntax |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [rvss-toolVSS](rvss-toolVSS.jsonl) | 17/24 | 17/24 | 15/23 | 5 | 3 | 0 | 0/8 | 1 |
| [rvss-wireVSS](rvss-wireVSS.jsonl) | 15/24 | 15/24 | 13/23 | 5 | 5 | 0 | 0/8 | 1 |
| [brainvss-toolVSS](brainvss-toolVSS.jsonl) | 18/24 | 18/24 | 17/23 | 5 | 1 | 0 | 0/8 | 0 |
| [brainvss-wireVSS](brainvss-wireVSS.jsonl) | 15/24 | 15/24 | 14/23 | 5 | 4 | 0 | 0/8 | 0 |
| [MiniLM-trained-toolVSS](MiniLM-trained-toolVSS.jsonl) | 5/24 | 5/24 | 6/23 | 8 | 9 | 7 | 4/8 | 0 |
| [MiniLM-trained-wireVSS](MiniLM-trained-wireVSS.jsonl) | 5/24 | 5/24 | 5/23 | 7 | 11 | 5 | 4/8 | 0 |

## fresh

| Strategy | Success | Exact | Signed targets | Wrong direction | Missing target | Extra | Changed controls | No syntax |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [rvss-toolVSS](rvss-toolVSS.jsonl) | 10/40 | 6/40 | 29/67 | 1 | 37 | 28 | — | 0 |
| [rvss-wireVSS](rvss-wireVSS.jsonl) | 10/40 | 6/40 | 27/67 | 1 | 39 | 31 | — | 0 |
| [brainvss-toolVSS](brainvss-toolVSS.jsonl) | 10/40 | 6/40 | 28/67 | 1 | 38 | 28 | — | 0 |
| [brainvss-wireVSS](brainvss-wireVSS.jsonl) | 11/40 | 6/40 | 28/67 | 2 | 37 | 27 | — | 0 |
| [MiniLM-trained-toolVSS](MiniLM-trained-toolVSS.jsonl) | 4/40 | 3/40 | 11/67 | 0 | 56 | 17 | — | 0 |
| [MiniLM-trained-wireVSS](MiniLM-trained-wireVSS.jsonl) | 3/40 | 3/40 | 11/67 | 2 | 54 | 14 | — | 0 |

## discovery

| Strategy | Success | Exact | Signed targets | Wrong direction | Missing target | Extra | Changed controls | No syntax |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [rvss-toolVSS](rvss-toolVSS.jsonl) | 60/65 | 46/65 | 54/59 | 1 | 4 | 18 | 0/7 | 0 |
| [rvss-wireVSS](rvss-wireVSS.jsonl) | 60/65 | 47/65 | 54/59 | 2 | 3 | 15 | 0/7 | 0 |
| [brainvss-toolVSS](brainvss-toolVSS.jsonl) | 60/65 | 48/65 | 54/59 | 1 | 4 | 14 | 0/7 | 0 |
| [brainvss-wireVSS](brainvss-wireVSS.jsonl) | 58/65 | 41/65 | 52/59 | 2 | 5 | 21 | 0/7 | 0 |
| [MiniLM-trained-toolVSS](MiniLM-trained-toolVSS.jsonl) | 51/65 | 43/65 | 45/59 | 5 | 9 | 15 | 1/7 | 0 |
| [MiniLM-trained-wireVSS](MiniLM-trained-wireVSS.jsonl) | 48/65 | 47/65 | 42/59 | 7 | 10 | 11 | 1/7 | 0 |

## mixed

| Strategy | Success | Exact | Signed targets | Wrong direction | Missing target | Extra | Changed controls | No syntax |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [rvss-toolVSS](rvss-toolVSS.jsonl) | 21/22 | 19/22 | 9/10 | 0 | 1 | 3 | 0/12 | 0 |
| [rvss-wireVSS](rvss-wireVSS.jsonl) | 19/22 | 18/22 | 7/10 | 0 | 3 | 5 | 0/12 | 0 |
| [brainvss-toolVSS](brainvss-toolVSS.jsonl) | 21/22 | 18/22 | 9/10 | 0 | 1 | 5 | 0/12 | 0 |
| [brainvss-wireVSS](brainvss-wireVSS.jsonl) | 19/22 | 16/22 | 7/10 | 0 | 3 | 7 | 0/12 | 0 |
| [MiniLM-trained-toolVSS](MiniLM-trained-toolVSS.jsonl) | 19/22 | 18/22 | 7/10 | 1 | 2 | 2 | 0/12 | 0 |
| [MiniLM-trained-wireVSS](MiniLM-trained-wireVSS.jsonl) | 18/22 | 17/22 | 6/10 | 1 | 3 | 2 | 0/12 | 0 |

## challenge

| Strategy | Success | Exact | Signed targets | Wrong direction | Missing target | Extra | Changed controls | No syntax |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [rvss-toolVSS](rvss-toolVSS.jsonl) | 16/40 | 0/40 | 16/40 | 2 | 22 | 49 | — | 0 |
| [rvss-wireVSS](rvss-wireVSS.jsonl) | 18/40 | 1/40 | 18/40 | 2 | 20 | 44 | — | 0 |
| [brainvss-toolVSS](brainvss-toolVSS.jsonl) | 14/40 | 0/40 | 14/40 | 1 | 25 | 50 | — | 0 |
| [brainvss-wireVSS](brainvss-wireVSS.jsonl) | 16/40 | 1/40 | 16/40 | 2 | 22 | 47 | — | 0 |
| [MiniLM-trained-toolVSS](MiniLM-trained-toolVSS.jsonl) | 7/40 | 4/40 | 7/40 | 3 | 30 | 20 | — | 0 |
| [MiniLM-trained-wireVSS](MiniLM-trained-wireVSS.jsonl) | 9/40 | 9/40 | 9/40 | 1 | 30 | 14 | — | 0 |

## unseen

| Strategy | Success | Exact | Signed targets | Wrong direction | Missing target | Extra | Changed controls | No syntax |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [rvss-toolVSS](rvss-toolVSS.jsonl) | 27/40 | 16/40 | 27/40 | 2 | 11 | 27 | — | 0 |
| [rvss-wireVSS](rvss-wireVSS.jsonl) | 25/40 | 15/40 | 25/40 | 2 | 13 | 28 | — | 0 |
| [brainvss-toolVSS](brainvss-toolVSS.jsonl) | 27/40 | 16/40 | 27/40 | 2 | 11 | 27 | — | 0 |
| [brainvss-wireVSS](brainvss-wireVSS.jsonl) | 28/40 | 15/40 | 28/40 | 1 | 11 | 27 | — | 0 |
| [MiniLM-trained-toolVSS](MiniLM-trained-toolVSS.jsonl) | 10/40 | 10/40 | 10/40 | 1 | 29 | 18 | — | 0 |
| [MiniLM-trained-wireVSS](MiniLM-trained-wireVSS.jsonl) | 13/40 | 13/40 | 13/40 | 1 | 26 | 11 | — | 0 |

## reserve

| Strategy | Success | Exact | Signed targets | Wrong direction | Missing target | Extra | Changed controls | No syntax |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [rvss-toolVSS](rvss-toolVSS.jsonl) | 14/40 | 6/40 | 16/55 | 3 | 36 | 26 | — | 0 |
| [rvss-wireVSS](rvss-wireVSS.jsonl) | 14/40 | 6/40 | 15/55 | 3 | 37 | 26 | — | 0 |
| [brainvss-toolVSS](brainvss-toolVSS.jsonl) | 15/40 | 6/40 | 18/55 | 1 | 36 | 31 | — | 0 |
| [brainvss-wireVSS](brainvss-wireVSS.jsonl) | 15/40 | 6/40 | 19/55 | 1 | 35 | 30 | — | 0 |
| [MiniLM-trained-toolVSS](MiniLM-trained-toolVSS.jsonl) | 7/40 | 7/40 | 8/55 | 0 | 47 | 14 | — | 0 |
| [MiniLM-trained-wireVSS](MiniLM-trained-wireVSS.jsonl) | 10/40 | 8/40 | 12/55 | 2 | 41 | 13 | — | 0 |
