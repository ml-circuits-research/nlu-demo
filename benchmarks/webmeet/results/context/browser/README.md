# Chromium editor latency at 4,096 positions

On 21 December 2026, pworker job `gpu-550570bc9cec` completed all eight trials in headless Chromium 154.0.8037.92 on Linux arm64 (exit 0). On the 2,004-node board the fitted wireVSS editor took **46.36 seconds** to change Pontoon from grey to blue. The released toolVSS editor refused the same request in **0.66 seconds**. A refusal and a committed edit take different execution paths.

## Results

The [registered case](registration.json) was the first visible [paired development prompt](../../../cases/context/paired.jsonl), `ctx-001`, “Can you make Pontoon blue on the ferry map?” Pontoon was near the start at all four lengths. Each policy ran once per length in ascending order in a fresh browser for that policy. Only the shortest trial was the first prediction after loading. These individual observations cannot establish typical latency or general accuracy.

| Editor | Nodes | Initial → max positions | Request ms | Predict ms | Total ms | Used heap before → after MiB | Peak renderer RSS MiB | RSS samples | Edit |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---|
| toolVSS | 4 | 49 → 49 | 4.7 | 10.6 | 15.3 | 18.2 → 14.1 | 426.3 | 2 | Refused |
| toolVSS | 234 | 509 → 509 | 18.6 | 79.1 | 97.7 | 14.5 → 37.2 | 437.2 | 4 | Refused |
| toolVSS | 484 | 1009 → 1009 | 33.8 | 137.9 | 171.7 | 39.0 → 20.4 | 474.4 | 5 | Refused |
| toolVSS | 2004 | 4049 → 4049 | 108.5 | 552.6 | 661.1 | 25.1 → 46.8 | 518.9 | 15 | Refused |
| wireVSS fitted | 4 | 37 → 43 | 4.0 | 65.3 | 69.3 | 24.0 → 15.4 | 442.6 | 3 | Exact |
| wireVSS fitted | 234 | 497 → 503 | 18.9 | 1043.2 | 1062.1 | 15.8 → 31.0 | 465.8 | 23 | Exact |
| wireVSS fitted | 484 | 997 → 1003 | 33.1 | 3452.5 | 3485.6 | 20.0 → 41.5 | 544.3 | 71 | Exact |
| wireVSS fitted | 2004 | 4037 → 4043 | 102.1 | 46262.5 | 46364.6 | 46.2 → 42.5 | 642.7 | 924 | Exact |

Each toolVSS attempt ended after one decision with no change to the scene. The short attempt selected the disabled `tool.dialog-reply` with choice `speech.event-why`. The larger attempts returned “Missing argument for finding” without a call. Each wireVSS attempt took two decisions and issued one `tool.draw-set` on `obj1` with `p.colour` set to `literal.blue`. The [scene comparison](../../../scripts/context/boards.mjs) found only the requested colour change.

## What was measured

The [probe](../../../scripts/context/browser.mjs) used Playwright route interception to supply local files directly, without a server. Chromium ran the unchanged JavaScript runtime, strategy and executor for the 66-operation editor with 4,096 positions, 8,192 working wires and a call limit of 12. It loaded the released toolVSS archive and the fitted `wire-4096-fit.zip` in separate browsers. The policy received the initial scene and the saved rVSS reading from [toolVSS at 4,096](../paired/toolVSS-4096.jsonl). The expected edit stayed outside the browser. For all eight trials, initial scene and syntax hashes, weight hashes, position counts, decision counts, calls, errors, responses, scene changes and grades matched the corresponding prior [toolVSS](../paired/toolVSS-4096.jsonl) and [wireVSS](../paired/wireVSS-4096-fit.jsonl) runs.

Chromium's `performance.now()` measured `request(...)` preparation and `predict(model)` through the executor. Timing excludes browser startup, module and model loading, reading generation, syntax decoding, scene setup, result transfer, grading and UI painting. Loading the runtime and model once took 526.7 ms for toolVSS and 540.6 ms for wireVSS. The probe imposed no prediction deadline.

The heap columns use Chrome DevTools Protocol `Runtime.getHeapUsage` snapshots of `usedSize`. Garbage collection can lower the ending value. A separate sampler summed Linux `VmRSS` for the browser's three renderer processes immediately before and after prediction and at 50 ms intervals during the timed request. This sampled peak includes runtime and page overhead, can double count shared memory, excludes other processes and may miss transient peaks. It cannot isolate the memory used by the model alone.

## Evidence

- [Registration](registration.json) binds case, board, syntax, reader, weights, manifest and script hashes. Its SHA-256 on disk is `c6e86def19e71e4cbe4813f40e65877391b7dfe25f9a8a1883cdb3ef37b98a14`.
- [Raw trials](trials.jsonl) include calls, errors, deltas, timings and memory in bytes. SHA-256 is `92ea23a5a2723dde4be5dc2befde7251132da793ab6c30ab0ccf2bef08be1a1d`.
- Per-file SHA-256 inventories cover the local assets Chromium received for [toolVSS](toolVSS-files.json) and [wireVSS](wireVSS-files.json).
- The [job script](../../../scripts/context/browser.sh) uses `PLAYWRIGHT_PATH` for Playwright Core and defaults to `/usr/bin/chromium`. The runner checks registration before inference and opens output files in exclusive mode to preserve this run.
