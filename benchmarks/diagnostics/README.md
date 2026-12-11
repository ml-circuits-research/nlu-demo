# Benchmark and reading diagnostics

These historical captures preserve a mixture of reader outputs, controls, grounding limits, missed references, and tool outcomes. Review the input and preceding turns against the spelling, syntax, selected semantic goal, and execution trace before assigning a cause. The [current consolidated review](../../fail-proposal/README.md) separates remaining cases, resolved cases, controls and downstream proposals. Replay with `node benchmarks/diagnostics/replay-readers.mjs NEW_OUTPUT.json LOCAL_NLU_CONFIG.json`; changed circuit strings are observations to review, not automatic failures.

To save a local example, open **Save a reading example** in a turn's execution trace, describe the intended meaning, and download the JSON. Inspect it before sharing. Replay the arithmetic probes against the current local build and collect unclassified benchmark misses with the following commands.

```sh
node benchmarks/diagnostics/capture.mjs /tmp/arithmetic-readings.json
node tests/benchmark.mjs --fixtures tests/fixtures/acceptance-v2.json --out /tmp/acceptance.json
node benchmarks/diagnostics/collect.mjs /tmp/acceptance.json /tmp/reading-diagnostics.json tests/fixtures/acceptance-v2.json
```

- [Dialogue](dialogue.json) and [acceptance](acceptance-v2.json) preserve context, grounding and tool traces. Several missed references lack a verified antecedent, so the source of the failure remains uncertain.
- [Confirmed-source replay](confirmed-source.json) records both readers through the original conversation and a confirmed reread.
- [Encyclopedia readings](encyclopedia-readings.json) preserve title and question readings alongside a case where spelling changed the names before formalization.
- [Compound-name readings](world-catalog-compound-name.json) preserve the entity and property tokens in a form the lookup did not resolve. The traces leave the responsibility between formalization and lookup open. [World-attribute experiment](https://github.com/ml-circuits-research/goal-to-tool/tree/main/skills/world-facts)
- [Natural Questions errors](nq-open-validation.json), [runtime readings](nq-runtime-readings.json), and [routing audit](nq-runtime-audit.md) preserve the benchmark misses and their reruns. The seven missing goals do not establish a formalization cause on their own.
- [Supplied-passage readings](supplied-passage-readings.json) preserve six SQuAD 2.0 training questions, standalone rereads, and selected host traces. Start a fresh `createNodePipeline` session for each row, load the indexed paragraph from the pinned training file as `readingText`, and submit `input` using the recorded reader and spelling settings. The rows record source hashes and runtime revisions. [Official SQuAD dataset](https://rajpurkar.github.io/SQuAD-explorer/) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
