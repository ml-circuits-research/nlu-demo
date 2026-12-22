# Drawing on crowded boards · fit · 300 development requests

[Protocol](../../../../scripts/context/clutter-panels.md) · [Per-condition counts and timings](full.json) · [pworker jobs](full.jobs.json)

The order changes, with the same identifiers, geometry and request. Early, middle and late show exact scenes including any rejected transaction as a failure. Comparable requires three model verdicts. Verdict flips count a success and a failure on the same request. Different calls can still lead to the same grade. Count each request once per size in those last two columns.

| Model | Object wires | Short | Early | Middle | Late | Comparable | Verdict flips | Different calls |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| wireVSS-copied | 256 | 37 | 6 | 6 | 6 | 300 | 0 | 109 |
| wireVSS-copied | 1000 | 37 | 4 | 4 | 4 | 300 | 0 | 123 |
| wireVSS-copied | 4000 | 37 | 3 | 2 | 3 | 300 | 1 | 93 |
| wireVSS-relative | 256 | 42 | 6 | 7 | 6 | 300 | 2 | 25 |
| wireVSS-relative | 1000 | 42 | 4 | 3 | 3 | 300 | 1 | 12 |
| wireVSS-relative | 4000 | 42 | 2 | 1 | 1 | 300 | 1 | 10 |
| wireVSS-split | 256 | 36 | 8 | 8 | 8 | 300 | 0 | 0 |
| wireVSS-split | 1000 | 36 | 5 | 5 | 5 | 300 | 0 | 0 |
| wireVSS-split | 4000 | 36 | 5 | 5 | 5 | 300 | 0 | 0 |
| toolVSS-sum | 256 | 18 | 3 | 3 | 3 | 300 | 0 | 0 |
| toolVSS-sum | 1000 | 18 | 2 | 2 | 2 | 300 | 0 | 0 |
| toolVSS-sum | 4000 | 18 | 2 | 2 | 2 | 300 | 0 | 0 |

16,000 and 64,000 object wires exceed capacity in each of the 300 cases at every placement and for each policy. No model ran on those boards.

## Failures and program lengths

Attempted includes missing readings and unsupported cases within each measured condition. Strict treats any program with more than 20 decisions as a failure. Other errors include reader, request, inference and grading errors.

