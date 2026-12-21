# WebMeet conversation benchmark

[Interactive results](https://ml-circuits-research.github.io/nlu-demo/benchmark/) · [Rezultate în română](https://ml-circuits-research.github.io/nlu-demo/benchmark/?lang=ro) · [Chat](https://ml-circuits-research.github.io/nlu-demo/?view=profile)

## Current comparison

See [credibility](credibility/) for the current scoring rules, the 24 five-turn profiles, 120 human openings, independent drawing trials, anonymous ratings, model versions and pworker runs. This covers both VSS readers, both strategies, MiniLM and apiLLM with Qwen. The chat runs independently on GitHub Pages.

## Archived comparison · f3b4cc9aacd3b470

The following results and commands refer to the older v2 release. Use the historical checkout when reproducing its training or inference.

| Question | Evidence |
|---|---|
| Did the extra 437 training messages help? | [Paired changes](results/f3b4cc9aacd3b470/EFFECTS.md) · [Three training seeds](results/f3b4cc9aacd3b470/REPLICATION.md) · [New stories before](results/f3b4cc9aacd3b470/axes-v1-blind/REPORT.md) and [after](results/f3b4cc9aacd3b470/axes-blind/REPORT.md) |
| Can the public chat finish a whole discussion? | [All 12 suites](results/f3b4cc9aacd3b470/REPORT.md) · [toolVSS transcripts](results/f3b4cc9aacd3b470/toolVSS/review.md) · [wireVSS transcripts](results/f3b4cc9aacd3b470/wireVSS/review.md) |
| Does the assistant listen and invite another answer? | [Paired LLM evaluations](results/f3b4cc9aacd3b470/NATURALNESS.md) · [Rubric](judge.txt) · [Raw judgments](results/f3b4cc9aacd3b470/judge/) |

## What changed during training

[Version 1](https://github.com/ml-circuits-research/sop-llm-dataset/tree/main/datasets/profiling/discovery/axes/v1) has 2,365 distinct English messages from examples, reflections, polarity patterns and controls. [Version 2](https://github.com/ml-circuits-research/sop-llm-dataset/tree/main/datasets/profiling/discovery/axes/v2) retains them and adds 437 fictional messages. The 438 candidates include 270 single-axis stories, 92 two-axis stories and 76 controls. One candidate had no brainVSS reading and was excluded from every training arm. The final set contains 2,802 messages. Numeric survey data helped choose contrasting combinations to write about. They do not provide personality labels for these sentences.

For each version we fit four combinations of reader and VSS policy, plus two experimental controls. We used the same split, starting checkpoints, 26 epochs, seed and inference thresholds within each pair. Each message has signed labels for one or more axes or requests abstention. A missing label is unassessed. The models learn separate directions for each axis.

- **rVSS or brainVSS → toolVSS or wireVSS** uses linked SOP Lang syntax wires, two graph propagation steps, a fine-tuned sequence model and training-derived literal counts. The chat checks attribution, negation, support and quoted evidence. It can ask a question without changing the profile. The comparison includes the effect of changing both the weights and the counts. It does not isolate the network's contribution.
- **MiniLM → toolVSS or wireVSS** is the unchanged default chat. It reads English text directly, shares one embedding-based detector and applies the selected profile policy and conversation rules. These two rows are references. The added examples did not retrain the default MiniLM path.
- **MiniLM-trained-toolVSS and MiniLM-trained-wireVSS** are additional experiments using the frozen 384-dimensional embedding with the same VSS sequence architectures and labels. They omit the word counts and chat rules. These controls are only evaluated here.
- **apiLLM** is optional. Provider responses were simulated in integration tests. There are no paid-provider scores in this report.

[compare.mjs](axes/compare.mjs) replays saved, versioned [syntax](syntax/) with the deployed JavaScript profile module and weights. It resets the conversation between stories. A missing reading fails the turn. A success requires the right direction on every labelled axis or no update for a control. Exact additionally rejects extra axes. Some extra interpretations may be reasonable. A correct direction can still be based on a poor explanation. Raw JSONL rows include the input, targets, observations and any reply from the profile module. When that module yields to ordinary chat, its reply is empty. This test scores observations per turn, not the final radar polygon or the user's agreement.

### Profile tests

| Inputs | What they measure |
|---|---|
| [12 new stories](axes/blind.jsonl) | Written by a separate agent after the release and thresholds were fixed. Five turns per story, 54 axes across 60 signed targets including 11 negative ones, 12 controls and 12 two-axis turns. The author had earlier project context. Labels are author judgments. This is a small synthetic holdout. |
| [Challenge](cases/challenge.jsonl), [unseen](cases/unseen.jsonl), [reserve](cases/reserve.jsonl), [fresh](axes/fresh.jsonl) | 32 five-turn stories with 202 signed targets. These sets were examined during development. Their original filenames are retained for reproducibility. The first three also appear in the full chat run. Do not add these totals together. |
| [Isolated examples](axes/holdout.json) | 54 single-axis messages, six with two axes and 12 controls. These are easier than indirect personal stories. |
| [Opposite statements](contrasts.json) and [negation scope](scope.json) | 24 pairs and 24 difficult sentences. See [similarity and contradictions](results/f3b4cc9aacd3b470/CONTRASTS.md) and [scope by type](results/f3b4cc9aacd3b470/SCOPE.md) for the default detector. The standalone scope diagnostic grades only named targets. In the axis table a zero-only target requires no observations. |

The 12 new stories are the only profile set written after model selection. [effects.mjs](axes/effects.mjs) checks correspondence turn by turn and resamples whole stories 10,000 times. Each interval describes variability across the scripted stories. The repeated fits test sensitivity to training randomness separately. No model completed all five turns of even one new story without missing a required direction or failing a control. The sample is too small for a dependable ranking across people. It lacks independent human agreement, multilingual free responses and observations of whether a real user actually wants to continue.

## Public chat and dialogue quality

[run.mjs](run.mjs) runs both chat modes through the GitHub Pages worker in Chromium with rVSS and the default MiniLM detector. Each mode sees 459 sessions and 1,707 turns, including 244 multi-turn sessions. Expected results stay outside the worker. Each session starts from a reset. Replies and errors are left as returned. One failed turn fails the entire discussion. [grade.mjs](grade.mjs) checks exact answers and required sources, evidence excerpts, direction, unsupported links, retained scores, contradictions, follow-up repetition, milestones and graph state. Additional interpretations are reported separately in this test.

- [Discovery](cases/discovery.jsonl) contains 12 development conversations. [Adaptive](cases/adaptive.jsonl) selects six turns per story from six scripted pools. Only 7 of 30 follow-up turns per mode found a matching branch. The rest use the next unused line. [Mixed](cases/mixed.jsonl) combines the profile with other tasks. Challenge, unseen and reserve supply 24 harder scripted conversations.
- [Diagram](cases/diagram.jsonl) and [transfer](cases/transfer.jsonl) contain eight sessions each. They exercise graph construction, named endpoints, edits, shape and layout checks and undo. The two modes share the same explicit diagram parser. The transfer cases informed fixes after the first run.
- [Knowledge](cases/knowledge.jsonl), [paired](cases/paired.jsonl), [implicit](cases/implicit.jsonl) and [identity](cases/identity.jsonl) reproduce the corresponding dataset test splits. [check-splits.py](check-splits.py) found zero full transcript matches in the corresponding training splits. In identity, 300 individual turns also occur in training. The other three had no exact turn overlap.

[judge.mjs](judge.mjs) gives Qwen4-35B-A3B Q4_K_M 20 full pairs from unseen, reserve and mixed twice, under anonymous labels with swapped positions. Scores use a 1–5 scale and average the two orders per conversation. Naturalness, listening, grounding and invitation are distinct. The judge also generated the synthetic unseen and reserve inputs. Its preferences can be biased. It changed at least one naturalness rating in 7 of 20 pairs when positions were swapped. The judge covers the two default chat modes only. These tests cannot validate an inferred personality or substitute for user feedback.

## Reproduce

Use the sibling revisions and Node version in the [build guide](../../README.md). Run these commands from this directory in a separate checkout because replay replaces result files. The committed outputs allow offline grading. Set the build identifier to match the files being graded.

```sh
b=f3b4cc9aacd3b470
python3 check-splits.py
node judge-report.mjs "$b"
node grade.mjs "$b" --site
node grade.mjs 283eedec22a62e4d --retest --site
node contrasts.mjs
node scope.mjs
node axes/effects.mjs --site
```

To collect new responses, use the published GitHub Pages deployment. No local server is required. For a fresh judge run, use the registered pworker Qwen tier and a separate checkout. The historical judgments predate worker registration. The runner reuses matching worker judgments only. Re-run judge-report and grade after collecting responses.

```sh
npm install --no-save --prefix /tmp/webmeet-browser playwright-core
export PLAYWRIGHT_PATH=/tmp/webmeet-browser/node_modules/playwright-core/index.mjs
export CHROMIUM=/usr/bin/chromium
node run.mjs
node judge.mjs "$b"
node ../../tests/profile-strategy-browser.mjs
node ../../tests/benchmark-browser.mjs
```

The syntax caches are committed. To regenerate them on the same deployment, run both commands for each reader.

```sh
for reader in rvss brainvss; do
  READER="$reader" JOBS=4 node read-wires.mjs
  READER="$reader" JOBS=4 node read-wires.mjs stories fresh blind
done
```

To repeat training, use Python with PyTorch and NumPy. The release used CUDA. Hardware can affect results. The v2 command writes models to the sibling checkout. Its WebMeet build then stages those weights. The optional [exporter](axes/export-training.mjs) materializes the original training JSONL from prepared examples. The released datasets are already present, and the trainer verifies their digests.

```sh
work=$(mktemp -d)
training=../../../wireVM-webmeet/models/profiling/training
export OMP_NUM_THREADS=4 OPENBLAS_NUM_THREADS=2
unset AXES_SEED
for version in v1 v2; do
  export AXES_VERSION="$version"
  out="$work/$version"
  node axes/prepare.mjs "$out"
  node axes/prepare.mjs "$out" mini
  if [ "$version" = v1 ]; then export AXES_OUT="$out"; else unset AXES_OUT; fi
  node "$training/terms.mjs" "$version"
  python3 "$training/axes.py" "$out"
done
node ../../scripts/build.mjs --webmeet
node axes/compare.mjs "$work/v1" --initial --site
node axes/compare.mjs "$work/v1" --initial --blind --site
node axes/compare.mjs "$work/v2" --site
node axes/compare.mjs "$work/v2" --blind --site
node axes/effects.mjs --site
bash axes/replicate.sh "$work"
```

## Earlier builds

The [results directory](results/) keeps the pre-discovery baseline `6dcddadb60b9d57e`, the first automatic profile `56532ffc285a545f`, revised conversation and drawing tests `8bc3ac69643d330c`, drawing retest `283eedec22a62e4d`, previous default chat `6c83126732c2352b` and an intermediate axis experiment `fef50d334a2b4e9e`. Suites and policies changed over time. Use the paired results for the training comparison.
