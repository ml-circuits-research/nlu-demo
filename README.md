# Circuit Chat

We tested the E18 chat model with fewer optional follow-up questions on 20 previously reserved conversations.<br>
[One masked review](https://github.com/ml-circuits-research/sop-wireVM/tree/main/experiments/e18_topics) rated 52 of 80 direct replies plausible, up from 31 with the old direct model. Five conversations stayed plausible throughout.<br>
Start with wireVSS. Settings keeps any previously saved mode, syntax reader and spelling preference.

[Open the demo](https://ml-circuits-research.github.io/nlu-demo/) · [Guide](docs/guide.html) · [Model details](docs/specifications.html)

An experimental English small talk model running in a Web Worker. Choose rVSS or brainVSS for
SOP Lang syntax readings. wireVSS predicts the next points, the unbinder reconstructs new wires,
and decodeNL realizes the circuits as text. No chat server or remote inference is involved.
The workbench uses browser spelling by default. Hybrid spelling loads symbolic-spell on demand.

The model can answer on the wrong topic, forget names or misread emotions. Assess conversational
plausibility in context. Save chat downloads a compact text transcript with prompts, replies, local ratings
and a short model, reader and spelling header. Hybrid records the corrected text only when it differs, plus counts of checked and changed messages. Inspect circuits shows wires and timings in the page. No chat transcript is uploaded by the demo.
Settings persist locally. Switching modes, changing readers or reloading clears the conversation.

## Run the checked-in build

Serve the static site with `python3 -m http.server 8787 --bind 127.0.0.1 --directory docs`
and open http://127.0.0.1:8787/ in a modern browser. GitHub Pages serves `main` from `/docs`.
All URLs are relative to that directory. The worker uses WebAssembly SIMD, Web Crypto and deflate
decompression. Model ZIPs are checked against [the build manifest](docs/build/manifest.mjs).
Only the chosen reader is fetched. The chat stack excludes spaCy, the former planner and its databases.

## Refresh and verify

Use Node 22 or later. With sibling checkouts of sop-wireVM and soplang-nlu, build the NLU portable distribution.
Run `node scripts/build.mjs` to verify and copy the pinned chat ZIP and compressed selector. The script also fingerprints the
spell checker already installed under `docs/build/spell`. Keep generated files with the host.

Run `node --test tests/*.test.mjs` and `node tests/local-session.mjs` from this
checkout. For browser checks run `node tests/smalltalk-browser.mjs http://127.0.0.1:8787/`
with playwright-core available, or set PLAYWRIGHT_PATH to its index.mjs and CHROMIUM to the
browser executable. The optional `node tests/reader-panel.mjs` writes reader comparison reports
in the sibling wireVM E17 experiment directory.

The [former tool demo](legacy/README.md) is archived. Its historical benchmarks do not measure
this model. The planner contract applies to tool integrations, which are outside the small talk build.
