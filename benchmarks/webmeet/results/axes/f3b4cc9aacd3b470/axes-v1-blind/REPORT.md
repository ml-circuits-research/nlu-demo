# Axis comparison · f3b4cc9aacd3b470

One shared training set with 2365 distinct sentences. The four wire options use only SOP syntax for prediction, including a sparse estimate from observed literals. The two MiniLM-trained rows swap in the frozen MiniLM embedding before fitting the same VSS sequence architectures. MiniLM rows with no “trained” qualifier use the original chat detector and rules. Inspect the individual JSONL files for every prediction.

A success requires every named axis with the correct direction, or silence on a control. Exact also rejects any extra observation. Unlabelled observations are not necessarily false. An empty reading fails the turn. A wrong direction is counted separately from a missing prediction. The displayed chat can still hand off a non-profile turn to its regular model.

## blind

| Strategy | Success | Exact | Signed targets | Wrong direction | Missing target | Extra | Changed controls | No syntax |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [rvss-toolVSS](rvss-toolVSS.jsonl) | 30/60 | 26/60 | 29/60 | 4 | 27 | 24 | 2/12 | 0 |
| [rvss-wireVSS](rvss-wireVSS.jsonl) | 29/60 | 23/60 | 29/60 | 4 | 27 | 24 | 2/12 | 0 |
| [brainvss-toolVSS](brainvss-toolVSS.jsonl) | 31/60 | 27/60 | 30/60 | 3 | 27 | 24 | 2/12 | 0 |
| [brainvss-wireVSS](brainvss-wireVSS.jsonl) | 27/60 | 22/60 | 27/60 | 5 | 28 | 24 | 2/12 | 0 |
| [MiniLM-trained-toolVSS](MiniLM-trained-toolVSS.jsonl) | 22/60 | 21/60 | 20/60 | 3 | 37 | 29 | 2/12 | 0 |
| [MiniLM-trained-wireVSS](MiniLM-trained-wireVSS.jsonl) | 27/60 | 25/60 | 23/60 | 3 | 34 | 18 | 1/12 | 0 |
