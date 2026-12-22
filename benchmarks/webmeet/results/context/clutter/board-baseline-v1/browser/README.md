# Browser sample · baseline

[Method](../../../../../scripts/context/clutter-browser.md). Six fixed visible requests per size. Time includes preparation of the request and prediction in Chromium. Per decision is total prediction time divided by decisions. Memory is the largest sampled sum of renderer RSS, including loaded assets. The trials share one browser per archive and compete with other jobs. A request with the wrong effect may complete quickly.

| Policy | Condition | Exact | Errors | Decisions | Median ms | Max ms | ms per decision | Peak MiB | Sampling errors |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [toolVSS-sum](toolVSS-sum.jsonl) | short | 0 | 2 | 11 | 57.0 | 123.7 | 33.2 | 460.6 | 0 |
| [toolVSS-sum](toolVSS-sum.jsonl) | 256-middle | 0 | 6 | 6 | 145.8 | 195.3 | 127.0 | 485.5 | 0 |
| [toolVSS-sum](toolVSS-sum.jsonl) | 1000-middle | 0 | 6 | 6 | 460.1 | 630.4 | 411.3 | 529.1 | 0 |
| [toolVSS-sum](toolVSS-sum.jsonl) | 4000-middle | 0 | 6 | 6 | 1924.8 | 2167.6 | 1680.1 | 595.9 | 0 |
| [wireVSS-split](wireVSS-split.jsonl) | short | 1 | 0 | 12 | 159.5 | 187.6 | 73.7 | 454.8 | 0 |
| [wireVSS-split](wireVSS-split.jsonl) | 256-middle | 0 | 0 | 12 | 410.1 | 469.8 | 196.4 | 524.8 | 0 |
| [wireVSS-split](wireVSS-split.jsonl) | 1000-middle | 0 | 0 | 12 | 1194.6 | 1495.5 | 589.4 | 554.2 | 0 |
| [wireVSS-split](wireVSS-split.jsonl) | 4000-middle | 0 | 0 | 12 | 4971.0 | 5470.3 | 2329.9 | 653.7 | 0 |
| [wireVSS-relative](wireVSS-relative.jsonl) | short | 0 | 0 | 12 | 185.5 | 213.1 | 85.7 | 453.8 | 0 |
| [wireVSS-relative](wireVSS-relative.jsonl) | 256-middle | 0 | 0 | 12 | 1441.8 | 1596.4 | 667.5 | 513.7 | 0 |
| [wireVSS-relative](wireVSS-relative.jsonl) | 1000-middle | 0 | 0 | 12 | 6010.6 | 9066.7 | 3313.3 | 516.0 | 0 |
| [wireVSS-relative](wireVSS-relative.jsonl) | 4000-middle | 0 | 0 | 12 | 61073.3 | 76054.3 | 30521.0 | 625.5 | 0 |
| [wireVSS-copied](wireVSS-copied.jsonl) | short | 0 | 0 | 13 | 174.5 | 207.2 | 73.6 | 455.0 | 0 |
| [wireVSS-copied](wireVSS-copied.jsonl) | 256-middle | 0 | 0 | 12 | 1302.6 | 1444.6 | 608.0 | 521.8 | 0 |
| [wireVSS-copied](wireVSS-copied.jsonl) | 1000-middle | 0 | 0 | 12 | 6087.9 | 9388.2 | 3236.7 | 522.2 | 0 |
| [wireVSS-copied](wireVSS-copied.jsonl) | 4000-middle | 0 | 0 | 12 | 59367.5 | 64683.6 | 28031.5 | 632.0 | 0 |
