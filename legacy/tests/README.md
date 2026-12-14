# Dialogue benchmark

Build and sync the portable assets as described in the repository README.
The default benchmark sends 25 frozen user turns across 12 independent
dialogues through the workbench's JavaScript pipeline in Node.js. Each
dialogue has a fresh semantic and tool session. Later turns keep the state
created by the earlier turns in that dialogue.

```sh
node tests/benchmark.mjs --out /tmp/nlu-dialogue-results.json
node --test tests/score.test.mjs
node tests/benchmark.mjs --browser-smoke
```

Use `--reader rvss` or `--reader brainvss` for one reader. The Chromium smoke
runs two positive turns over HTTP against the real module worker, including the
spell check and SQLite initialization. Set `CHROMIUM` or pass `--chrome` if
Chromium is installed under a different name. In containers that cannot use
Chromium's sandbox, pass `--no-sandbox` to the browser smoke.

The [authored scenarios](fixtures/authored.json) specify expected skill and
tool names, the sequence of calls, typed arguments where relevant, structured
observations, and what the answer must convey. All requirements must pass for
an execution to count. Clarification requires an explicit input request and
zero calls. An unsupported turn counts as correct only when the workbench
explicitly stops at grounding with zero calls. Missing goals and runtime errors
have their own outcomes. No benchmark samples enter training.

The [SGD test scenarios](fixtures/sgd/ATTRIBUTION.md) use the first held-out
user turn and, in three dialogues, its next held-out user turn. The workbench
produces all system responses. The service annotations determine the domains
that the workbench's read-only catalog cannot serve. This portion measures
abstention and unexpected calls in an unsupported setting.

The [independently authored acceptance cases](fixtures/dialogue-independent.json)
were held back until the dialogue rule pack was committed. They include setup
records for active and retracted facts, open and resolved questions, and
previous turns. Run them with
`node tests/benchmark.mjs --fixtures tests/fixtures/dialogue-independent.json`.

The optional JSON output gives per-turn traces, timings, model and asset
fingerprints, correctness by stage, and expected versus observed outcomes.
The Node run reports scores and errors so it can measure improvements and
regressions. The two positive browser checks exit nonzero on failure.

Run the scoped proof and reading regressions with:

```sh
node tests/benchmark.mjs --fixtures tests/fixtures/scoped-sessions.json
```

The proof dialogue supplies its own board and selects the trained graph ranker.
It checks the actual ranking and verification calls, the model ID and the named
premises in the answer. A second board omits a required premise and selects the
compact V3 ranker. Its verifier must return `established: false` and the user
must see that the proof could not be established. The passage dialogue verifies a literal span and asks
for the same supporting excerpt on the next turn. All three run against the static
chat modules with each packaged language reader.

## Choosing an interpretation policy in Node

Use `createNodePipeline()` for the packaged distribution or `createWorkspacePipeline()` to use the sibling goal-to-tool checkout with the same trained assets. The default session tries rVSS and then brainVSS on unchanged text. A complete, grounded semantic reading commits one turn and stops the reader cascade. A provider miss on a grounded plan is an execution outcome. The native agenda can try further providers for that intent.

With `{interpretationMode: 'strict'}`, an unsupported or incomplete original rVSS reading returns a structured `error.code` and zero calls. Add `retryUnchanged: true` to try both readers under this policy. Use `reader: 'rvss'` or `reader: 'brainvss'` to pin the strategy. A per-turn explicit reader also pins that turn. The default tolerant policy can consult spelling, syntax, alternate circuits and bounded task-specific recovery after unsuccessfully projecting the unchanged readings. The final event includes `interpretation.path`, `reader` when selected, and an ordered list of attempts.

The primary projector currently covers a subset of valid meanings. A strict rejection can also mean a missing projection for a well-formed request. Inspect the reason and circuits before adding any case to the formalization error collection.
