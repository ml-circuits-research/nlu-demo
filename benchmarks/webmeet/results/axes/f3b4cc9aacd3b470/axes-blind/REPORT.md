# Axis comparison · f3b4cc9aacd3b470

One shared training set with 2802 distinct sentences. The four wire options use only SOP syntax for prediction, including a sparse estimate from observed literals. The two MiniLM-trained rows swap in the frozen MiniLM embedding before fitting the same VSS sequence architectures. MiniLM rows with no “trained” qualifier use the original chat detector and rules. Inspect the individual JSONL files for every prediction.

A success requires every named axis with the correct direction, or silence on a control. Exact also rejects any extra observation. Unlabelled observations are not necessarily false. An empty reading fails the turn. A wrong direction is counted separately from a missing prediction. The displayed chat can still hand off a non-profile turn to its regular model.

## blind

| Strategy | Success | Exact | Signed targets | Wrong direction | Missing target | Extra | Changed controls | No syntax |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [rvss-toolVSS](rvss-toolVSS.jsonl) | 30/60 | 24/60 | 30/60 | 3 | 27 | 25 | 2/12 | 0 |
| [rvss-wireVSS](rvss-wireVSS.jsonl) | 30/60 | 26/60 | 29/60 | 3 | 28 | 25 | 2/12 | 0 |
| [brainvss-toolVSS](brainvss-toolVSS.jsonl) | 30/60 | 27/60 | 30/60 | 3 | 27 | 23 | 2/12 | 0 |
| [brainvss-wireVSS](brainvss-wireVSS.jsonl) | 29/60 | 23/60 | 28/60 | 3 | 29 | 28 | 2/12 | 0 |
| [MiniLM-trained-toolVSS](MiniLM-trained-toolVSS.jsonl) | 28/60 | 26/60 | 27/60 | 2 | 31 | 29 | 2/12 | 0 |
| [MiniLM-trained-wireVSS](MiniLM-trained-wireVSS.jsonl) | 27/60 | 25/60 | 24/60 | 9 | 27 | 20 | 2/12 | 0 |
| [MiniLM-toolVSS](MiniLM-toolVSS.jsonl) | 34/60 | 24/60 | 33/60 | 3 | 24 | 22 | 1/12 | 0 |
| [MiniLM-wireVSS](MiniLM-wireVSS.jsonl) | 33/60 | 23/60 | 33/60 | 3 | 24 | 23 | 2/12 | 0 |
