# Drawing on crowded boards · baseline · 300 development requests

[Protocol](../../../../scripts/context/clutter-panels.md) · [Per-condition counts and timings](full.json) · [pworker jobs](full.jobs.json)

The order changes, with the same identifiers, geometry and request. Early, middle and late show exact scenes including any rejected transaction as a failure. Comparable requires three model verdicts. Verdict flips count a success and a failure on the same request. Different calls can still lead to the same grade. Count each request once per size in those last two columns.

| Model | Object wires | Short | Early | Middle | Late | Comparable | Verdict flips | Different calls |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| wireVSS-copied | 256 | 21 | 6 | 1 | 1 | 300 | 7 | 158 |
| wireVSS-copied | 1000 | 21 | 4 | 0 | 0 | 300 | 4 | 142 |
| wireVSS-copied | 4000 | 21 | 5 | 0 | 0 | 300 | 5 | 136 |
| wireVSS-relative | 256 | 21 | 7 | 1 | 1 | 300 | 9 | 145 |
| wireVSS-relative | 1000 | 21 | 3 | 0 | 0 | 300 | 3 | 110 |
| wireVSS-relative | 4000 | 21 | 4 | 0 | 0 | 300 | 4 | 93 |
| wireVSS-split | 256 | 22 | 1 | 1 | 1 | 300 | 0 | 0 |
| wireVSS-split | 1000 | 22 | 0 | 0 | 0 | 300 | 0 | 0 |
| wireVSS-split | 4000 | 22 | 0 | 0 | 0 | 300 | 0 | 0 |
| toolVSS-sum | 256 | 12 | 0 | 0 | 0 | 300 | 0 | 0 |
| toolVSS-sum | 1000 | 12 | 0 | 0 | 0 | 300 | 0 | 0 |
| toolVSS-sum | 4000 | 12 | 0 | 0 | 0 | 300 | 0 | 0 |

16,000 and 64,000 object wires exceed capacity in each of the 300 cases at every placement and for each policy. No model ran on those boards.

## Failures and program lengths

Attempted includes missing readings and unsupported cases within each measured condition. Strict treats any program with more than 20 decisions as a failure. Other errors include reader, request, inference and grading errors.

