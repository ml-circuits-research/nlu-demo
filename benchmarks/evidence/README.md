# Evidence coverage and verified answers

See the [measured results](RESULTS.md) for the frozen cohorts and build fingerprints.

The benchmark separates three stages.

- **Availability** asks whether any stored answer or indexed article lead contains a gold alias. For the authored cases, passage availability additionally requires an expected article title, an answer alias, and the requested relation's lexical cues in the same sentence.
- **Retrieval oracle** asks whether one of the top 1, 5 or 10 retrieved candidates contains a gold alias. This is an optimistic ceiling for exact alias extraction from those candidates. Names and numbers may occur in unrelated passages. The count gives zero correctness credit to the system.
- **Grounded outcomes** score actual returned answers, explicit abstentions and wrong emissions. The deployed pipeline must have a successful, visible answer and an attributed receipt. Passage answers require real, ordered search, extraction and verification calls, both upstream observation witnesses, the same UTF-16 span in the retrieved source, and the corresponding visible citation. A supported or contradicted statement requires an explicit verdict as well as the source witness. A confirmed span alone cannot establish the verdict.

The held-out diagnostic uses 128 exact source indices hashed and frozen
before the new pipeline was evaluated. This slice excludes all 256
questions in the earlier sampled classic run. The historic zero-receipt
workbench had already evaluated all 3,610 development prompts. This slice
is independent of the sampled 256 and stayed out of fitting for this
experiment. [Historic full-development run](../classic/shipped-results.md). The 96-row train calibration uses a
different seed and tests the archive as an in-corpus positive control.
The independent BM25 diagnostic ranks training **questions only**. It
excludes every normalized exact query from its pool in both cohorts.
Question normalization applies Unicode NFC, lowercase, whitespace
collapse and removal of a final question mark. Availability is also
reported before excluding those records. The shipped archive lookup is
measured directly and its in-corpus calibration score includes exact
records. No development data influences retrieval, generation or
threshold selection in this benchmark. [Frozen selections and source digests](fixtures/frozen.json).

The 17 authored turns were committed in `c653317` before testing the
passage system. Five independent conversation sessions cover natural
follow-ups, date, entity and relation changes, and safe abstention.
The scoped checks remain deliberately conservative and require named
article titles and local cue words. They serve as a reproducible evidence
screen. The fixture provides authoritative references for the intended
answers. [Authored fixture](fixtures/authored.json).

## Running the experiment

Run from the repository root with a sibling `goal-to-tool` checkout
containing the official compressed NQ training archive, and with the
deployed agents and corpus in `docs/build/agent/`.

```sh
node benchmarks/evidence/run.mjs --output=/tmp/evidence-retrieval.json
node benchmarks/evidence/run.mjs --mode=passages --suite=diagnostic \
  --extractor-assets=docs/build/agent/passage-qa-assets.zip \
  --output=/tmp/evidence-extraction.json
node benchmarks/evidence/run.mjs --mode=passages --suite=authored \
  --pipeline --reader=rvss --output=/tmp/evidence-workbench.json
node --test benchmarks/evidence/*.test.mjs
```

Modes `archive`, `passages` and `both` select independent component
comparisons. The mode does not change the deployed workbench's available
tools. For the standalone extractor, the benchmark supplies the actual
five-passage search batch used by the workbench, at the deployed
extractor's default settings. The top-10 oracle, measured separately,
shows how often the wider search finds an alias. Authored standalone
component tests use just the current words. `--pipeline` preserves the
previous turns within each authored conversation, and starts a fresh
session per NQ question. Precision divides correct emitted answers or
verdicts by all emitted answers or verdicts. It is undefined when nothing
is emitted. Abstentions and runtime failures are distinct outcomes.

The report captures the tool bundle, pipeline and asset hashes for the
evaluated routes. Absolute paths can be supplied with `--train`,
`--dev`, `--archive-assets`, `--passage-assets`, `--search-module`,
`--extractor-assets` and `--extractor-module`. The question corpora are
always checked against the frozen digests. Passage components can be measured independently of workbench grounding.
