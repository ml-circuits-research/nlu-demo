# Independent review of the 71-operation candidates

Run from the nlu-demo repository alongside wireVM-webmeet at 68eb7ab or later and the matching dataset. This builds a fresh static tree below the sibling repository's ignored runs directory. It copies the public session and studio modules byte for byte. The isolated loader uses the selected 71-operation model, its matching observation schema and its actual weights. The published Pages manifest and UI are unchanged.

```sh
node benchmarks/webmeet/scripts/context/build-review.mjs wireVSS copy review-a
node benchmarks/webmeet/scripts/context/build-review.mjs wireVSS copy review-b optimism
```

Use either toolVSS or wireVSS, then frozen, copy or categories. Use a fresh lowercase build ID. Omit the fourth argument for an ordinary start. Optionally supply one public axis ID to prepare a single initial question as a fixture. It is uncredited, comes from the real tool before any visitor text, and is visible in the initial snapshot. No later question is scheduled. The actual model must request every continuation. The loader has no access to a future message or expected action.

Load the resulting `../wireVM-webmeet/runs/review/BUILD_ID/docs/session.mjs` with the same file transport as the other benchmarks. Run all model invocations through pworker. The [smoke program](smoke-review.mjs) shows how to set up file fetches and use `createSession('rvss','browser',stage,mode)`. Call `reset([])` for a blank board and `respond(message)` for each turn. Read the resulting board, committed observations and trace. Preserve all failed attempts. Score the initial fixture separately from a cold start. Do not send sealed material to the smoke program. Its requests are public and fixed.

This is a review build for a single ongoing session. Export and restore of interview history across reloads are not tested. The optional fixture covers a single initial prompt. In the independent visitor benchmark, future questions are constrained by a public schedule. That benchmark and this autonomous session measure different things.

## Three inputs with the complete board

For the exchanges-v1 parents use `input1-copied`, `input5-copied` or `input4-copied` with wireVSS. Use the same numbers with `-sum` for toolVSS. These refer to world and current input, world plus previous requests, and world plus previous requests and committed replies respectively. Each includes the current request. These models read syntax with the pinned rVSS archive, without prefix caching.

```sh
node benchmarks/webmeet/scripts/context/build-review.mjs wireVSS input4-copied sample-exchanges optimism
```

[Smoke log for all six parents](../../results/context/web31/review-loader/gpu-2d1b68c5f6b8.jsonl) records the three fixed public prompts and the weight hashes. Relative paths replace the local workspace prefix. A true invoked flag checks wiring only.

## Reproduce a trained drawing candidate

Use the logged name with its own seed, such as `fit31-input4-contrast-731`, `web31-input5-backward-731` or `blend31-input1-backward-731`. Rebuild only the needed archives from the tracked differences in a fresh checkout first. The builder verifies exact bytes against the repository metadata. These commands run inside the pworker job from the workspace root. PYTHON must point to the training environment.

```sh
cd wireVM-webmeet
"$PYTHON" -B tools/simulation/fit31/assemble.py runs/fit31 models/{toolVSS,wireVSS}/weights/candidates/fit31/*.json
"$PYTHON" -B tools/simulation/web31/archive.py --rebuild
for mode in toolVSS wireVSS
do
    "$PYTHON" -B tools/simulation/blend31/assemble.py "$mode" backward
done
cd ../nlu-demo
node benchmarks/webmeet/scripts/context/build-review.mjs wireVSS blend31-input1-backward-731 new-review
```

For the matched replay control, run the blend assembler with replay in place of backward. Select the seed before reading sealed results. The [six public smoke tests](../../results/context/web31/review-loader/gpu-d4083364d730.jsonl) only demonstrate that the candidate loaded and was called.

## Prepared and self-produced histories

Restore `references33-input4-full-contrast-731` from the workspace with the first command below. It needs only Python's standard library. The second command is the independent pworker build payload in nlu-demo. Use a fresh build ID and either mode. Pass the same seed, supervision and projection for both commands. The choices are full or follow, contrast or random, and 731 through 733.

```sh
python3 -I -S -B wireVM-webmeet/tools/simulation/references33/restore.py wireVSS full contrast 731
cd nlu-demo
node benchmarks/webmeet/scripts/context/build-review.mjs wireVSS references33-input4-full-contrast-731 reference-review
```

For a board-only input with more training examples, reconstruct `order32-scene-731` using `python3 -I -S -B wireVM-webmeet/tools/simulation/order32/archive.py --rebuild` from the workspace. Use the same builder with the new choice. It also accepts `transfer33-order32-731` after assembling that candidate. [Public smoke cases](../../results/context/web31/review-loader/gpu-0f8aa835ba37.jsonl) use an uncredited initial interview question. Omit the axis argument in a blank-world evaluation.

For the new named control pairs, run the reference restoration first and prepare a single candidate in a new folder. Repeat with the other mode or with allocation repeat for the control.

```sh
python3 -I -S -B wireVM-webmeet/tools/simulation/references34/restore.py wireVSS explicit 731
cd nlu-demo
node benchmarks/webmeet/scripts/context/build-review.mjs wireVSS references34-input4-explicit-contrast-731 reference34-review
```

## Profile direction on independent triples

The original seed 731 archives are bundled as measured. The loader verifies their byte hashes against the training receipts. No reconstruction or fit is required. Use a fresh build ID each time and the same public question fixture as the reference policy.

```sh
node benchmarks/webmeet/scripts/context/build-review.mjs toolVSS profile37-pointer-731 triple-t37 lead
node benchmarks/webmeet/scripts/context/build-review.mjs wireVSS profile37-pointer-731 triple-w37 lead
```

Omit the last argument for a blank session. Choose the actual fixture axis when running a particular independent case. The fixture is outside the measured prediction. Keep opposite scores, absent scores and unwanted scoring of uninformative answers separate.

## Joint bulk runs

Use `node benchmarks/webmeet/scripts/context/build-review.mjs wireVSS mass38-initial-731 bulk-wire lead` or replace the mode with toolVSS and choose a fresh directory. The joint continuation has the selector `mass38-joint-731` when its archive appears. Both use the original input4 world, current request and previous exchanges. The weight and run JSON are under models/<mode>/weights/candidates/mass38 in wireVM-webmeet. No separate restore step is needed.

The separate `mass38-query-731` uses the same first and second-stage schedules with a draw-find prefix on 354 colour-based edits in both stages. Its comparison is `mass38-joint-731`. A model carrying the intermediate name find saw direct labels in the first stage. Keep it out of the matched comparison.
