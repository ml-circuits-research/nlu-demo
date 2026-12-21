# WebMeet Support

[Open chat](https://ml-circuits-research.github.io/nlu-demo/?view=profile) · [Compare training runs and read conversations](https://ml-circuits-research.github.io/nlu-demo/benchmark/) · [Test cases and methods](benchmarks/webmeet/)

Use English to edit a diagram, share details about yourself or ask a question about the bundled knowledge catalog. The active tools come from the adjacent wireVM-webmeet checkout. Small talk is disabled.

Try “My name is Alex.”, “Connect Client to API.” and “What is my name?” The profile panel reads active facts about the speaker from the committed session. New chat clears them. Saved worlds may include past corrections and other people. Treat them as private. A public question such as “How many legs does a hen have?” should return a source. Models can choose an incorrect tool. Inspect steps shows the actual calls.

Open Settings during a conversation to change Chat language or Profile strategy, then choose Back to chat. The browser remembers your local choices. English is the default. Other languages use the browser Translator API in both directions and may require a download. The default MiniLM detector reads English text. For toolVSS and wireVSS the reader in Settings produces SOP Lang wires. The eight charts reflect tentative observations and possible connections. Profile observations stay in the tab. The saved world can still include ordinary facts such as names. In API mode, profiling starts off. Confirming the external detector for this chat sends the current English message and public axis descriptions to the provider. Ordinary API calls can carry the session state and incur charges.

## Build and verify

Use Node 22.15+ and place nlu-demo, sop-llm-dataset and wireVM-webmeet alongside each other. To reproduce this release from a fresh nlu-demo checkout, run these commands from its parent directory. They pin the two inputs to the revisions used for the checked-in site.

```sh
git clone https://github.com/ml-circuits-research/sop-llm-dataset.git
git clone https://github.com/ml-circuits-research/wireVM-webmeet.git
git -C sop-llm-dataset switch --detach b0fc1cc7bf3337d9bcac661da8858eab7fb7277b
git -C wireVM-webmeet switch --detach 79f258e2f4b40731dcd744fbe842145e54641619
```

From the nlu-demo directory, rebuild and verify the GitHub Pages distribution.

```sh
node scripts/build.mjs --webmeet
node scripts/build.mjs
node --test tests/*.test.mjs
```

The first command stages the WebMeet runtime, active weights and catalog. The second verifies the checked-in site without sibling checkouts. Pass an alternate source directory after --webmeet if needed. Edit the enabled list in wireVM-webmeet/wireVMTools/index.mjs and rebuild. Files under docs/model-comparison/wireVMTools and docs/model-comparison/models are generated. The historical model comparison and reader assets remain in this checkout.

## Original checkpoint measurements

The figures below predate the support configuration and do not measure the new module selection.

Try [toolVSS](https://ml-circuits-research.github.io/nlu-demo/?mode=toolVSS) or [wireVSS](https://ml-circuits-research.github.io/nlu-demo/?mode=wireVSS) in the editor.
The [comparison page](https://ml-circuits-research.github.io/nlu-demo/model-comparison/) includes 16 local checkpoints and shows their actual calls. The older toolVSS is available as `linked-toolVSS`.
Release `ce85e76758bfaa5d` uses `twice-toolVSS-e62cf14521a4` and `twice-wireVSS-061e149f3e23`. Both use 66 operations and run locally. The new toolVSS gets candidate categories for roles from a local knowledge pack. The comparison page retains `twice-toolVSS-2714a7cfac61` and includes the experimental role-aware wireVSS. We select on all 20,604 development requests. See [coverage and paired results](https://github.com/ml-circuits-research/sop-wireVM/blob/2beb4602/experiments/world_context/results/review-roles.csv). On the common test, toolVSS solved 77.09% of drawing requests and 68.45% of dialogue requests. In a separate panel of 515 freely worded simulated requests, it solved only 52. The previous toolLLM remains hidden.

The models receive the current request and structured session state. Both active models can query the SQLite catalog. The comparison page also retains the earlier 60-operation variants. Use Like or Dislike, then Save chat to keep local feedback, model identity and calls.

## Optional external policy

In [Settings](https://ml-circuits-research.github.io/nlu-demo/settings.html) open API settings, choose OpenAI (Terra, Sol, Luna) or Anthropic (Opus, Sonnet, Haiku), select a model or enter a custom ID and add a restricted key, then choose apiLLM and start a new chat. You can also compare apiLLM with a local model on the comparison page. Local models never consult the external API.

Each external step sends your request, public world, tool definitions and transaction results to OpenAI or Anthropic. The model is asked to write exactly one SOP wire or STOP. Only the current request, its transaction and the public world are included. One turn may incur several charges. The provider selects calls and the same local executor supplies the answer. The key is stored in plain text in your browser and can be read by scripts on the same origin. Use a trusted browser, keep a budget limit with your provider and clear the saved key after testing. Chat exports include the model, proposals, actions, results and ratings. Keep these exports private.
