# WebMeet evaluation

**[Current benchmark and scores](webmeet/protocols/model-only/README.md)** · [Public report](https://ml-circuits-research.github.io/nlu-demo/benchmark/model-only/) · [Română](https://ml-circuits-research.github.io/nlu-demo/benchmark/model-only/?lang=ro) · [Training plan](https://github.com/ml-circuits-research/wireVM-webmeet/blob/main/PLAN.md)

## What did the models receive?

| Task | Inputs and checks |
|---|---|
| Diagram | [72 gallery drawings](webmeet/cases/stories/diagram.jsonl), [20 separate descriptions](webmeet/cases/stories/transfer.jsonl), [10 earlier stories](webmeet/cases/stories/tours.json) and [76 edits](webmeet/cases/stories/edits.json) |
| Profiling | [132 messages with expected signed axes](webmeet/cases/stories/profiling.jsonl). This action is unavailable in the frozen policy. |
| Knowledge | [118 questions with required fact fragments](webmeet/cases/stories/knowledge.jsonl) |
| Mixed | [10 scripted visitors](webmeet/cases/model-only/visitors.json) with 98 messages, including 30 that combine two tasks |
| Drawing in the browser | [32 conversations](webmeet/cases/credibility/drawing.jsonl), [raw runs](webmeet/results/credibility/drawing/5a10a668d5c46618/off/) and [stricter scoring](webmeet/scripts/model-only/check.mjs) |

## What happened?

[wireVSS predictions and failures](webmeet/results/model-only/verified-wireVSS.json) · [toolVSS predictions and failures](webmeet/results/model-only/verified-toolVSS.json) · [Session replay](webmeet/scripts/model-only/replay.mjs) · [State checks](webmeet/scripts/stories/grade.mjs)

## Previous work

The [WebMeet index](webmeet/README.md) explains earlier profile, dialogue and drawing experiments. The [former application](../legacy/benchmarks/README.md) had 20 other benchmark directories. It used a different planner. Its results are excluded from this comparison.
