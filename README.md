# Circuit Chat

We tested spoken replies and multi-call drawing operations on the same board.<br>
toolVSS and wireVSS completed 74 and 83 of 128 held-out conversations respectively in the offline test.<br>
Start with toolVSS or switch models in Settings. Check changes and use Undo when needed.

[Open toolVSS](https://ml-circuits-research.github.io/nlu-demo/?mode=toolVSS) · [Open wireVSS](https://ml-circuits-research.github.io/nlu-demo/?mode=wireVSS) · [Guide](docs/guide.html) · [Training and evaluation](https://github.com/ml-circuits-research/sop-wireVM/tree/main/experiments/editor)

The 2.14 MB toolVSS and 4.02 MB wireVSS archives share the same editor and speech tools.
The selected reader and shared assets download separately. Help & examples and explicit layout commands call tools directly.
Translated gestures go through the selected model. Inspect steps shows real SOP calls and the outcome.
Use the home page for saved preferences. The links above override the mode for one visit.

The [last text-only build](https://github.com/ml-circuits-research/nlu-demo/tree/a3568ee) is available in Git history.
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

Run `node --test tests/*.test.mjs` and `node tests/local-session.mjs` from this
checkout. For browser checks run `node tests/drawing-browser.mjs http://127.0.0.1:8787/` and `node tests/smalltalk-browser.mjs http://127.0.0.1:8787/`
with playwright-core available, or set PLAYWRIGHT_PATH to its index.mjs and CHROMIUM to the
browser executable. The optional `node tests/reader-panel.mjs` writes reader comparison reports
under the sibling external-data/wirevm/diagram-dialogue/common/reader-panel directory, including a replay of stored spaCy readings.

The [former tool demo](legacy/README.md) is archived. Its historical benchmarks do not measure
this model. The toolVSS build runs the joint policy in the browser worker.
