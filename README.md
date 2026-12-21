# WebMeet Support

[Open chat](https://ml-circuits-research.github.io/nlu-demo/) · [Guide](https://ml-circuits-research.github.io/nlu-demo/guide.html) · [VSS results](https://ml-circuits-research.github.io/nlu-demo/benchmark/model-only/) · [Rezultate în română](https://ml-circuits-research.github.io/nlu-demo/benchmark/model-only/?lang=ro) · [Benchmark inputs and traces](benchmarks/) · [Training plan](https://github.com/ml-circuits-research/wireVM-webmeet/blob/main/PLAN.md)

The selected policy predicts tool calls after the syntax reader processes the message. Complex diagrams and compound questions often fail. The current checkpoints can record some explicit facts and cannot score profile axes. The earlier interview and drawing shortcuts are disabled. See [measured limitations](benchmarks/webmeet/protocols/model-only/).

## Build and verify

Use Node 22.15+ and place nlu-demo, sop-llm-dataset and wireVM-webmeet alongside each other. To reproduce this release from a fresh nlu-demo checkout, run these commands from its parent directory. They pin the two inputs to the revisions used for the checked-in site.

```sh
git clone https://github.com/ml-circuits-research/sop-llm-dataset.git
git clone https://github.com/ml-circuits-research/wireVM-webmeet.git
git -C sop-llm-dataset switch --detach bc0546808af25a306f782e6ff3718dfd7eaf33eb
git -C wireVM-webmeet switch --detach 65b4f344b900479a494d35db403adef3eebe3c12
```

From the nlu-demo directory, rebuild and verify the GitHub Pages distribution.

```sh
node scripts/build.mjs --webmeet
node scripts/build.mjs
node benchmarks/webmeet/scripts/model-only/check.mjs
```

Run model tests and inference jobs through pworker. The unit test command inside the job is `node --test tests/*.test.mjs`. The first build command stages the WebMeet runtime, active weights and catalog. The second verifies the checked-in site without sibling checkouts. Pass an alternate source directory after --webmeet if needed. Edit the enabled list in wireVM-webmeet/wireVMTools/index.mjs and rebuild. Files under docs/model-comparison/wireVMTools and docs/model-comparison/models are generated. The historical model comparison and reader assets remain in this checkout.

## Historical checkpoint measurements

The figures below predate the support configuration and do not measure the new module selection.

Try [toolVSS](https://ml-circuits-research.github.io/nlu-demo/?mode=toolVSS) or [wireVSS](https://ml-circuits-research.github.io/nlu-demo/?mode=wireVSS) in the editor.
The [comparison page](https://ml-circuits-research.github.io/nlu-demo/model-comparison/) includes 16 local checkpoints and shows their actual calls. The older toolVSS is available as `linked-toolVSS`.
Release `ce85e76758bfaa5d` uses `twice-toolVSS-e62cf14521a4` and `twice-wireVSS-061e149f3e23`. Both use 66 operations and run locally. The new toolVSS gets candidate categories for roles from a local knowledge pack. The comparison page retains `twice-toolVSS-2714a7cfac61` and includes the experimental role-aware wireVSS. We select on all 20,604 development requests. See [coverage and paired results](https://github.com/ml-circuits-research/sop-wireVM/blob/2beb4602/experiments/world_context/results/review-roles.csv). On the common test, toolVSS solved 77.09% of drawing requests and 68.45% of dialogue requests. In a separate panel of 515 freely worded simulated requests, it solved only 52. The previous toolLLM remains hidden.

The models receive the current request and structured session state. Both active models can query the SQLite catalog. The comparison page also retains the earlier 60-operation variants. Use Like or Dislike, then Save chat to keep local feedback, model identity and calls.

## Optional external policy

In [Settings](https://ml-circuits-research.github.io/nlu-demo/settings.html) open API settings, choose OpenAI (Terra, Sol, Luna) or Anthropic (Opus, Sonnet, Haiku), select a model or enter a custom ID and add a restricted key, then choose apiLLM and start a new chat. You can also compare apiLLM with a local model on the comparison page. Local models never consult the external API.

Each external step sends your request, public world, tool definitions and transaction results to OpenAI or Anthropic. The model is asked to write exactly one SOP wire or STOP. Only the current request, its transaction and the public world are included. One turn may incur several charges. The provider selects calls and the same local executor supplies the answer. The key is stored in plain text in your browser and can be read by scripts on the same origin. Use a trusted browser, keep a budget limit with your provider and clear the saved key after testing. Chat exports include the model, proposals, actions, results and ratings. Keep these exports private.
