# Browser sample · fit

[Method](../../../../../scripts/context/clutter-browser.md). Six fixed visible requests per size. Time includes preparation of the request and prediction in Chromium. Per decision is total prediction time divided by decisions. Memory is the largest sampled sum of renderer RSS, including loaded assets. The trials share one browser per archive and compete with other jobs. A request with the wrong effect may complete quickly.

| Policy | Condition | Exact | Errors | Decisions | Median ms | Max ms | ms per decision | Peak MiB | Sampling errors |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [toolVSS-sum](toolVSS-sum.jsonl) | short | 0 | 2 | 11 | 41.3 | 75.4 | 20.7 | 469.5 | 0 |
| [toolVSS-sum](toolVSS-sum.jsonl) | 256-middle | 0 | 2 | 11 | 193.5 | 253.6 | 91.4 | 486.6 | 0 |
| [toolVSS-sum](toolVSS-sum.jsonl) | 1000-middle | 0 | 2 | 11 | 598.5 | 969.9 | 294.4 | 555.3 | 0 |
| [toolVSS-sum](toolVSS-sum.jsonl) | 4000-middle | 0 | 2 | 11 | 2684.0 | 3362.1 | 1223.9 | 578.5 | 0 |
| [wireVSS-split](wireVSS-split.jsonl) | short | 1 | 0 | 13 | 154.4 | 209.5 | 69.2 | 454.1 | 0 |
| [wireVSS-split](wireVSS-split.jsonl) | 256-middle | 0 | 0 | 13 | 409.9 | 593.3 | 195.2 | 525.3 | 0 |
| [wireVSS-split](wireVSS-split.jsonl) | 1000-middle | 0 | 0 | 13 | 1206.3 | 1577.5 | 496.0 | 548.1 | 0 |
| [wireVSS-split](wireVSS-split.jsonl) | 4000-middle | 0 | 0 | 13 | 3896.6 | 4821.5 | 1656.7 | 683.1 | 0 |
| [wireVSS-relative](wireVSS-relative.jsonl) | short | 2 | 0 | 14 | 168.5 | 239.1 | 75.3 | 453.7 | 0 |
| [wireVSS-relative](wireVSS-relative.jsonl) | 256-middle | 0 | 0 | 14 | 1039.8 | 1813.3 | 449.6 | 513.9 | 0 |
| [wireVSS-relative](wireVSS-relative.jsonl) | 1000-middle | 0 | 0 | 14 | 5353.5 | 7853.9 | 2267.2 | 532.6 | 0 |
| [wireVSS-relative](wireVSS-relative.jsonl) | 4000-middle | 0 | 1 | 12 | 52646.1 | 96221.3 | 28633.6 | 625.3 | 0 |
| [wireVSS-copied](wireVSS-copied.jsonl) | short | 3 | 0 | 13 | 141.1 | 236.6 | 70.9 | 456.1 | 0 |
| [wireVSS-copied](wireVSS-copied.jsonl) | 256-middle | 0 | 0 | 13 | 937.8 | 1051.4 | 410.5 | 528.1 | 0 |
| [wireVSS-copied](wireVSS-copied.jsonl) | 1000-middle | 0 | 0 | 13 | 4783.0 | 8440.1 | 2397.2 | 550.2 | 0 |
| [wireVSS-copied](wireVSS-copied.jsonl) | 4000-middle | 0 | 0 | 13 | 53112.4 | 101724.2 | 27377.2 | 628.1 | 0 |
