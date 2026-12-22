# WebMeet benchmarks

[Drawing, references and profile training experiments](results/context/README.md) · Start here for the December comparison, including regressions, training cohorts and raw calls.

[Earlier editor method and results](protocols/model-only/) · [Report in English](https://ml-circuits-research.github.io/nlu-demo/benchmark/model-only/) · [Raport în română](https://ml-circuits-research.github.io/nlu-demo/benchmark/model-only/?lang=ro)

[Proposed independent evaluation](protocols/sealed/) · The reviewer holds the sealed profile cases. Direction and coverage are reported separately.

- [cases](cases/) contains the questions, starting conditions and expected outcomes.
- [scripts](scripts/) contains the replay, grading and reporting code.
- [results](results/) contains the recorded predictions, traces and grades.
- [protocols](protocols/) explains how to reproduce and interpret the measurements.

| Evaluation | Input | Code | Observations |
|---|---|---|---|
| Active profile interview | [Synthetic visitors](https://github.com/ml-circuits-research/sop-llm-dataset/tree/main/datasets/profiling/interview-v1) | [Browser replay](scripts/axes/browser-interview.mjs) · [Scoring](scripts/axes/interview.mjs) | [Release](results/axes/release-c571741d78d1676b/) · [v1](results/axes/interview-v1/) · [v2](results/axes/interview-v2/) · [v3](results/axes/interview-v3/) |
| Current world, earlier requests and tool replies | [Profile](cases/context/verification/) · [Drawing pairs](cases/context/exchanges/) · [Knowledge](cases/conversations/knowledge.jsonl) | [Five inputs and two policies](scripts/context/exchanges/) | [Development traces and counts](results/context/exchanges/) |
| 18 December continuity | [Original panels](cases/continuity/) | [Replay](scripts/continuity/) and [method](protocols/continuity/) | [Original weights, before and after migration fix](results/continuity/) |
| Clarification and two possible answers | [Development branches](cases/clarifications/) | [Replay](scripts/clarifications/) and [method](protocols/clarifications/) | [Traces and known grading issue](results/clarifications/) |
| VSS attribution | [Visitors and controls](cases/model-only/) | [Replay and checks](scripts/model-only/) | [Policy traces](results/model-only/) |
| Long descriptions and edit sequences | [Drawing, Knowledge and profiling](cases/stories/) | [State checks](scripts/stories/) | [Historical application](results/stories/) |
| Earlier credibility experiment | [Drawing and profile conversations](cases/credibility/) | [Scorers and jobs](scripts/credibility/) | [Dialogue, drawings and ratings](results/credibility/) |
| Earlier conversation comparison | [12 suites](cases/conversations/) | [Runner and judge](scripts/conversations/) | [Results by build](results/conversations/) |
| Separate profile experiments | [Axis probes](cases/axes/) | [Reader and axis scripts](scripts/axes/) | [Axis results](results/axes/) and [saved readings](results/syntax/) |

The VSS replay also reads the original story inputs. Its browser comparison uses the original 32 drawing conversations. Keep one copy of each input. Never send targets to the model. Tests that have been inspected are development material.

The earlier [identity set](cases/conversations/identity.jsonl) shares 300 individual messages with training. No complete identity transcript matched. See [the split check](scripts/conversations/check-splits.py). The earlier application also used handwritten shortcuts and separate profile detectors. Do not attribute its scores to a tool policy alone.

[Earlier workbench archive](../../legacy/benchmarks/)
