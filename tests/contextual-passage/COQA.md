# Paired CoQA dev check of the opt-in follow-up route

## Frozen protocol

Use Stanford's public CoQA v1.0 development JSON, SHA-256 `dfa367a9733ce53222918d0231d9b3bedc2b8ee831a2845f62dfc70701f2540a`. Follow the existing length eligibility and deterministic ID hash ordering in the [CoQA protocol](../../benchmarks/coqa/PROTOCOL.md). Take the next sixteen whole conversations at zero-based offset 32, disjoint from the two published panels at offsets 0 and 16. The ordered ID checksum is `6fd351d06779aa45533fe972d856f2d1515564047bbebd24e534112dfef3791e`. The panel contains 262 turns. The stories span Gutenberg (2), RACE (3), CNN (5), MCTest (1) and Wikipedia (5). Choose no stories based on questions, answers, feature triggers or model outputs. The frozen host and models are at feature-branch revision `bd27214d9f85aa0eec5a656cbe130182955c21bb`.

Run every question in order in two independent Node passage sessions per conversation, using the exact same host and assets with brainVSS and spelling enabled. Only toggle `contextualPassage`. Each session retains its own actual answers and receipts. Supply the story and human questions only. Keep all reference answers in the evaluator process. Score exactly the visible answer with the repository's port of CoQA official leave-one-out token F1 and EM. Report overall, first and later turns for both arms, paired gains and regressions, changed visible answers, grounded verified spans and feature abstentions. No benchmark cases influence the feature implementation.

Define potential surface opportunities independently of NLU as later turns consisting of bare “when?” or “where?”, with the optional word “and”. Use existing host stages to count how many also had no standalone goal, exactly one primary fragment circuit and no incomplete-read diagnostic. This is an observable proxy for admission, since the host can reread the uncorrected input. Report opportunities both with and without an immediately prior verified span. A contextual attempt needs either the observed contextual skill receipt or the host's explicit verification-abstention stage. For successful contextual claims, require the original story hash and literal source offsets in both the verification receipt and the rendered evidence. Count an EM or F1 gain or regression only by paired scored difference. Archive aggregate counts, never corpus text, outputs or per-turn labels. [Stanford CoQA and data licensing](https://stanfordnlp.github.io/coqa/).

## Result

| Turns | Count per arm | Disabled EM | Enabled EM | Disabled F1 | Enabled F1 | Verified spans per arm |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| First | 16 | 25.00% | 25.00% | 32.29% | 32.29% | 7 |
| Later | 246 | 23.48% | 23.48% | 26.15% | 26.15% | 71 |
| All | 262 | 23.57% | 23.57% | 26.52% | 26.52% | 78 |

Every rendered answer was identical between arms. There were zero paired EM or F1 gains or regressions, zero added or lost verified spans, and zero host failures. Five later questions matched the supported surface form. Three followed a verified span. None had the compatible primary syntax and zero-goal reading in the trace. The route attempted no contextual queries, verified no contextual spans, and made no extraction-level abstentions. It produced no contextual answer on any of the five surface candidates.

The largest measured gap was coverage before extraction. Only 5 of 246 later questions had the supported bare temporal or spatial form, and the live reading admitted none of those five. This panel did not exercise downstream extraction or citation behavior for the new route. Keep it optional. No feature code changed during the benchmark. A metadata-only comparison also found no normalized passage overlap with either earlier panel or the separate 24-story conversation-reader shadow.

## Reproduce

From the isolated feature checkout, run:

```sh
node tests/contextual-passage/coqa.mjs --jobs 6 --output /tmp/contextual-coqa.json
```

Use `--source` to supply the same official JSON from a local file. The paired run took 74.4 seconds on this machine. [Raw aggregate](coqa-aggregate.json).
