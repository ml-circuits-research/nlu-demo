# WebMeet Support

[Open chat](https://ml-circuits-research.github.io/nlu-demo/) · [Guide](https://ml-circuits-research.github.io/nlu-demo/guide.html) · [VSS results](https://ml-circuits-research.github.io/nlu-demo/benchmark/model-only/) · [Rezultate în română](https://ml-circuits-research.github.io/nlu-demo/benchmark/model-only/?lang=ro) · [Benchmark inputs and traces](benchmarks/) · [Training plan](https://github.com/ml-circuits-research/wireVM-webmeet/blob/main/PLAN.md)

New visitors start with **wireVSS repair112**. The learned boundary92 model splits a message into parts. wireVSS reads the SOP syntax, the board, the profile and previous exchanges, then chooses each tool, its arguments and when to stop. If a drawing lookup misses, place111 can use a description in the same instruction to identify a single existing object. When wireVSS selects an arrow, its tool can verify the direction between those two nodes against the same message. Inspect steps shows the hint and any correction. Check the resulting changes before continuing. The model can still edit the wrong object or treat a remark as an instruction.

[Compare with toolVSS joint100](https://ml-circuits-research.github.io/nlu-demo/model-comparison/) or change models and limits in [Settings](https://ml-circuits-research.github.io/nlu-demo/settings.html). See the [release notes and browser traces](benchmarks/webmeet/results/context/release112/) for the exact build and known failures.

## Build and verify

A full checkout of this repository contains the complete static site in `docs/`. To verify every file with Node 22, run `node scripts/build.mjs`. No sibling repository, model server or training directory is needed for this check.

To rebuild the site, place full Git clones of nlu-demo, wireVM-webmeet, sop-llm-dataset and soplang-nlu next to each other. Run these commands from nlu-demo with Node 22, Git and tar. The generator reads the pinned commits directly from Git. Build the portable reader in a checkout of soplang-nlu at `34b42545`. The generator checks both the original training reader and the runtime bundle that preserves left arrows.

```sh
npm ci --prefix ../soplang-nlu/portableLib
node ../soplang-nlu/portableLib/build.mjs --bundle-only
stage=$(mktemp -d)/release
node scripts/build.mjs --repair112 "$stage"
node scripts/build.mjs --verify "$stage/docs"
node scripts/build.mjs --check-repair112 "$stage"
```

After browser verification, `node scripts/build.mjs --activate-repair112 "$stage"` updates a clean previous release or recognizes the same release. It refuses unrelated changes. Use pworker for server-side inference and browser model checks. The public site runs entirely in the visitor's browser.

## Previous releases

The [blend86 release](scripts/staging99/README.md) is available in Git history. The old comparison archives and interview policies are available in [Git history](https://github.com/ml-circuits-research/nlu-demo/tree/6d9550c/docs/model-comparison). Their [measurements](benchmarks/webmeet/results/axes/release-c571741d78d1676b/) apply to that build only. Run historical checks at their recorded revisions.

## Optional external policy

In [Settings](https://ml-circuits-research.github.io/nlu-demo/settings.html) open API settings, choose OpenAI (Terra, Sol, Luna) or Anthropic (Opus, Sonnet, Haiku), select a model or enter a custom ID and add a restricted key, then choose apiLLM and start a new chat. You can also compare apiLLM with a local model on the comparison page. Local models never consult the external API.

Each external step sends your request, public world, tool definitions and transaction results to OpenAI or Anthropic. The model is asked to write exactly one SOP wire or STOP. Only the current request, its transaction and the public world are included. One turn may incur several charges. The provider selects calls and the same local executor supplies the answer. The key is stored in plain text in your browser and can be read by scripts on the same origin. Use a trusted browser, keep a budget limit with your provider and clear the saved key after testing. Chat exports include the model, proposals, actions, results and ratings. Keep these exports private.
