# Historical VSS evaluation without handwritten solutions

**Outside the current contract.** This archived table preserves what the previous build recorded. The ten opening drawing requests exceed the operation limit. The edits that follow depend on missing objects. Profile axes and compound questions lacked the required operations. Treat those capabilities as unsupported. The [continuity evaluation](../continuity/) uses the original supported tasks.

[Report](https://ml-circuits-research.github.io/nlu-demo/benchmark/model-only/) · [Română](https://ml-circuits-research.github.io/nlu-demo/benchmark/model-only/?lang=ro) · [Training plan](https://github.com/ml-circuits-research/wireVM-webmeet/blob/main/PLAN.md)

Build **5a10a668d5c46618** uses rVSS, native browser spelling and the existing twice-wireVSS-061e149f3e23 and twice-toolVSS-e62cf14521a4 weights. No retraining, apiLLM run, human rating or new composite score is claimed.

| Requests or sessions | wireVSS | toolVSS |
|---|---:|---:|
| [Old drawing turns](../../cases/stories/tours.json), start each story empty | 9/86 | 3/86 |
| [Complex drawings](../../cases/stories/diagram.jsonl) | 0/72 | 0/72 |
| [Separate drawing set](../../cases/stories/transfer.jsonl) | 0/20 | 0/20 |
| [Ten new visitors](../../cases/model-only/visitors.json), individual turns | 1/98 | 0/98 |
| Mixed turns within those 98 | 0/30 | 0/30 |
| Complete visitor conversations | 0/10 | 0/10 |
| [Compound Knowledge questions](../../cases/stories/knowledge.jsonl) | 0/118 | 0/118 |
| [Signed profile axes](../../cases/stories/profiling.jsonl), unsupported | 0/132 | 0/132 |
| [Separate browser suite](../../cases/credibility/drawing.jsonl), historical rubric | 2/32 | 0/32 |
| Same 32, stricter diagnostic | 1/32 | 0/32 |

## Inspect the evidence

- [wireVSS](../../results/model-only/verified-wireVSS.json) and [toolVSS](../../results/model-only/verified-toolVSS.json) record the actual message, expected checks, decisions, reply, proposed calls, projected graph and errors for each turn. Each policy reached a decision for 524 of 526 requests. One Knowledge and one profile request failed syntax for each model. They stay in the denominator. Rows and suites overlap.
- [wireVSS controls](../../results/model-only/controls-wireVSS.json) and [toolVSS controls](../../results/model-only/controls-toolVSS.json) include the reviewer's prompts, name recall and factual lookups. Both models returned the four short facts. Long answer checks require specific fragments and at least one source. They measure coverage of the chosen text. The current policy has no signed profile action. Its ability to store explicit facts is separate.
- [Scoring](../../scripts/stories/grade.mjs) checks requested labels, directed edges, styles and layout. Edits check the local change and unrelated objects. A changed drawing alone cannot pass. Each story keeps earlier mistakes. Visitor turns are scripted, never adapt to the reply and continue after rejection during evaluation. The UI player stops on rejection. The only new visitor pass was the addition of a teal callout named Regulars.
- [Browser traces and grades](../../results/credibility/drawing/5a10a668d5c46618/off) retain the original rubric. It credited a rejected help request in help-editing and can credit undo on unchanged boards. [check.mjs](../../scripts/model-only/check.mjs) also reports a post-hoc diagnostic requiring an actual policy decision, a non-rejected response and a real state change for edits including undo. Only color-and-undo passes. No-change controls still do not measure the semantic quality of the reply.
- [Training candidates](https://github.com/ml-circuits-research/sop-llm-dataset/tree/main/datasets/common/joint-v1) include the original ten tours. Ten gallery drawings, four Knowledge prompts and one visitor turn also occur in those drafts. No candidate rows were trained for this release. Treat every public example here as seen in future experiments.

## Reproduce

Run model jobs through pworker from the nlu-demo checkout. The first two scripts exercise the same session entry point as the chat with bundled assets. The browser suite uses Chromium and the public Pages URL by default. For an offline build overlay set PREVIEW to the absolute docs directory. Record the chosen environment. The results here used the overlay for the 32 conversations.

```sh
node scripts/build.mjs
cd benchmarks/webmeet
node scripts/model-only/replay.mjs wireVSS
node scripts/model-only/replay.mjs toolVSS
node scripts/model-only/controls.mjs
EXPECT_BUILD=5a10a668d5c46618 node scripts/credibility/draw-run.mjs
node scripts/credibility/draw-grade.mjs 5a10a668d5c46618 off
node scripts/model-only/check.mjs
```

The final check reads saved files only. Jobs were gpu-a33ecd321a86 for full replays and gpu-4f106125dd1c for controls and Chromium.

## Historical attribution audit

[wireVSS audit](../../results/model-only/audit-wireVSS.json) · [toolVSS audit](../../results/model-only/audit-toolVSS.json) · [Instrumentation](../../scripts/model-only/history/counters.patch) · [Runner](../../scripts/model-only/history/audit.mjs)

At revision 0d07ff2 the chat called the selected policy on 0/86 presentation drawing turns, 0/72 gallery prompts and 0/16 previously inspected drawings. The language rules handled all of those. The ordinary session called the policy on four of twenty separate drawing prompts. An older independent profile path also intercepted input. The model counter observes entry into model.run. It does not prove that the old internal implementation made a learned decision.

The strict field is a diagnostic on that instrumented historical version. It suppresses early shortcuts, article lookup and the interview then restores the saved world before each turn. It passes 27/86 and 16/86 respectively. The strictSequence field keeps errors between turns. Use the verified files above for actual current learned decisions.

To replicate job gpu-9d28376d071e, extract a clean git archive of 0d07ff2 into a scratch directory. Apply scripts/model-only/history/counters.patch there with patch -p1. Copy scripts/model-only/history/audit.mjs and cases/model-only/controls.json to the root of that snapshot. In pworker run node audit.mjs wireVSS and node audit.mjs toolVSS there. The files are written to its parent directory. Never apply historical instrumentation to the deployed app.