| Model | Condition | Attempted | Invoked | Exact | Wrong effect | Refused | Clarification | Capacity | Other errors | Over 20 | Strict |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| wireVSS-copied | short | 300 | 300 | 21 | 230 | 36 | 13 | 0 | 0 | 0 | 21 |
| wireVSS-copied | 256-early | 300 | 300 | 6 | 235 | 29 | 30 | 0 | 0 | 0 | 6 |
| wireVSS-copied | 256-middle | 300 | 300 | 1 | 236 | 32 | 31 | 0 | 0 | 0 | 1 |
| wireVSS-copied | 256-late | 300 | 300 | 1 | 236 | 32 | 31 | 0 | 0 | 0 | 1 |
| wireVSS-copied | 1000-early | 300 | 300 | 4 | 219 | 44 | 33 | 0 | 0 | 0 | 4 |
| wireVSS-copied | 1000-middle | 300 | 300 | 0 | 225 | 44 | 31 | 0 | 0 | 0 | 0 |
| wireVSS-copied | 1000-late | 300 | 300 | 0 | 225 | 44 | 31 | 0 | 0 | 0 | 0 |
| wireVSS-copied | 4000-early | 300 | 300 | 5 | 217 | 52 | 26 | 0 | 0 | 0 | 5 |
| wireVSS-copied | 4000-middle | 300 | 300 | 0 | 224 | 51 | 25 | 0 | 0 | 0 | 0 |
| wireVSS-copied | 4000-late | 300 | 300 | 0 | 224 | 50 | 26 | 0 | 0 | 0 | 0 |
| wireVSS-relative | short | 300 | 300 | 21 | 226 | 37 | 16 | 0 | 0 | 0 | 21 |
| wireVSS-relative | 256-early | 300 | 300 | 7 | 226 | 35 | 32 | 0 | 0 | 0 | 7 |
| wireVSS-relative | 256-middle | 300 | 300 | 1 | 234 | 35 | 30 | 0 | 0 | 0 | 1 |
| wireVSS-relative | 256-late | 300 | 300 | 1 | 234 | 35 | 30 | 0 | 0 | 0 | 1 |
| wireVSS-relative | 1000-early | 300 | 300 | 3 | 220 | 38 | 39 | 0 | 0 | 0 | 3 |
| wireVSS-relative | 1000-middle | 300 | 300 | 0 | 223 | 40 | 37 | 0 | 0 | 0 | 0 |
| wireVSS-relative | 1000-late | 300 | 300 | 0 | 223 | 40 | 37 | 0 | 0 | 0 | 0 |
| wireVSS-relative | 4000-early | 300 | 300 | 4 | 215 | 51 | 30 | 0 | 0 | 0 | 4 |
| wireVSS-relative | 4000-middle | 300 | 300 | 0 | 219 | 49 | 32 | 0 | 0 | 0 | 0 |
| wireVSS-relative | 4000-late | 300 | 300 | 0 | 219 | 49 | 32 | 0 | 0 | 0 | 0 |
| wireVSS-split | short | 300 | 300 | 22 | 223 | 36 | 19 | 0 | 0 | 0 | 22 |
| wireVSS-split | 256-early | 300 | 300 | 1 | 232 | 33 | 34 | 0 | 0 | 0 | 1 |
| wireVSS-split | 256-middle | 300 | 300 | 1 | 232 | 33 | 34 | 0 | 0 | 0 | 1 |
| wireVSS-split | 256-late | 300 | 300 | 1 | 232 | 33 | 34 | 0 | 0 | 0 | 1 |
| wireVSS-split | 1000-early | 300 | 300 | 0 | 227 | 42 | 31 | 0 | 0 | 0 | 0 |
| wireVSS-split | 1000-middle | 300 | 300 | 0 | 227 | 42 | 31 | 0 | 0 | 0 | 0 |
| wireVSS-split | 1000-late | 300 | 300 | 0 | 227 | 42 | 31 | 0 | 0 | 0 | 0 |
| wireVSS-split | 4000-early | 300 | 300 | 0 | 224 | 60 | 16 | 0 | 0 | 0 | 0 |
| wireVSS-split | 4000-middle | 300 | 300 | 0 | 224 | 60 | 16 | 0 | 0 | 0 | 0 |
| wireVSS-split | 4000-late | 300 | 300 | 0 | 224 | 60 | 16 | 0 | 0 | 0 | 0 |
| toolVSS-sum | short | 300 | 300 | 12 | 217 | 54 | 17 | 0 | 0 | 0 | 12 |
| toolVSS-sum | 256-early | 300 | 300 | 0 | 0 | 300 | 0 | 0 | 0 | 0 | 0 |
| toolVSS-sum | 256-middle | 300 | 300 | 0 | 0 | 300 | 0 | 0 | 0 | 0 | 0 |
| toolVSS-sum | 256-late | 300 | 300 | 0 | 0 | 300 | 0 | 0 | 0 | 0 | 0 |
| toolVSS-sum | 1000-early | 300 | 300 | 0 | 0 | 300 | 0 | 0 | 0 | 0 | 0 |
| toolVSS-sum | 1000-middle | 300 | 300 | 0 | 0 | 300 | 0 | 0 | 0 | 0 | 0 |
| toolVSS-sum | 1000-late | 300 | 300 | 0 | 0 | 300 | 0 | 0 | 0 | 0 | 0 |
| toolVSS-sum | 4000-early | 300 | 300 | 0 | 0 | 300 | 0 | 0 | 0 | 0 | 0 |
| toolVSS-sum | 4000-middle | 300 | 300 | 0 | 0 | 300 | 0 | 0 | 0 | 0 | 0 |
| toolVSS-sum | 4000-late | 300 | 300 | 0 | 0 | 300 | 0 | 0 | 0 | 0 | 0 |
