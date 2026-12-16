# Circuit Chat

The default toolVSS model learns one choice over speech and drawing tools.<br>
The browser check interleaves a clarification, a social turn and an edit before downloading SVG.<br>
Try it in English. Keep a copy of your drawing and undo unintended changes. Overall accuracy is unmeasured.

[Chat and draw](https://ml-circuits-research.github.io/nlu-demo/?mode=toolVSS) · [Guide](docs/guide.html) · [Training record](https://github.com/ml-circuits-research/sop-wireVM/blob/main/PLAN.md)

The 3.07 MiB toolVSS ZIP includes the policy, drawing catalog, tool contracts and 197 speech forms.
The selected reader and shared assets download separately. The active board and a pending clarification
persist within the tab. Text replies are limited to the speech tools. Saved settings take precedence
on the home page. The direct link opens toolVSS for this visit.

## Other modes

An experimental English small talk model running in a Web Worker. Choose rVSS or brainVSS for
SOP Lang syntax readings. Choose wireVSS for sequential field prediction, pointVSA for a complete wire or circuitVSS for a whole reply. The unbinder reconstructs new wires,
and decodeNL realizes the circuits as text. No chat server or remote inference is involved.
The workbench uses browser spelling by default. Hybrid spelling loads symbolic-spell on demand.

This release uses [E29 pass 8](https://github.com/ml-circuits-research/sop-wireVM/tree/30f8d0bad2b37414e280755bea3d284bae918d98/models/e29)
after eight passes of 436,857 examples each. Among the three, wireVSS is the most readable in initial trials.
All three can answer on the wrong topic, forget names or misread emotions. The two direct point models frequently produce strings of unrelated words. Assess conversational
plausibility in context. Save chat downloads a compact text transcript with prompts, replies, local ratings
and a short model, reader and spelling header. Hybrid records the corrected text only when it differs, plus counts of checked and changed messages. Inspect circuits shows wires and timings in the page. No chat transcript is uploaded by the demo.
Settings persist locally. Switching modes, changing readers or reloading clears the conversation.

## Run the checked-in build

Serve the static site with `python3 -m http.server 8787 --bind 127.0.0.1 --directory docs`
and open http://127.0.0.1:8787/ in a modern browser. GitHub Pages serves `main` from `/docs`.
All URLs are relative to that directory. The worker uses WebAssembly SIMD, Web Crypto and deflate
decompression. Model ZIPs are checked against [the build manifest](docs/build/manifest.mjs).
Only the selected reader and response model are fetched, along with their supporting assets.

## Refresh and verify

Use Node 22 or later. With sibling checkouts of sop-wireVM and soplang-nlu, build the NLU portable distribution.
Run `node scripts/build.mjs` to verify and copy the four pinned ZIPs. The script also fingerprints the
spell checker already installed under `docs/build/spell`. Keep generated files with the host.

Run `node --test tests/*.test.mjs` and `node tests/local-session.mjs` from this
checkout. For browser checks run `node tests/drawing-browser.mjs http://127.0.0.1:8787/` and `node tests/smalltalk-browser.mjs http://127.0.0.1:8787/`
with playwright-core available, or set PLAYWRIGHT_PATH to its index.mjs and CHROMIUM to the
browser executable. The optional `node tests/reader-panel.mjs` writes reader comparison reports
under the sibling external-data/wirevm/e29/reader-panel directory, including a replay of stored spaCy readings.

The [former tool demo](legacy/README.md) is archived. Its historical benchmarks do not measure
this model. The toolVSS build runs the joint policy in the browser worker.
