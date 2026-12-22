# Drawing on crowded boards · baseline · 156 development requests

[Protocol](../../../../scripts/context/clutter-panels.md) · [Per-condition counts and timings](half.json) · [pworker jobs](half.jobs.json)

The order changes, with the same identifiers, geometry and request. Early, middle and late show exact scenes including any rejected transaction as a failure. Comparable requires three model verdicts. Verdict flips count a success and a failure on the same request. Different calls can still lead to the same grade. Count each request once per size in those last two columns.

| Model | Object wires | Short | Early | Middle | Late | Comparable | Verdict flips | Different calls |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| wireVSS-copied | 256 | 11 | 4 | 0 | 0 | 156 | 4 | 77 |
| wireVSS-copied | 1000 | 11 | 4 | 0 | 0 | 156 | 4 | 71 |
| wireVSS-copied | 4000 | 11 | 5 | 0 | 0 | 156 | 5 | 71 |
| wireVSS-relative | 256 | 11 | 5 | 0 | 0 | 156 | 5 | 72 |
| wireVSS-relative | 1000 | 11 | 3 | 0 | 0 | 156 | 3 | 53 |
| wireVSS-relative | 4000 | 11 | 4 | 0 | 0 | 156 | 4 | 49 |
| wireVSS-split | 256 | 9 | 1 | 1 | 1 | 156 | 0 | 0 |
| wireVSS-split | 1000 | 9 | 0 | 0 | 0 | 156 | 0 | 0 |
| wireVSS-split | 4000 | 9 | 0 | 0 | 0 | 156 | 0 | 0 |
| toolVSS-sum | 256 | 8 | 0 | 0 | 0 | 156 | 0 | 0 |
| toolVSS-sum | 1000 | 8 | 0 | 0 | 0 | 156 | 0 | 0 |
| toolVSS-sum | 4000 | 8 | 0 | 0 | 0 | 156 | 0 | 0 |

16,000 and 64,000 object wires exceed capacity in each of the 156 cases at every placement and for each policy. No model ran on those boards.

## Failures and program lengths

Attempted includes missing readings and unsupported cases within each measured condition. Strict treats any program with more than 20 decisions as a failure. Other errors include reader, request, inference and grading errors.

