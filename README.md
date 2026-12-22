# WebMeet Support

[Open chat](https://ml-circuits-research.github.io/nlu-demo/) · [Guide](https://ml-circuits-research.github.io/nlu-demo/guide.html) · [VSS results](https://ml-circuits-research.github.io/nlu-demo/benchmark/model-only/) · [Rezultate în română](https://ml-circuits-research.github.io/nlu-demo/benchmark/model-only/?lang=ro) · [Benchmark inputs and traces](benchmarks/) · [Training plan](https://github.com/ml-circuits-research/wireVM-webmeet/blob/main/PLAN.md)

Both local engines use the joint100 weights. The selected model reads SOP syntax and session state, then chooses tools, arguments and stopping across drawing, profile interviews and knowledge. [Compare the same request](https://ml-circuits-research.github.io/nlu-demo/model-comparison/) or set the context and tool-call limits in [Settings](https://ml-circuits-research.github.io/nlu-demo/settings.html). A valid call may still change the wrong object. An unsolicited story can fail if no profile question is open. [Development results](benchmarks/webmeet/results/context/joint-100/same-weights.md) and [public build checks](benchmarks/webmeet/results/context/release-joint100/) use different starting conditions.

## Build and verify

Use Node 22.15+ and place nlu-demo, sop-llm-dataset and wireVM-webmeet alongside each other. To reproduce this release from a fresh nlu-demo checkout, run these commands from its parent directory. They pin the two inputs to the revisions used for the checked-in site.

```sh
git clone https://github.com/ml-circuits-research/sop-llm-dataset.git
git clone https://github.com/ml-circuits-research/wireVM-webmeet.git
git -C sop-llm-dataset switch --detach 8d82c9f7dbffb4c82d76afa7bb4e23c776e29010
git -C wireVM-webmeet switch --detach 8193c27fccb221f0338dded4aeb70f537840c859
```

From the nlu-demo directory, rebuild and verify the GitHub Pages distribution.

```sh
node scripts/build.mjs --webmeet
node scripts/refresh-ui.mjs
node scripts/build.mjs
```

Run model tests and inference jobs through pworker. The unit test command inside the job is `node --test tests/*.test.mjs`. The first build command stages the WebMeet runtime, active weights and catalog. The second verifies the checked-in site without sibling checkouts. Pass an alternate source directory after --webmeet if needed. Edit the enabled list in wireVM-webmeet/wireVMTools/index.mjs and rebuild. Files under docs/model-comparison/wireVMTools and docs/model-comparison/models are generated. The historical model comparison and reader assets remain in this checkout.

## Previous releases

The old comparison archives and interview policies are available in [Git history](https://github.com/ml-circuits-research/nlu-demo/tree/6d9550c/docs/model-comparison). Their [measurements](benchmarks/webmeet/results/axes/release-c571741d78d1676b/) apply to that build only. Run historical checks at their recorded revisions.

## Optional external policy

In [Settings](https://ml-circuits-research.github.io/nlu-demo/settings.html) open API settings, choose OpenAI (Terra, Sol, Luna) or Anthropic (Opus, Sonnet, Haiku), select a model or enter a custom ID and add a restricted key, then choose apiLLM and start a new chat. You can also compare apiLLM with a local model on the comparison page. Local models never consult the external API.

Each external step sends your request, public world, tool definitions and transaction results to OpenAI or Anthropic. The model is asked to write exactly one SOP wire or STOP. Only the current request, its transaction and the public world are included. One turn may incur several charges. The provider selects calls and the same local executor supplies the answer. The key is stored in plain text in your browser and can be read by scripts on the same origin. Use a trusted browser, keep a budget limit with your provider and clear the saved key after testing. Chat exports include the model, proposals, actions, results and ratings. Keep these exports private.
