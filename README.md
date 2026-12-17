# Circuit Chat

Try [toolVSS](https://ml-circuits-research.github.io/nlu-demo/?mode=toolVSS) or [wireVSS](https://ml-circuits-research.github.io/nlu-demo/?mode=wireVSS) in the editor.
The [comparison page](https://ml-circuits-research.github.io/nlu-demo/model-comparison/) runs six models on the same requests and shows their actual calls.
Development results selected toolVSS with 66 operations without type hints and wireVSS with 60. The previous toolLLM is hidden while the new edition is in preparation.

The models receive the current request and structured session state. The 60-operation model cannot query the SQLite catalog. Use Like or Dislike, then Save chat to keep local feedback, model identity and calls. Direct gestures execute commands immediately. Translated gestures send English requests through the selected model.

## Reproduce the site

Use Node 22 or newer. Run `node scripts/build.mjs` from this checkout to verify the deployed reader and comparison assets against their SHA-256 manifests and check the active selections. Run `node --test tests/*.test.mjs` for unit checks. Serve `docs/` over HTTP with WebAssembly enabled.

To install a newly tested WireVM site, use `node scripts/build.mjs /path/to/verification/docs`. The input comes from `experiments/compare/package_selected.py` in [sop-wireVM](https://github.com/ml-circuits-research/sop-wireVM). Both manifests are checked before and after copying. Earlier assets remain available for reproduction.
