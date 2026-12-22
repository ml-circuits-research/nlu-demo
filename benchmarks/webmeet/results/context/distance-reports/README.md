# Drawing after a reference in an earlier exchange

[Cases](../../../cases/context/) · [Source](../../../scripts/context/distance-run.mjs) · [toolVSS count](toolVSS-full/summary.json) · [wireVSS count](wireVSS-full/summary.json) · [Raw toolVSS](../distance-runs/toolVSS-full) · [Raw wireVSS](../distance-runs/wireVSS-full)

The two full simulation-v1 policies get the same visible development inputs. Each condition has 160 authored requests, each with two assignments of the roles. These pairs are dependent. The VM prepares the state without credit. Only the final prediction is evaluated. Exact counts require the complete expected scene and no other writes. Refusals and committed incorrect scenes are distinct outcomes.

| Condition, 320 attempts each | wireVSS exact | Refused | toolVSS exact | Refused |
|---|---:|---:|---:|---:|
| Short setup | 8 | 29 | 7 | 16 |
| Named directly | 4 | 6 | 0 | 295 |
| Immediate | 3 | 30 | 0 | 106 |
| 1 turn earlier | 6 | 5 | 0 | 291 |
| 5 turns earlier | 5 | 3 | 0 | 291 |
| 20 turns earlier | 2 | 2 | 0 | 293 |
| 50 turns earlier | 4 | 4 | 0 | 302 |
| Repeated, 1 | 2 | 32 | 0 | 125 |
| Repeated, 5 | 2 | 28 | 0 | 132 |
| Repeated, 20 | 2 | 28 | 0 | 128 |
| Repeated, 50 | 3 | 40 | 0 | 139 |

At lag 1, wireVSS committed an incorrect scene in 309 of 320 attempts. toolVSS refused 291. Even giving the names directly rarely produces the requested effect. This comparison cannot isolate retention from planning or argument selection failures. A high execution rate alone is a poor measure of intention.

Runs gpu-f3da9afdc08b and gpu-b271b7787341. The second finished all predictions but failed during reporting. Its recount uses the frozen lags in the input registration. No case or decision changed.
