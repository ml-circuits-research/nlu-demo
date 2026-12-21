# From intent to result

> Historical application results include handwritten shortcuts or a separate profile detector. The selected strategy name does not establish authorship. See the [current evaluation and attribution audit](../model-only/README.md). The original ten presentations are development material.

The scripts exercise the same local session that the chat worker uses. They receive English text only. Neither a desired graph nor a profile label is a model input. See [the live demos](https://ml-circuits-research.github.io/nlu-demo/?demos=1) and [the separate report](https://ml-circuits-research.github.io/nlu-demo/benchmark/stories/).

- **Scripted presentations.** Each of ten visitors starts with a blank board and profile. Replay all turns, in order. Compare the initial scene to the requested graph, then compare every edit to [the intended changes](../../cases/stories/edits.json). Check target, property, colour, shape, size, labels, direction, layout, additions, removals, and preservation of unrelated object identities and attributes. A layout must move nodes. Changes to coordinates caused by automatic routing are allowed. Knowledge and profile turns must leave the board untouched. Interactions are scripted, never adaptive human conversations. Answers and tool decisions are live. A recorded reply is one sample, phrasing can vary.
- **Long drawing requests.** Match the entire node set, directed edges, edge labels, requested node styles and layout, with no extra graph objects or bar chart. Check real public state, not the assistant’s success message. Rejected or incomplete turns fail. [The 72 gallery cases](../../cases/stories/diagram.jsonl) were used in developing the parser. [The initial transfer test](../../cases/stories/unseen.jsonl) came from a separate writer without access to the repository. Preserve its first score before making any changes. Report subsequent attempts as development results. The shared JavaScript tools can resolve edits before either neural model runs. Layout checks cover the requested preset, not subjective aesthetics or freedom from all line crossings.
- **Knowledge.** For [118 multi-question messages](../../cases/stories/knowledge.jsonl), require at least one source and every specified fragment, ignoring case. These questions were written with access to the articles. They measure coverage of the reference shelf. An answer may include additional information. This metric does not assess the quality of the prose, hallucinations beyond the checked facts or arbitrary topics.
- **Profile.** Each of [132 standalone first-person messages](../../cases/stories/profiling.jsonl) starts a fresh chat. Compare the exact set of signed observations. Count a reversed sign as a miss and an extra. For each message compute twice the matches divided by the number expected plus the number observed. Average that F1 across the messages. Chart suggestions without a direct observation do not count. A separate count requires the exact set. The labels are judgments by the writer, not known psychological measurements. Additional observations can be plausible. The 30 autobiographical messages in the tours have their own labels and do not enter the 132-message metric.
- **No composite score.** A successful diagram does not compensate for an incorrect profile. These samples are not comparable with the earlier five-turn credibility study. The examples are never training data.

The profile detectors use rVSS for syntax when needed. MiniLM uses the toolVSS conversation policy. The two VSS configurations use their matching tool executor. The saved runs include the release ID, method, replies and comparison fields. Replays were registered through pworker. Keep new runs in new files and record the job and input hash. The web report is a static snapshot, not a client for pworker. The old gallery was assembled from earlier benchmarks. Those cases remain in their original suites, outside training.

## Frozen inputs and replays

The pworker runs below used rVSS, the existing toolVSS and wireVSS models and the bundled MiniLM profile detector. The update changed the shared JavaScript drawing tools. No weights changed. A matching final board may result from a common tool even when the executor settings differ.

| Build | Job | Scope |
| --- | --- | --- |
| ee4689cf524e4f67 | gpu-87c8629be01f | Original gallery, profile detectors, knowledge and tours |
| ee4689cf524e4f67 | gpu-7a4db576b398 | First reading of the 16 independent diagrams with both executors |
| 890a8c019b51379c | gpu-c0d1e7738b15 | Both executors, retest of the 16, first reading of the 20, gallery and tours with MiniLM |
| 890a8c019b51379c | gpu-dfd8db01c7fd | Matched detector runs for tours and standalone profiles, and knowledge coverage |
| 890a8c019b51379c | gpu-6cbd60a78040 | Tool tests, chat regression tests, browser presentation |
| 890a8c019b51379c | gpu-1c1cfacdce31 | Chat tests including partial counts, bilingual report in Chromium |

The initial 16 cases have SHA-256 `65ffd46a0a8e138a3a0e8677cf1054009fe94f0b7153a688907fd589741f3b08`. They became development examples after the first run. A separate writer supplied [20 further requests](../../cases/stories/transfer.jsonl) with SHA-256 `07006e4e6d88ecb7db364c10320d13757330ed6f7a7682cec84b1a7531ee3cda`. Their first run followed the freeze of wireVM-webmeet commit `554c871`. Retain the original scores when using either set for later debugging. Fresh claims of generalization require new independent material.

For a one-message diagram the structure metric requires exactly the requested node names and directed connections. Partial counts match within a drawing, including case and direction. A repeated node or arrow can match only once per occurrence requested. Extra items are reported separately. Every request, including a blank result, contributes to the denominator. The exact check also requires a successful change and the requested attributes. The gallery and independent runs start from empty boards. The scripted edits check the board after each turn. The serving demo contains the input text and headings only. The evaluation page downloads saved replies, expectations and hashes separately.

To reproduce, submit the following command as a pworker job from the repository root, choosing a fresh output path. The positional arguments are suite, executor, profile detector, syntax reader and output path.

```sh
node benchmarks/webmeet/scripts/stories/replay.mjs transfer wireVSS mini rvss /tmp/new-transfer-wireVSS.json
```

Generate the static report from the archived runs with `node benchmarks/webmeet/scripts/stories/report.mjs`. Then refresh asset hashes with `node scripts/refresh-ui.mjs`. These two steps read files and do not run models.
