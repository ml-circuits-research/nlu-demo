# Initial window comparison

The [registration](https://github.com/ml-circuits-research/wireVM-webmeet/blob/6b9fa35/tools/context/README.md) predates scoring. These visible development cases test a single edit among distractors. Each size uses the same 32 requests from eight topics and the same reader outputs. The measurements use the historical editor and a 12-call cap. Expanded wireVSS copies its trained position table. The fit arm received three passes on 128 separate training pairs. No benchmark prompt selected a checkpoint.

The graph comparison includes collateral changes. Correct counts exclude capacity failures. Every row has 32 attempts. The predictor column counts failures in prediction or execution. The mismatch column counts completed transactions with the wrong result. Paired columns count gains and losses on jointly supported requests. Short compares to the same weights on the initial board. Parent compares to the unadjusted capacity or, for the fit, to the copied model at the same size. The last column gives median Node prediction time in milliseconds where recorded, excluding the reader. [Browser measurements](../browser/) are separate.

| Model | Level | Initial positions | Correct | Capacity | Predictor | Mismatch | vs short | vs parent | ms |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| toolVSS-256 | short | 33–58 | 7/32 | 0 | 4 | 21 | +0 / −0 | — | 11.8 |
| toolVSS-256 | 512 | 493–518 | — | 32 | 0 | 0 | — | — | — |
| toolVSS-256 | 1024 | 993–1018 | — | 32 | 0 | 0 | — | — | — |
| toolVSS-256 | 4096 | 4033–4058 | — | 32 | 0 | 0 | — | — | — |
| toolVSS-4096 | short | 33–58 | 7/32 | 0 | 4 | 21 | +0 / −0 | +0 / −0 | 12.5 |
| toolVSS-4096 | 512 | 493–518 | 0/32 | 0 | 32 | 0 | +0 / −7 | — | 70.7 |
| toolVSS-4096 | 1024 | 993–1018 | 0/32 | 0 | 32 | 0 | +0 / −7 | — | 135.4 |
| toolVSS-4096 | 4096 | 4033–4058 | 0/32 | 0 | 32 | 0 | +0 / −7 | — | 545.4 |
| wireVSS-256 | short | 28–40 | 12/32 | 0 | 2 | 18 | +0 / −0 | — | 39.9 |
| wireVSS-256 | 512 | 488–500 | — | 32 | 0 | 0 | — | — | — |
| wireVSS-256 | 1024 | 988–1000 | — | 32 | 0 | 0 | — | — | — |
| wireVSS-256 | 4096 | 4028–4040 | — | 32 | 0 | 0 | — | — | — |
| wireVSS-4096 | short | 28–40 | 12/32 | 0 | 2 | 18 | +0 / −0 | +0 / −0 | 38.0 |
| wireVSS-4096 | 512 | 488–500 | 4/32 | 0 | 7 | 21 | +1 / −9 | — | 1105.7 |
| wireVSS-4096 | 1024 | 988–1000 | 4/32 | 0 | 8 | 20 | +1 / −9 | — | 4006.4 |
| wireVSS-4096 | 4096 | 4028–4040 | 1/32 | 0 | 11 | 20 | +0 / −11 | — | 111218.2 |
| wireVSS-4096-fit | short | 28–40 | 14/32 | 0 | 3 | 15 | +0 / −0 | +2 / −0 | 38.1 |
| wireVSS-4096-fit | 512 | 488–500 | 3/32 | 0 | 0 | 29 | +0 / −11 | +0 / −1 | 1562.8 |
| wireVSS-4096-fit | 1024 | 988–1000 | 5/32 | 0 | 0 | 27 | +0 / −9 | +1 / −0 | 6083.9 |
| wireVSS-4096-fit | 4096 | 4028–4040 | 4/32 | 0 | 1 | 27 | +0 / −10 | +3 / −0 | 130689.3 |

[Raw recount](report.json) includes errors, timing sample sizes, archive digests and percentile intervals for paired changes in percentage points. The interval resamples the eight whole topics 10,000 times with seed 731. The small number of topics and single fit limit interpretation. Capacity and correctness answer different questions. The boards test interference, not recall of earlier conversation.

Both original 4,096-position wireVSS runs stopped after 107 results. Each [repeat](repeat/) ran the full 128 cases again, without case changes. The script checks that all 107 overlapping rows per arm agree in every field except timing. Only the complete repeats contribute to the table. Jobs gpu-79d4b050105c and gpu-7310ae5b16eb ran these repeats. All original rows are preserved.
