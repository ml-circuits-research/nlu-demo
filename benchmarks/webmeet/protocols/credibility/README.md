# WebMeet credibility

> Historical application results include handwritten shortcuts or a separate profile detector. The selected strategy name does not establish authorship. See the [current evaluation and attribution audit](../model-only/README.md). The original ten presentations are development material.

[Results and conversation viewer](https://ml-circuits-research.github.io/nlu-demo/benchmark/) · [Română](https://ml-circuits-research.github.io/nlu-demo/benchmark/?lang=ro) · [Scoring protocol](PROTOCOL.md) · [Training messages and cues](https://github.com/ml-circuits-research/sop-llm-dataset/tree/main/datasets/profiling/discovery/axes/v3)

## What the score means

The target was set at more than 90 points out of 100 before testing. It has not been met. A scripted conversation cannot establish how many real people will want to keep talking. No licensed assessment or independent human panel was used.

| Component | Inputs | Calculation |
|---|---|---|
| Profile, 40 | [24 new fictional conversations](../../cases/credibility/holdout.jsonl) | Average per-person signed F1 over the five turns. Extra axes, missing axes and wrong directions cost points. No score for correlations merely shown as suggestions. |
| Dialogue, 40 | [120 human openings](../../scripts/credibility/human.py) | Qwen gives anonymous 0–4 ratings for attention, grounding, naturalness and encouragement, then rates the reversed order. Each of the two datasets contributes up to 20 points relative to its own human mean. |
| Restraint, 10 | One control per person | A control passes with no observation and no reading or provider error. |
| Drawing, 10 | [32 stories, 106 turns](../../cases/credibility/drawing.jsonl) | The scene must pass every declared check after each message. Only measured combinations receive drawing points. |

The human replies are from [PersonaChat](https://aclanthology.org/P18-1205/) validation and [EmpatheticDialogues](https://github.com/facebookresearch/EmpatheticDialogues) test. Both are crowdworker dialogues. PersonaChat assigns personas. The second sample covers positive situations only. The participants were not instructed to collect a profile. Their average is a limited reference for a first reply. No source text or candidate replies to the human material are committed. The [ratings](../../results/credibility/dialogue/after/ratings.json) include anonymous source IDs, prompt and input hashes, results from each order and pworker job IDs. Identical responses in a comparison receive the same scores. A missing reply scores zero. The human mean can vary slightly when the judge sees different alternatives.

The [additional five-turn evaluation](../../scripts/credibility/story-judge.mjs) rates naturalness, listening, grounding and encouragement from 0 to 4 across each entire story, also in two anonymous orders. The messages were written in advance. They do not adapt to the assistant. The judge sees the same input and that assistant's response sequence, without expected axes or strategy names. The [full results](../../results/credibility/dialogue/after/stories.json) are diagnostic only and cannot change the target or score. The first unconstrained attempt produced malformed arrays and was discarded. The repeat used the same rubric and a fixed JSON shape.

## Versions and limitations

- [Before](../../results/credibility/dialogue/before) uses build ae403a6865cd9a4c. The two syntax readers share the 2,802 v2 messages. The baseline has no matching brainVSS or MiniLM drawing run.
- [After](../../results/credibility/dialogue/after) uses 9eb906e405b8fe77. Reproduce with [this demo revision](https://github.com/ml-circuits-research/nlu-demo/tree/7843ae6096fff8309834d49ab1993b0433c49d92). Each formalizer has its own training corpus and two VSS weights. The change includes 3,342 candidate messages, a multilabel objective, sparse terms, authored cues, question wording, gating and shared drawing tools. It does not isolate the effect of adding more data. The general 66-operation checkpoints and MiniLM encoder stayed fixed.
- bb026b5dedc880e4 corrected whole-scene deletion and label edits. Replaying both local profile suites with all six combinations produced byte-identical responses and observations to 9eb906e405b8fe77. [Public drawing retest](../../results/credibility/drawing/bb026b5dedc880e4) · [Extra cases](../../results/credibility/transfer/bb026b5dedc880e4).
- [Follow-up retest](../../results/credibility/dialogue/follow) uses 95a33f198da32f55 after examining conversational mistakes. The local modules now pick a short volunteered detail and can offer a more concrete example. All seven candidates were rated again, reusing identical cached requests and the original v3 API responses. The ratings are a development comparison. The observed axes did not change.
- The public patch 4613e55c5c59352b avoids quoting repeated typed words back to the speaker. [Recheck hashes](../../results/credibility/dialogue/follow/recheck.json) match the previous 12 result files across the two profile suites. The build selector identifies the measured version.
- Profile replay calls the shipped profile module with recorded browser syntax. A handoff may legitimately leave an empty profile response. The main worker can still answer it. The graph tests instead run the full published worker. Conclusions from the profile module alone cannot be extended to routing or every language.
- The training split and new profiles were written by separate agents. The 24 stories had not been used for tuning the first candidate. The new drawing stories became development tests once their errors were inspected. [Drawing procedure](drawing.md) includes the initial measurements. All inputs are English. The [example gallery](../../scripts/credibility/gallery.mjs) excludes normalized matches in the v3 axis training inputs. It is never read by model code.
- The [report](../../scripts/credibility/report.mjs) resamples 24 people, 60 openings per source and 32 drawing sessions with replacement 2,000 times. It keeps the five messages together and uses the same sample indices across current strategies. Intervals describe variation in this particular scripted sample. They exclude training seed, judge and real-user variation.
- The offline provider and both evaluators use Qwen4-35B-A3B via pworker. This can favor its own style. The deployed browser API is independent. No paid OpenAI or Anthropic model was used. The incomplete replies and deferrals remain in the results. The apiLLM row has no drawing measurement. Compare the subtotal out of 90.

## Reproduce the published report

Run from `benchmarks/webmeet/scripts/credibility` using Node 22. Schedule model calls through pworker. No provider call, browser or sibling repositories are needed to rebuild the report from the committed scores.

```sh
node --test score.test.mjs provider.test.mjs
node report.mjs
```

To inspect original inputs and reproduce the syntax and training reads, use the adjacent repositories pinned by the demo README. The read and drawing scripts require Chromium and playwright-core. Set PLAYWRIGHT_PATH to its absolute index.mjs if it is outside Node's lookup path. No local HTTP server is required.

```sh
node check-corpus.mjs
work=$(mktemp -d)
cp ../../cases/credibility/holdout.jsonl "$work/test.jsonl"
cp -R ../../results/credibility/syntax "$work/"
node replay.mjs "$work" test rvss wireVSS fresh
node collect.mjs "$work" --saved
for reader in rvss brainvss; do
  WEBMEET_INPUTS="$work" READER="$reader" JOBS=4 node ../axes/read-wires.mjs new
  node corpus.mjs "$work" "$reader" new
  node encode.mjs "$work/$reader" "$reader"
done
```

The collection command reads existing agent and worker messages. The corpus command writes the two training files in the dataset checkout. It checks exact normalized overlap and verifies reader input hashes. The committed training files can also be used directly with encode.mjs. For each reader, run the following from the same directory using a configured pworker, the absolute paths to the project and Python environment with NumPy and PyTorch, and a shared work directory. Wait for the registered training job to finish before packaging either archive.

```sh
pworker gpu-job submit --kind profile-train --kinds "$PWD" --param project="$PROJECT" --param python="$PYTHON" --param work="$work/$reader" --param reader="$reader"
AXES_OUT="$work/$reader" node "$PROJECT/models/profiling/training/terms.mjs" "v3/$reader" "$reader"
```

The measured GPU jobs were gpu-073cc9938ffd and gpu-1dcba29a98e3. The expected outputs are toolVSS-READER.zip and wireVSS-READER.zip plus terms-READER.json. The demo build picks these up from models/toolVSS/weights/axes-READER.zip, models/wireVSS/weights/axes-READER.zip and models/profiling/weights/terms-READER.json, respectively. Use the original frozen files for bit-level comparisons.

## Optional new pworker runs

All generation, provider evaluation and judges use the local pworker proxy, require the registered Qwen tier and reject fallbacks. The [provider adapter](../../scripts/credibility/provider.mjs) registers and closes the job. The [generator](../../scripts/credibility/generate.mjs) writes candidates to a separate output directory. Historical generation used job-3477ec5d1d17. The API profile jobs used job-ccbc8fdd683b and job-a4f94e933700, and the human-opening API jobs used job-d559e9ddb97b and job-b7d7069f2717. New runs can yield different replies. Do not replace the original measurements.

```sh
curl -fL https://s3.amazonaws.com/datasets.huggingface.co/personachat/personachat_self_original.json -o "$work/people.json"
curl -fL https://dl.fbaipublicfiles.com/parlai/empatheticdialogues/empatheticdialogues.tar.gz -o "$work/empathy.tgz"
python3 human.py "$work"
for reader in rvss brainvss; do
  WEBMEET_INPUTS="$work" READER="$reader" JOBS=4 node ../axes/read-wires.mjs human
done
for reader in rvss brainvss mini; do
  for mode in toolVSS wireVSS; do
    node replay.mjs "$work" test "$reader" "$mode" fresh
    node replay.mjs "$work" human "$reader" "$mode" fresh
  done
done
node provider-run.mjs "$work/test.jsonl" "$work/results/fresh/api-test.jsonl" 8
node provider-run.mjs "$work/human.jsonl" "$work/results/fresh/api-human.jsonl" 8
node human-judge.mjs "$work" fresh
```

Provider runs return a nonzero exit code on any failed response while retaining each failed turn. Inspect the metadata before continuing. Keep human texts and all model responses to them in the private temporary directory. For the separate story judge, run node story-judge.mjs in a scratch checkout containing only the five-turn evaluation files in ../../results/credibility/dialogue/after. The script writes ../../results/credibility/dialogue/after/stories.json.
