# Circuit Chat

The browser sends each model the current request and structured editor state. The transcript stays in the interface.<br>
toolVSS, wireVSS and toolLLM completed 74, 83 and 89 of 128 held-out conversations respectively in the earlier offline test that allowed previous messages.<br>
Start with toolVSS or switch models in Settings. Check changes and use Undo when needed.

[Open toolVSS](https://ml-circuits-research.github.io/nlu-demo/?mode=toolVSS) · [Open wireVSS](https://ml-circuits-research.github.io/nlu-demo/?mode=wireVSS) · [Open toolLLM](https://ml-circuits-research.github.io/nlu-demo/?mode=toolLLM) · [Guide](docs/guide.html) · [Training and evaluation](https://github.com/ml-circuits-research/sop-wireVM/blob/main/experiments/editor/results.md)

All three models share the editor and speech tools. toolVSS downloads 2.14 MB of weights and wireVSS 4.02 MB.
toolLLM uses a [modified FunctionGemma 270M](docs/build/gemma/Notice.txt). Its four ZIPs total 183.67 MB plus about 10 MB for the runtime. Read the [terms](docs/build/gemma/Terms.txt) and [use restrictions](docs/build/gemma/Prohibited-Use.txt).
Tap the microphone once and say “Layout column, send”, pause, then “Add a star named Spark, send”. Dictation stays on until you stop it or press Escape. The browser may use an online recognition provider. Active layouts apply to new nodes. Dragging a node preserves manual positions until you apply a layout again.

The selected reader and shared assets download separately. Help & examples and explicit layout commands call tools directly.
Chat and Save chat distinguish text, voice, edited dictation, examples, Help and board actions. Direct runs the chosen tool. A shortcut label marks explicit commands like “layout grid”. Dictating “grid layout” asks the selected model to choose the tool.

Translated describes gestures in English and sends the text through the selected model. Pixel distances and resizes are unreliable. Use Direct for exact edits. Inspect steps shows actual SOP calls and the outcome.
Use the home page for saved preferences. The links above override the mode for one visit.

The [earlier models](https://github.com/ml-circuits-research/nlu-demo/tree/a3568ee) remain in Git history.
All modes run in the browser. The default spell checker is the browser's own. Hybrid spelling loads symbolic-spell on demand.

## Run the checked-in build

Serve the static site with `python3 -m http.server 8787 --bind 127.0.0.1 --directory docs`
and open http://127.0.0.1:8787/ in a modern browser. GitHub Pages serves `main` from `/docs`.
All URLs are relative to that directory. The worker uses WebAssembly SIMD, Web Crypto and deflate
decompression. Model ZIPs are checked against [the build manifest](docs/build/manifest.mjs).
Only the selected reader and response model are fetched, along with their supporting assets.

## Refresh and verify

Use Node 22 or later. With sibling checkouts of sop-wireVM and soplang-nlu, build the NLU portable distribution.
Run `node scripts/build.mjs` to verify and copy the pinned ZIPs. The script also fingerprints the
spell checker already installed under `docs/build/spell`. Keep generated files with the host.
To replace the toolLLM files, first run `node scripts/install-gemma.mjs <GGUF-distribution> <path-to-installed-wllama-package>` with @wllama/wllama 4.1.0. The standard build uses the shipped files.

Run `node --test tests/*.test.mjs` and `node tests/local-session.mjs` from this
checkout. For browser checks run `node tests/drawing-browser.mjs http://127.0.0.1:8787/` and `node tests/smalltalk-browser.mjs http://127.0.0.1:8787/`
with playwright-core available, or set PLAYWRIGHT_PATH to its index.mjs and CHROMIUM to the
browser executable. The optional `node tests/reader-panel.mjs` writes reader comparison reports
under the sibling external-data/wirevm/diagram-dialogue/common/reader-panel directory, including a replay of stored spaCy readings.

Run `node tests/editor-browser.mjs http://127.0.0.1:8787/ toolVSS wireVSS toolLLM` to check the three policies. Use `node tests/geometry-browser.mjs http://127.0.0.1:8787/ toolVSS` for pointer controls. Run `node tests/gesture-language.mjs http://127.0.0.1:8787/` to compare absolute and relative prompts against the direct result. Set DB to an existing external directory to save individual outputs.

The [former tool demo](legacy/README.md) is archived. Its historical benchmarks do not measure
this model. The toolVSS build runs the joint policy in the browser worker.
