# Semantic-goal failure corpus

These inputs retain language understanding failures even when a downstream skill recovers the right answer. Each observation records the reader, preceding messages, syntax, actual semantic goal, intended semantic distinction, executed skill and answer. The manifest digest identifies the shipped build. The two operations in the collision pair have the same operands, so a match on numbers alone cannot distinguish them.

Run `node fails/capture.mjs /tmp/candidate-readings.json` to inspect a new build alongside the original evidence. Review the circuit as well as the answer. New entries should distinguish information lost by semantic formalization from a correct reading for which the tool library lacks a skill.

The workbench's execution trace also offers **Save a reading example**. Describe the intended meaning and download a JSON record with the preceding conversation. Review its contents before contributing it to this directory.

To collect missed cases from a frozen dialogue benchmark, supply its JSON report and the original fixture files. The output retains the session state, syntax, semantic goal, tool outcome, and expected behavior. Each missed case enters review. A missing tool and a faulty semantic goal need different fixes.

```sh
node tests/benchmark.mjs --fixtures tests/fixtures/acceptance-v2.json --out /tmp/acceptance.json
node fails/collect.mjs /tmp/acceptance.json /tmp/reading-failures.json tests/fixtures/acceptance-v2.json
```

[Encyclopedia readings](encyclopedia-readings.json) records the lowercase question about The Night Watch, the conjunction inside the title Pride and Prejudice, and a spelling change to two names. Each entry includes the original input, spell output, syntax circuit, semantic goal and actual tool outcome. These are diagnostic examples for future reader work.

[Supplied-passage readings](supplied-passage-readings.json) records six
SQuAD 2.0 training questions replayed through the workbench using brainVSS
with spelling enabled. Each row preserves the raw question and reading,
the spell-stage output, the selected tool input and observed outcome, and
the paragraph's dataset location and source digest. The capture distinguishes
a stand-alone raw reread from the actual selected host trace. It keeps the
original formalization failure visible when the source-grounded repair
recovers an answer.

Each row starts a fresh workbench session. Load its indexed paragraph
from the pinned training file and supply its exact `context` as
`readingText` to `createNodePipeline`. Submit `input` with the recorded
reader and spelling settings. The capture includes the artifact revisions
and runtime file digests. The training questions are credited under
[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
[Official SQuAD dataset](https://rajpurkar.github.io/SQuAD-explorer/).

The [world-attribute diagnostic](https://github.com/ml-circuits-research/goal-to-tool/tree/main/skills/world-facts) keeps the original natural-language questions, including a plural noun read as “vertice” and a modifier attached to the wrong entity. Its report identifies which failures involve the reading, the grounding frame, or the contents of the source.

The [Natural Questions routing audit](nq-runtime-audit.md) replays all seven runtime errors and thirteen invalid-input turns from the full open-domain evaluation. It also documents separate cases where a question was interpreted as a claim to write into session memory. The [trace data](nq-runtime-readings.json) includes source row identifiers, syntax circuits, semantic goals and tool calls.

The [conversational arithmetic report](conversational-arithmetic.json) keeps the two-turn exchange in which a spelled-out addition following an earlier sum was left unmatched by both readers. The expected calculation uses the current turn’s operands.
