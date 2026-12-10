# Circuit Chat

A static English chat workbench for the SOP Lang pipeline. Each turn exposes spelling, syntax, semantic goals, skill grounding and the tool observation. The browser loads local JavaScript modules, ZIP archives and SQLite WebAssembly. The published site needs only static file hosting.

[Open Circuit Chat on GitHub Pages](https://ml-circuits-research.github.io/nlu-demo/) · [Documentation](https://ml-circuits-research.github.io/nlu-demo/guide.html)

The permanent [functional and nonfunctional specifications](docs/specifications.html) describe the intended demo, its architecture, and how to verify each capability. Keep them current when requirements change.

## Run

Serve the repository root with any static file server and open `/docs/`. For example, run `python3 -m http.server 8080` and open `http://localhost:8080/docs/`. The included build artifacts work without Python or Node.js on the host. Module workers and model fetching require HTTP on localhost or HTTPS.

For GitHub Pages select **Deploy from a branch**, **main**, **/docs**. All application and model paths are relative to the site. Documentation is available from the workbench navigation.

## Refresh the packaged components

Keep the three source repositories beside this checkout. Build symbolic-spell with `npm run build:browser`, soplang-nlu with its `portableLib` build and installed research checkpoints, and goal-to-tool with `npm ci && npm run build`. Run `node scripts/sync.mjs` here to copy and fingerprint their distributions. The manifest records each source revision and each shipped file's SHA-256. Commit the resulting `docs/build` directory with the loader changes.

The [quality report](QUALITY.md) ranks the main causes of missed answers and links to measured changes and independent evaluations.

The [MVP parity audit](ARCHITECTURE-AUDIT.md) describes the original planner, model use and the limits of its integration into the chat.

## Evaluate a build

The [documentation](docs/guide.html) explains the execution stages, model archives, session memory, and how to export a difficult reading. The [formalization error corpus](fails/README.md) indexes confirmed severe errors. The [diagnostic archive](benchmarks/diagnostics/README.md) keeps mixed observations for replay.

Run `node tests/benchmark.mjs` for the regression dialogues and `node tests/benchmark.mjs --fixtures tests/fixtures/acceptance-v2.json` for the cross-domain suite. The [acceptance report](tests/ACCEPTANCE.md) distinguishes first-run scores from replay after diagnosis. The [classic probes](benchmarks/classic/README.md) run the shipped pipeline against public benchmark questions in Node.js.

The [supplied-passage evaluation](benchmarks/reading/README.md) reports exact match, token F1, verified spans, explicit abstentions and unresolved questions on two reserved SQuAD 2.0 samples. The [CoQA live conversation benchmark](benchmarks/coqa/README.md) measures how the chat handles follow-up questions using its own conversation history. The [full Natural Questions results](benchmarks/classic/shipped-results.md) cover 3,610 questions without user-supplied evidence.

The [workspace knowledge inventory](KNOWLEDGE.md) identifies additional grammar, procedural, lexical and dialogue resources and distinguishes them from the data already shipped.
