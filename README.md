# Circuit Chat

Try [toolVSS](https://ml-circuits-research.github.io/nlu-demo/?mode=toolVSS) or [wireVSS](https://ml-circuits-research.github.io/nlu-demo/?mode=wireVSS) in the editor.
The [comparison page](https://ml-circuits-research.github.io/nlu-demo/model-comparison/) runs six models on the same requests and shows their actual calls.
All 20,604 development requests selected the published 66-operation models. toolVSS runs without value-type observations and wireVSS uses them. The previous toolLLM is hidden while the new edition is in preparation.

The models receive the current request and structured session state. Both active models can query the SQLite catalog. The comparison page also retains the earlier 60-operation variants. Use Like or Dislike, then Save chat to keep local feedback, model identity and calls. Direct gestures execute commands immediately. Translated gestures send English requests through the selected model.

## Optional external policy

In [Settings](https://ml-circuits-research.github.io/nlu-demo/settings.html) open API settings, choose OpenAI (Terra, Sol, Luna) or Anthropic (Opus, Sonnet, Haiku), select a model or enter a custom ID and add a restricted key, then choose apiLLM and start a new chat. You can also compare apiLLM with a local model on the comparison page. Local models never consult the external API.

Each external step sends your request, public world, tool definitions and transaction results to OpenAI or Anthropic. The model is asked to write exactly one SOP wire or STOP. Only the current request, its transaction and the public world are included. One turn may incur several charges. The provider selects calls and the same local executor supplies the answer. The key is stored in plain text in your browser and can be read by scripts on the same origin. Use a trusted browser, keep a budget limit with your provider and clear the saved key after testing. Chat exports include the model, proposals, actions, results and ratings. Keep these exports private.

## Reproduce the site

Use Node 22 or newer. Run `node scripts/build.mjs` from this checkout to verify the deployed reader and comparison assets against their SHA-256 manifests and check the active selections. Run `node --test tests/*.test.mjs` for unit checks. Serve `docs/` over HTTP with WebAssembly enabled.

To install a newly tested WireVM site, use `node scripts/build.mjs /path/to/verification/docs`. The input comes from `experiments/compare/package_selected.py` in [sop-wireVM](https://github.com/ml-circuits-research/sop-wireVM). Both manifests are checked before and after copying. Earlier assets remain available for reproduction.