| Model | Condition | Attempted | Invoked | Exact | Wrong effect | Refused | Clarification | Capacity | Other errors | Over 20 | Strict |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| wireVSS-copied | short | 300 | 300 | 37 | 218 | 45 | 0 | 0 | 0 | 0 | 37 |
| wireVSS-copied | 256-early | 300 | 300 | 6 | 260 | 34 | 0 | 0 | 0 | 0 | 6 |
| wireVSS-copied | 256-middle | 300 | 300 | 6 | 261 | 33 | 0 | 0 | 0 | 0 | 6 |
| wireVSS-copied | 256-late | 300 | 300 | 6 | 262 | 32 | 0 | 0 | 0 | 0 | 6 |
| wireVSS-copied | 1000-early | 300 | 300 | 4 | 264 | 32 | 0 | 0 | 0 | 0 | 4 |
| wireVSS-copied | 1000-middle | 300 | 300 | 4 | 263 | 33 | 0 | 0 | 0 | 0 | 4 |
| wireVSS-copied | 1000-late | 300 | 300 | 4 | 264 | 32 | 0 | 0 | 0 | 0 | 4 |
| wireVSS-copied | 4000-early | 300 | 300 | 3 | 260 | 37 | 0 | 0 | 0 | 0 | 3 |
| wireVSS-copied | 4000-middle | 300 | 300 | 2 | 263 | 35 | 0 | 0 | 0 | 0 | 2 |
| wireVSS-copied | 4000-late | 300 | 300 | 3 | 261 | 36 | 0 | 0 | 0 | 0 | 3 |
| wireVSS-relative | short | 300 | 300 | 42 | 213 | 45 | 0 | 0 | 0 | 0 | 42 |
| wireVSS-relative | 256-early | 300 | 300 | 6 | 264 | 30 | 0 | 0 | 0 | 0 | 6 |
| wireVSS-relative | 256-middle | 300 | 300 | 7 | 262 | 31 | 0 | 0 | 0 | 0 | 7 |
| wireVSS-relative | 256-late | 300 | 300 | 6 | 264 | 30 | 0 | 0 | 0 | 0 | 6 |
| wireVSS-relative | 1000-early | 300 | 300 | 4 | 268 | 28 | 0 | 0 | 0 | 0 | 4 |
| wireVSS-relative | 1000-middle | 300 | 300 | 3 | 269 | 28 | 0 | 0 | 0 | 0 | 3 |
| wireVSS-relative | 1000-late | 300 | 300 | 3 | 269 | 28 | 0 | 0 | 0 | 0 | 3 |
| wireVSS-relative | 4000-early | 300 | 300 | 2 | 267 | 31 | 0 | 0 | 0 | 0 | 2 |
| wireVSS-relative | 4000-middle | 300 | 300 | 1 | 268 | 31 | 0 | 0 | 0 | 0 | 1 |
| wireVSS-relative | 4000-late | 300 | 300 | 1 | 268 | 31 | 0 | 0 | 0 | 0 | 1 |
| wireVSS-split | short | 300 | 300 | 36 | 235 | 29 | 0 | 0 | 0 | 0 | 36 |
| wireVSS-split | 256-early | 300 | 300 | 8 | 270 | 22 | 0 | 0 | 0 | 0 | 8 |
| wireVSS-split | 256-middle | 300 | 300 | 8 | 270 | 22 | 0 | 0 | 0 | 0 | 8 |
| wireVSS-split | 256-late | 300 | 300 | 8 | 270 | 22 | 0 | 0 | 0 | 0 | 8 |
| wireVSS-split | 1000-early | 300 | 300 | 5 | 275 | 20 | 0 | 0 | 0 | 0 | 5 |
| wireVSS-split | 1000-middle | 300 | 300 | 5 | 275 | 20 | 0 | 0 | 0 | 0 | 5 |
| wireVSS-split | 1000-late | 300 | 300 | 5 | 275 | 20 | 0 | 0 | 0 | 0 | 5 |
| wireVSS-split | 4000-early | 300 | 300 | 5 | 268 | 27 | 0 | 0 | 0 | 0 | 5 |
| wireVSS-split | 4000-middle | 300 | 300 | 5 | 268 | 27 | 0 | 0 | 0 | 0 | 5 |
| wireVSS-split | 4000-late | 300 | 300 | 5 | 268 | 27 | 0 | 0 | 0 | 0 | 5 |
| toolVSS-sum | short | 300 | 300 | 18 | 216 | 66 | 0 | 0 | 0 | 0 | 18 |
| toolVSS-sum | 256-early | 300 | 300 | 3 | 244 | 53 | 0 | 0 | 0 | 0 | 3 |
| toolVSS-sum | 256-middle | 300 | 300 | 3 | 244 | 53 | 0 | 0 | 0 | 0 | 3 |
| toolVSS-sum | 256-late | 300 | 300 | 3 | 244 | 53 | 0 | 0 | 0 | 0 | 3 |
| toolVSS-sum | 1000-early | 300 | 300 | 2 | 237 | 61 | 0 | 0 | 0 | 0 | 2 |
| toolVSS-sum | 1000-middle | 300 | 300 | 2 | 237 | 61 | 0 | 0 | 0 | 0 | 2 |
| toolVSS-sum | 1000-late | 300 | 300 | 2 | 237 | 61 | 0 | 0 | 0 | 0 | 2 |
| toolVSS-sum | 4000-early | 300 | 300 | 2 | 185 | 113 | 0 | 0 | 0 | 0 | 2 |
| toolVSS-sum | 4000-middle | 300 | 300 | 2 | 185 | 113 | 0 | 0 | 0 | 0 | 2 |
| toolVSS-sum | 4000-late | 300 | 300 | 2 | 185 | 113 | 0 | 0 | 0 | 0 | 2 |

