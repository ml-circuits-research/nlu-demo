# Circuit Chat

A static English chat workbench for the SOP Lang pipeline. Each turn exposes spelling, syntax, semantic goals, skill grounding and the tool observation. The browser loads local JavaScript modules, ZIP archives and SQLite WebAssembly. The published site needs only static file hosting.

Server development and the packaged Pages runtime have separate version pins. Node workspace tests use sibling toolkit sources and can inject a pinned portable reader; the browser uses the content-addressed host and component revisions in `docs/build/manifest.mjs`. Source and diagnostic updates do not automatically promote a new browser bundle. The current typed-obligation work is evaluated on Node.

[Open Circuit Chat on GitHub Pages](https://ml-circuits-research.github.io/nlu-demo/) · [Documentation](https://ml-circuits-research.github.io/nlu-demo/guide.html)

The permanent [functional and nonfunctional specifications](docs/specifications.html) describe the intended demo, its architecture, and how to verify each capability. Keep them current when requirements change.

The [chat integration contract](AGENTS.md) governs how the host hands a request to the symbolic planner and how to check that a removed shortcut stays removed.

## Run

Serve the repository root with any static file server and open `/docs/`. For example, run `python3 -m http.server 8080` and open `http://localhost:8080/docs/`. The included build artifacts work without Python or Node.js on the host. Module workers and model fetching require HTTP on localhost or HTTPS.

For GitHub Pages select **Deploy from a branch**, **main**, **/docs**. All application and model paths are relative to the site. Documentation is available from the workbench navigation.

## Refresh the packaged components

Keep the three source repositories beside this checkout. Build symbolic-spell with `npm run build:browser`, soplang-nlu with its `portableLib` build and installed research checkpoints, and goal-to-tool with `npm ci && npm run build`. Run `node scripts/sync.mjs` here to copy and fingerprint their distributions. The manifest records each source revision and each shipped file's SHA-256. Commit the resulting `docs/build` directory and HTML boot URLs with the loader changes.

After changing only the host UI or worker modules, run `node scripts/release.mjs` with the installed bundles already in `docs/build`. Commit the generated content-addressed modules and the three HTML boot URLs. The static release keeps its current host graph and one predecessor with their matching tool modules and small archives. Syntax reader and passage-reader model archives keep their lazy URLs, so a host-only release can reuse the browser cache. Source modules remain the entry points for the Node runner.

The release queue accepts an explicit full `nlu` commit to build that reader
and its installed checkpoint archives in an isolated checkout. Without it,
the queue preserves the shipped reader. An optional full `schemaChecker`
commit pins verification independently; when omitted for a new reader it uses
the `nlu` source. Model conversion uses `SOP_NLU_LOCAL_DATA` and the upstream
portable converter. Inspect actual checkpoint members as well as archive
hashes: ZIP timestamps can change without changing trained weights. Run the
upstream portable parity checks and the integrated Node tests before publishing.

To test an upgrade, run Chromium with a local debugging port and use `node tests/release-browser-probe.mjs http://localhost:9222 /path/to/016fce5-worktree/docs`. The probe serves both releases under the same project subpath, changes the files behind that origin, and reloads normally without clearing the cache.

The [quality report](QUALITY.md) ranks the main causes of missed answers and links to measured changes and independent evaluations.

The [MVP parity audit](ARCHITECTURE-AUDIT.md) describes the original planner, model use and the limits of its integration into the chat.

## Evaluate a build

The [documentation](docs/guide.html) explains the execution stages, model archives, session memory, and how to export a difficult reading. The [single failure review](fail-proposal/README.md) separates current reader cases, resolved captures and downstream implementation work. The [diagnostic archive](benchmarks/diagnostics/README.md) keeps historical mixed observations.

Run `node tests/benchmark.mjs` for the regression dialogues and `node tests/benchmark.mjs --fixtures tests/fixtures/acceptance-v2.json` for the cross-domain suite. The [acceptance report](tests/ACCEPTANCE.md) distinguishes first-run scores from replay after diagnosis. The [classic probes](benchmarks/classic/README.md) run the shipped pipeline against public benchmark questions in Node.js.

The [supplied-passage evaluation](benchmarks/reading/README.md) reports exact match, token F1, verified spans, explicit abstentions and unresolved questions on two reserved SQuAD 2.0 samples. The [CoQA live conversation benchmark](benchmarks/coqa/README.md) measures how the chat handles follow-up questions using its own conversation history. The [full Natural Questions results](benchmarks/classic/shipped-results.md) cover 3,610 questions without user-supplied evidence.

The [workspace knowledge inventory](KNOWLEDGE.md) identifies additional grammar, procedural, lexical and dialogue resources and distinguishes them from the data already shipped.
