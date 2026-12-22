# Time per reply on 20 live interviews

[Protocol and training](https://github.com/ml-circuits-research/wireVM-webmeet/blob/008ea6e/tests/lineage/simulation/latency.md). The real question tool chooses the next question from the full bank. Each answer comes from the matching question in that visitor's training-side table. The policy must maintain the conversation in its own world. The ten-answer limit is for this timing run. These figures cannot be used as independent evidence of profile accuracy.

Each JSON report records the pworker job, immutable model and transcript digests, attempted and committed replies at every position, medians in milliseconds, the largest context and the number of reused positions across the recorded decisions. Time includes failed attempts and excludes the stored reading, browser and model load. Multiple jobs share the host. Missing late times mean there were no attempts left. The paired reuse comparison also checks every call, decision count, question and post-commit profile digest.

Run `python3 -B benchmarks/webmeet/scripts/context/latency.py NAME JOB --check` in nlu-demo with the stem of a JSONL file and the job from its JSON report.

## Reuse on the original weights

Run an isolated review build with an explicit cache setting via pworker. Supply an empty fourth argument instead of the fixture name to start without a question. Omit the fifth argument to use the original archive's setting.

    node benchmarks/webmeet/scripts/context/build-review.mjs wireVSS control16-copied r25-cache-verification optimism exact-prefix
    node benchmarks/webmeet/scripts/context/smoke-review.mjs r25-cache-verification

The [smoke log](review-smoke.json) omits the local workspace path. The same weights were used for [copied](wireVSS-interleaved-copied-default.json) and [copied with reuse](wireVSS-interleaved-copied-reuse.json) in the interleaved timing trial. The comparison verified all 20 trajectories, including rejections and the visitor who had a missing reading. The trials ran at different times. Host contention affects the observed differences.