| Model | Condition | Attempted | Invoked | Exact | Wrong effect | Refused | Clarification | Capacity | Other errors | Over 20 | Strict |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| wireVSS-copied | short | 156 | 156 | 11 | 123 | 16 | 6 | 0 | 0 | 0 | 11 |
| wireVSS-copied | 256-early | 156 | 156 | 4 | 126 | 12 | 14 | 0 | 0 | 0 | 4 |
| wireVSS-copied | 256-middle | 156 | 156 | 0 | 127 | 14 | 15 | 0 | 0 | 0 | 0 |
| wireVSS-copied | 256-late | 156 | 156 | 0 | 127 | 14 | 15 | 0 | 0 | 0 | 0 |
| wireVSS-copied | 1000-early | 156 | 156 | 4 | 115 | 16 | 21 | 0 | 0 | 0 | 4 |
| wireVSS-copied | 1000-middle | 156 | 156 | 0 | 120 | 17 | 19 | 0 | 0 | 0 | 0 |
| wireVSS-copied | 1000-late | 156 | 156 | 0 | 120 | 17 | 19 | 0 | 0 | 0 | 0 |
| wireVSS-copied | 4000-early | 156 | 156 | 5 | 112 | 23 | 16 | 0 | 0 | 0 | 5 |
| wireVSS-copied | 4000-middle | 156 | 156 | 0 | 117 | 23 | 16 | 0 | 0 | 0 | 0 |
| wireVSS-copied | 4000-late | 156 | 156 | 0 | 117 | 22 | 17 | 0 | 0 | 0 | 0 |
| wireVSS-relative | short | 156 | 156 | 11 | 122 | 15 | 8 | 0 | 0 | 0 | 11 |
| wireVSS-relative | 256-early | 156 | 156 | 5 | 121 | 14 | 16 | 0 | 0 | 0 | 5 |
| wireVSS-relative | 256-middle | 156 | 156 | 0 | 126 | 14 | 16 | 0 | 0 | 0 | 0 |
| wireVSS-relative | 256-late | 156 | 156 | 0 | 126 | 14 | 16 | 0 | 0 | 0 | 0 |
| wireVSS-relative | 1000-early | 156 | 156 | 3 | 118 | 14 | 21 | 0 | 0 | 0 | 3 |
| wireVSS-relative | 1000-middle | 156 | 156 | 0 | 121 | 16 | 19 | 0 | 0 | 0 | 0 |
| wireVSS-relative | 1000-late | 156 | 156 | 0 | 121 | 16 | 19 | 0 | 0 | 0 | 0 |
| wireVSS-relative | 4000-early | 156 | 156 | 4 | 113 | 22 | 17 | 0 | 0 | 0 | 4 |
| wireVSS-relative | 4000-middle | 156 | 156 | 0 | 117 | 21 | 18 | 0 | 0 | 0 | 0 |
| wireVSS-relative | 4000-late | 156 | 156 | 0 | 117 | 21 | 18 | 0 | 0 | 0 | 0 |
| wireVSS-split | short | 156 | 156 | 9 | 124 | 13 | 10 | 0 | 0 | 0 | 9 |
| wireVSS-split | 256-early | 156 | 156 | 1 | 124 | 13 | 18 | 0 | 0 | 0 | 1 |
| wireVSS-split | 256-middle | 156 | 156 | 1 | 124 | 13 | 18 | 0 | 0 | 0 | 1 |
| wireVSS-split | 256-late | 156 | 156 | 1 | 124 | 13 | 18 | 0 | 0 | 0 | 1 |
| wireVSS-split | 1000-early | 156 | 156 | 0 | 122 | 17 | 17 | 0 | 0 | 0 | 0 |
| wireVSS-split | 1000-middle | 156 | 156 | 0 | 122 | 17 | 17 | 0 | 0 | 0 | 0 |
| wireVSS-split | 1000-late | 156 | 156 | 0 | 122 | 17 | 17 | 0 | 0 | 0 | 0 |
| wireVSS-split | 4000-early | 156 | 156 | 0 | 119 | 27 | 10 | 0 | 0 | 0 | 0 |
| wireVSS-split | 4000-middle | 156 | 156 | 0 | 119 | 27 | 10 | 0 | 0 | 0 | 0 |
| wireVSS-split | 4000-late | 156 | 156 | 0 | 119 | 27 | 10 | 0 | 0 | 0 | 0 |
| toolVSS-sum | short | 156 | 156 | 8 | 110 | 29 | 9 | 0 | 0 | 0 | 8 |
| toolVSS-sum | 256-early | 156 | 156 | 0 | 0 | 156 | 0 | 0 | 0 | 0 | 0 |
| toolVSS-sum | 256-middle | 156 | 156 | 0 | 0 | 156 | 0 | 0 | 0 | 0 | 0 |
| toolVSS-sum | 256-late | 156 | 156 | 0 | 0 | 156 | 0 | 0 | 0 | 0 | 0 |
| toolVSS-sum | 1000-early | 156 | 156 | 0 | 0 | 156 | 0 | 0 | 0 | 0 | 0 |
| toolVSS-sum | 1000-middle | 156 | 156 | 0 | 0 | 156 | 0 | 0 | 0 | 0 | 0 |
| toolVSS-sum | 1000-late | 156 | 156 | 0 | 0 | 156 | 0 | 0 | 0 | 0 | 0 |
| toolVSS-sum | 4000-early | 156 | 156 | 0 | 0 | 156 | 0 | 0 | 0 | 0 | 0 |
| toolVSS-sum | 4000-middle | 156 | 156 | 0 | 0 | 156 | 0 | 0 | 0 | 0 | 0 |
| toolVSS-sum | 4000-late | 156 | 156 | 0 | 0 | 156 | 0 | 0 | 0 | 0 | 0 |
