# AI Agents without LLMs

The Demos menu connects [Diagrams](https://ml-circuits-research.github.io/nlu-demo/), [vsaLLM chat](https://ml-circuits-research.github.io/nlu-demo/vsaLLM/) and the [jsMiniBrain JavaScript workspace](https://ml-circuits-research.github.io/nlu-demo/jsMiniBrain/). Each page loads its own model. Switching pages starts a separate session.

[Open chat](https://ml-circuits-research.github.io/nlu-demo/) · [Guide](https://ml-circuits-research.github.io/nlu-demo/guide.html) · [VSS results](https://ml-circuits-research.github.io/nlu-demo/benchmark/model-only/) · [Rezultate în română](https://ml-circuits-research.github.io/nlu-demo/benchmark/model-only/?lang=ro) · [Benchmark inputs and traces](benchmarks/) · [Training plan](https://github.com/ml-circuits-research/wireVM-webmeet/blob/main/PLAN.md)

New visitors start with **textVSA** in version 6.8.187 (versions are major.minor.build; the archive is fitted on the training batch `starts162`). Instead of downloading the syntactic reader, the page runs a **4-module cortical VSA architecture** totaling **28.0 MB** (`textVSA` 10.0 MB + `syntacticChunker` 9.1 MB + `smallTalk` 4.2 MB + `reasoning` 4.2 MB + `commonsense` 0.4 MB), with zero `rVSS` or `brainVSS` download. `syntacticChunker` cuts messages into independent parts and emits `syntactic-chunk` wires; `textVSA` runs first on every turn and handles diagram drawing, delegating non-drawing turns sequentially to **reasoning** (with the gzip-compressed **commonsense** taxonomic graph), then **smallTalk** (conversation, visitor facts, story sketches), and finally `ack-fallback` when neither is sure. Each reply and stored fact carries its own `origin`, and `reasoning`/`smallTalk`/`commonsense` stay off in Compare models and drawing-model evaluations. `wireVSS`, `toolVSS`, `toolLLM`, and `apiLLM` remain selectable in Settings and Compare models as **standalone comparison baselines** — they do not use the `reasoning` model, `smallTalk`, or `commonsense`. The diagram tools refine name, property, arrow, size and lookup hints, and refuse a deletion or a rename that the request contradicts. A node told by a description ("the last two", "the green one", "the one after Alder") is found by the lookup, which the model hands the description to. If a drawing lookup misses, place111 can use a description in the same instruction to identify a single existing object. The reply names a node that was mentioned and left unchanged. A layout is asked for in the visitor's own words, 32 of them; a series of nodes by its two ends or by its number; every element by the short id the board shows. Profile scores beyond the dimension of the question are added by the profile tool and are illustrative.

[Compare with toolVSS joint100](https://ml-circuits-research.github.io/nlu-demo/model-comparison/) or change models and limits in [Settings](https://ml-circuits-research.github.io/nlu-demo/settings.html). See the [release notes and browser check](benchmarks/webmeet/results/context/release162/) for the exact build, the measurements and the known failures. The [release of 23 December](benchmarks/webmeet/results/context/release112/) is in Git history.

## Build and verify

The Pages builders insert static links with `scripts/demo-nav.mjs` before recording their file hashes. Standalone model bundles keep their original interface. Run `node --test tests/demo-nav.test.mjs` after staging any page.

A full checkout of this repository contains the complete static site in `docs/`. To verify every file with Node 22, run `node scripts/build.mjs`. No sibling repository, model server or training directory is needed for this check.

To rebuild the site, place full Git clones of nlu-demo, wireVM-webmeet, sop-llm-dataset and soplang-nlu next to each other. Run these commands from nlu-demo with Node 22, Git and tar. The generator reads the pinned commits directly from Git. Build the portable reader in a checkout of soplang-nlu at `34b42545`. The generator checks both the original training reader and the runtime bundle that preserves left arrows.

```sh
npm ci --prefix ../soplang-nlu/portableLib
node ../soplang-nlu/portableLib/build.mjs --bundle-only
stage=$(mktemp -d)/release
node scripts/build.mjs --starts162 "$stage"
node scripts/build.mjs --verify "$stage/docs"
node scripts/build.mjs --check-starts162 "$stage"
```

After browser verification, `node scripts/build.mjs --activate-starts162 "$stage"` updates a clean previous release or recognizes the same release. It refuses unrelated changes. Use pworker for server-side inference and browser model checks. The public site runs entirely in the visitor's browser.

## Previous releases

The [blend86 release](scripts/staging99/README.md) is available in Git history. The old comparison archives and interview policies are available in [Git history](https://github.com/ml-circuits-research/nlu-demo/tree/6d9550c/docs/model-comparison). Their [measurements](benchmarks/webmeet/results/axes/release-c571741d78d1676b/) apply to that build only. Run historical checks at their recorded revisions.

## Optional external policy

In [Settings](https://ml-circuits-research.github.io/nlu-demo/settings.html) open API settings, choose OpenAI (Terra, Sol, Luna) or Anthropic (Opus, Sonnet, Haiku), select a model or enter a custom ID and add a restricted key, then choose apiLLM and start a new chat. You can also compare apiLLM with a local model on the comparison page. Local models never consult the external API.

Each external step sends your request, public world, tool definitions and transaction results to OpenAI or Anthropic. The model is asked to write exactly one SOP wire or STOP. Only the current request, its transaction and the public world are included. One turn may incur several charges. The provider selects calls and the same local executor supplies the answer. The key is stored in plain text in your browser and can be read by scripts on the same origin. Use a trusted browser, keep a budget limit with your provider and clear the saved key after testing. Chat exports include the model, proposals, actions, results and ratings. Keep these exports private.