## Paired change after training

[Baseline](../board-baseline-v1/full.md) on the same requests and conditions. Gains and losses refer to original exact-scene grading. Each comparison includes all scheduled cases.

| Model | Condition | Before | After | Gains | Losses |
|---|---|---:|---:|---:|---:|
| wireVSS-copied | short | 21 | 37 | 31 | 15 |
| wireVSS-copied | 256-early | 6 | 6 | 6 | 6 |
| wireVSS-copied | 256-middle | 1 | 6 | 6 | 1 |
| wireVSS-copied | 256-late | 1 | 6 | 6 | 1 |
| wireVSS-copied | 1000-early | 4 | 4 | 4 | 4 |
| wireVSS-copied | 1000-middle | 0 | 4 | 4 | 0 |
| wireVSS-copied | 1000-late | 0 | 4 | 4 | 0 |
| wireVSS-copied | 4000-early | 5 | 3 | 3 | 5 |
| wireVSS-copied | 4000-middle | 0 | 2 | 2 | 0 |
| wireVSS-copied | 4000-late | 0 | 3 | 3 | 0 |
| wireVSS-relative | short | 21 | 42 | 37 | 16 |
| wireVSS-relative | 256-early | 7 | 6 | 6 | 7 |
| wireVSS-relative | 256-middle | 1 | 7 | 7 | 1 |
| wireVSS-relative | 256-late | 1 | 6 | 6 | 1 |
| wireVSS-relative | 1000-early | 3 | 4 | 4 | 3 |
| wireVSS-relative | 1000-middle | 0 | 3 | 3 | 0 |
| wireVSS-relative | 1000-late | 0 | 3 | 3 | 0 |
| wireVSS-relative | 4000-early | 4 | 2 | 2 | 4 |
| wireVSS-relative | 4000-middle | 0 | 1 | 1 | 0 |
| wireVSS-relative | 4000-late | 0 | 1 | 1 | 0 |
| wireVSS-split | short | 22 | 36 | 32 | 18 |
| wireVSS-split | 256-early | 1 | 8 | 7 | 0 |
| wireVSS-split | 256-middle | 1 | 8 | 7 | 0 |
| wireVSS-split | 256-late | 1 | 8 | 7 | 0 |
| wireVSS-split | 1000-early | 0 | 5 | 5 | 0 |
| wireVSS-split | 1000-middle | 0 | 5 | 5 | 0 |
| wireVSS-split | 1000-late | 0 | 5 | 5 | 0 |
| wireVSS-split | 4000-early | 0 | 5 | 5 | 0 |
| wireVSS-split | 4000-middle | 0 | 5 | 5 | 0 |
| wireVSS-split | 4000-late | 0 | 5 | 5 | 0 |
| toolVSS-sum | short | 12 | 18 | 16 | 10 |
| toolVSS-sum | 256-early | 0 | 3 | 3 | 0 |
| toolVSS-sum | 256-middle | 0 | 3 | 3 | 0 |
| toolVSS-sum | 256-late | 0 | 3 | 3 | 0 |
| toolVSS-sum | 1000-early | 0 | 2 | 2 | 0 |
| toolVSS-sum | 1000-middle | 0 | 2 | 2 | 0 |
| toolVSS-sum | 1000-late | 0 | 2 | 2 | 0 |
| toolVSS-sum | 4000-early | 0 | 2 | 2 | 0 |
| toolVSS-sum | 4000-middle | 0 | 2 | 2 | 0 |
| toolVSS-sum | 4000-late | 0 | 2 | 2 | 0 |
