# Live Workbench turn latency

Three cold-profile runs used the public GitHub Pages release `4e63751` with
headless Chromium 154.0.8037.92 on the DGX Spark. Checksums of the deployed
`chat.mjs`, `pipeline.mjs`, and asset manifest matched that revision. Each run
used one continuous chat with the default brainVSS reader, spell check enabled,
the normal browser cache, and no network or CPU throttling. [Live Workbench](https://ml-circuits-research.github.io/nlu-demo/)

| Turn | Submit to answer, three live runs | Same-origin requests per run | Encoded transfer per run |
| --- | ---: | ---: | ---: |
| First arithmetic | 7.95–10.01 s | 25 | 93.77 MB |
| Second arithmetic | 0.66–0.69 s | 0 | 0 |
| First encyclopedia question | 3.24–4.38 s | 21 | 35.05 MB |
| Second encyclopedia question | 0.89–0.92 s | 13 | 0.86 MB |
| Ambiguous follow-up | 79–83 ms | 0 | 0 |

Each run observed one navigation and one dedicated module-worker
construction. No recorded application URL was requested twice. The timing
starts at the submit event and ends at the worker's final reply. CDP observes
the page and dedicated worker and supplies encoded transfer sizes. The table uses decimal MB, rounded to two places.

The first arithmetic turn loaded the brainVSS checkpoint (60.73 MB), goal heads
(24.03 MB), spelling assets (4.28 MB), and NLU support assets (3.62 MB), plus
tool definitions and runtime files. The next arithmetic turn used the same
loaded worker. In the first run, the reader still took about 0.67 s between
the reading phase and the syntax result on that warm turn.

The first encyclopedia turn loaded the passage-reader archive (31.26 MB),
the fallback question index (2.65 MB), and index shards. The questions asked
who painted *The Night Watch* and *Starry Night*. Both produced cited answers.
The second turn's transfer was confined to newly visited index shards. The
last turn asked when it was made, and the app requested a named subject.

The release displays “Starting local runtime…” on every submission, ahead
of checking whether it already has a worker. The “Loading brainvss and
reading the request…” phase label likewise appears on warm turns. The
network and target records show that those labels describe per-turn progress
even when the reader and worker are already initialized. [Release submit handler](https://github.com/ml-circuits-research/nlu-demo/blob/4e63751/docs/chat.mjs#L233-L261)

A loopback run of the same committed assets took 3.84 s for first arithmetic
and 0.66 s for warm arithmetic, then 2.11 s and 0.63 s for the two encyclopedia
turns. That separates some transfer overhead from local initialization and
inference. The observed browser navigation itself took about 25 s on both
Pages and loopback in this environment and is outside the turn timings.
These are single-machine measurements. Other users' first-turn transfer
depends on their browser cache and connection.

## Reproduce

```sh
node benchmarks/latency/measure.mjs \
  https://ml-circuits-research.github.io/nlu-demo/ /tmp/workbench-latency.json
```

The recorder needs Node 22 and a local Chromium executable. Set `CHROMIUM`
if the executable is elsewhere. It opens a fresh temporary profile, disables
QUIC for the probe, and records app status transitions, worker creation,
citations, and request URL, target type, timing, size, and cache status. The output
path is outside the repository by default. Keep the two arithmetic, two
encyclopedia, and ambiguous follow-up turns in the same session when comparing
warm behavior.

## Browser spelling

On Pages revision `c7df4ef`, a fresh headless Chromium profile made zero requests under `build/spell/` over five turns in the default **Browser** mode. The page kept a single module worker and performed one navigation. The first arithmetic reply took 7.20 seconds on that public run and the next took 0.71 seconds. The cold start still includes the semantic reader and agent assets.

In one paired localhost run with fresh profiles and the same five inputs, the first reply took 2.25 seconds with Browser selected and 3.59 seconds with Symbolic. The warm arithmetic reply took 0.66 and 0.67 seconds respectively. Symbolic loaded one 107,659-byte module and one 4,281,268-byte model ZIP during the first turn. No subsequent turn fetched either file. These single runs establish which assets load and show example timings. Browser dictionaries and local settings control the spelling suggestions visible in the editor.

## Source-backed topic and definition turns in Node

A matched comparison used three fresh Node 22.23.2 worker processes per revision
on the DGX Spark, alternating the two revisions. Each process ran the same
two user turns with the default automatic reader, symbolic spelling, and
ordinary filesystem caching. A second session reused the loaded resources.
The table reports medians. The last row measures the sum within each run.

| Measurement | `19fe81a` | `244001e` |
| --- | ---: | ---: |
| Worker creation to first chat event | 1,607 ms | 42 ms |
| First topic question, cold | 7,204 ms | 4,691 ms |
| First topic question, warm | 636 ms | 539 ms |
| Next compound definition, first use | 351 ms | 3,513 ms |
| Compound definition, warm | 310 ms | 433 ms |
| Both turns from cold start | 7,585 ms | 8,167 ms |

The first turn asked “What do you know about Dune?” and the second asked “Do
you know what is a SF novel?” Both formerly produced generic clarification.
The revised first turn reached the topic tool with rVSS, read 69.37 MB and
returned three sourced choices. Selecting the book took 48 ms on a warm
worker. The definition triggered the first brainVSS load and read 71.87 MB
including lexical and article data. It returned separate evidence for the
abbreviation and the head noun. The first turn improved while the two-turn
total increased by 582 ms. These measurements cover those revisions and
inputs. They do not estimate current network latency or general dialogue quality.
