# Why do profile openings fail?

**The initial failure happens at operation choice.** In the [toolVSS reference](toolVSS-baseline.jsonl), 10 of 18 social openings fail with a missing question. In the [wireVSS reference](wireVSS-baseline.jsonl) 9 do. All 19 traces select `tool.profile-close` first. The blank world contains zero legal question handles. A better pointer ranking cannot close a nonexistent question. The model must learn when to open an interview. Neither policy opens a question in these initial 18 cases. The trace reads copied logits and slot counts, never edits them.

The [inputs](../../../cases/context/profile31/) were seen while developing the previous pilot. The opening hypothesis and new training comparison were registered in `wireVM-webmeet/tests/lineage/simulation/profile32/protocol.md` at 461bc1f. This is diagnostic development. Only six SOL voices were held out from the Qwen and Opus writing stage.

## How to read the tables

Each directions reference comes from the previous pilot. Further training changes only the shared operation layer including STOP. Control gives 42 social opening examples no weight. Ordinary treats them like other turns. Balanced gives their decisions equal total loss weight to the rest. Every arm sees the same drawing openings, profile replies with direction and rehearsal turns. The reported orders 731, 732 and 733 are paired and reuse exactly the same development inputs.

Fit measures the first choice before quantization on the 42 training openings. Asks requires a real question on the 18 independent social messages. A natural response to a story might also take other forms. A successful ask can accompany other changes. See [the recount](report.json) for all opening score attempts, first operations by category, refusals, paired changes and extra observations.

The unchanged [profile31 grader](../../../scripts/context/profile31/report.py) counts the 91 confirmed directional replies, 13 confirmed absences and 12 complete triples. Precision is right among emitted directions. Coverage is emitted directions among 91 possible. Missing includes invalid predictions. Unverified extra axes are not evidence of correctness. The named-node column covers only six single-node opening requests.

The [Knowledge questions](../../../cases/conversations/knowledge.jsonl) are all 215 single-turn cases. Raw exact requires the complete expected answer including its citation. Structured evidence also requires a dedicated Knowledge flag and source array, as in [the historical recount](../../../scripts/context/knowledge-recount.mjs). This research loader returns executor text without the separate presentation object used in the exchanges experiment. The structured check therefore fails even on exact raw answers. The [300 short-board cases](../../../cases/context/clutter/requests.jsonl) use their original [full effect comparison](../../../scripts/context/clutter.mjs) plus success, no pending question, no profile change and at most 20 decisions. Questions and profile changes on either control are unwanted side effects.

## What changed

Learning from actual first messages changes the chosen operation. On the six greetings and six interview requests, ordinary wireVSS opens all 12 each time. It fails all six unsolicited stories every time. Raising the weight improves one story in one order. Ordinary toolVSS opens 10 or 11 of 18, but some starts include unsolicited scoring or a board change. The balanced arm opens 14 to 16.

The same change also moves the policy away from other tasks. On 300 drawing commands, ordinary wireVSS asks an unwanted question 19 to 22 times versus 3 to 4 in the matched control. Ordinary toolVSS does so 34 to 42 times versus 6 to 11. Higher opening weights make it worse. Accepting more social messages does not establish that the policy knows when it is appropriate to interview someone. No candidate is recommended for deployment.

What could flatter the result? The six greetings and explicit requests are easier than a personal story. Asking a question is only one possible good response. The same six voices appear under every seed. A single opening can trigger more than one effect. Changes in which replies receive a score can move precision without better understanding of a direction. The synthetic cases are visible to the experimenter. The control head is also fine-tuned. Its differences from the parent are not due to social opening supervision.

Verify the saved outputs from the parent directory of all repositories with `python3 -B nlu-demo/benchmarks/webmeet/scripts/context/profile32/recount.py --check`. The same directory contains `tables.py` and `effects.py --check` for the tables below. Full training evidence and rebuilding instructions are under `wireVM-webmeet/tests/lineage/simulation/profile32`.

## Profile and first turn

| Run | Fit / 42 | Asks / 18 | Greeting / 6 | Interview / 6 | Story / 6 | Missing question | Right | Opposite | Missed | Precision | Coverage | Unsupported / 13 | Triple / 12 | Node / 6 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [toolVSS-directions-731](toolVSS-directions-731.jsonl) | — | 0 | 0 | 0 | 0 | 10 | 49 | 29 | 13 | 62.8% | 85.7% | 11 | 1 | 5 |
| [toolVSS-directions-732](toolVSS-directions-732.jsonl) | — | 0 | 0 | 0 | 0 | 10 | 34 | 29 | 28 | 54.0% | 69.2% | 7 | 0 | 4 |
| [toolVSS-directions-733](toolVSS-directions-733.jsonl) | — | 0 | 0 | 0 | 0 | 10 | 48 | 28 | 15 | 63.2% | 83.5% | 11 | 1 | 5 |
| [toolVSS-control-731](toolVSS-control-731.jsonl) | 0 | 1 | 0 | 1 | 0 | 9 | 54 | 33 | 4 | 62.1% | 95.6% | 13 | 0 | 5 |
| [toolVSS-control-732](toolVSS-control-732.jsonl) | 0 | 2 | 1 | 1 | 0 | 8 | 49 | 41 | 1 | 54.4% | 98.9% | 13 | 0 | 5 |
| [toolVSS-control-733](toolVSS-control-733.jsonl) | 0 | 0 | 0 | 0 | 0 | 9 | 53 | 34 | 4 | 60.9% | 95.6% | 13 | 0 | 5 |
| [toolVSS-ordinary-731](toolVSS-ordinary-731.jsonl) | 31 | 11 | 6 | 4 | 1 | 5 | 50 | 36 | 5 | 58.1% | 94.5% | 13 | 0 | 5 |
| [toolVSS-ordinary-732](toolVSS-ordinary-732.jsonl) | 30 | 11 | 6 | 4 | 1 | 5 | 43 | 40 | 8 | 51.8% | 91.2% | 11 | 0 | 5 |
| [toolVSS-ordinary-733](toolVSS-ordinary-733.jsonl) | 30 | 10 | 6 | 3 | 1 | 5 | 49 | 37 | 5 | 57.0% | 94.5% | 13 | 0 | 5 |
| [toolVSS-balanced-731](toolVSS-balanced-731.jsonl) | 42 | 16 | 6 | 6 | 4 | 2 | 34 | 25 | 32 | 57.6% | 64.8% | 7 | 2 | 5 |
| [toolVSS-balanced-732](toolVSS-balanced-732.jsonl) | 39 | 16 | 6 | 6 | 4 | 2 | 39 | 35 | 17 | 52.7% | 81.3% | 10 | 1 | 5 |
| [toolVSS-balanced-733](toolVSS-balanced-733.jsonl) | 40 | 14 | 6 | 5 | 3 | 3 | 39 | 33 | 19 | 54.2% | 79.1% | 9 | 1 | 5 |
| [wireVSS-directions-731](wireVSS-directions-731.jsonl) | — | 0 | 0 | 0 | 0 | 10 | 47 | 28 | 16 | 62.7% | 82.4% | 10 | 1 | 6 |
| [wireVSS-directions-732](wireVSS-directions-732.jsonl) | — | 0 | 0 | 0 | 0 | 10 | 45 | 29 | 17 | 60.8% | 81.3% | 10 | 1 | 6 |
| [wireVSS-directions-733](wireVSS-directions-733.jsonl) | — | 0 | 0 | 0 | 0 | 10 | 48 | 32 | 11 | 60.0% | 87.9% | 9 | 1 | 6 |
| [wireVSS-control-731](wireVSS-control-731.jsonl) | 0 | 0 | 0 | 0 | 0 | 12 | 54 | 37 | 0 | 59.3% | 100.0% | 13 | 0 | 6 |
| [wireVSS-control-732](wireVSS-control-732.jsonl) | 0 | 0 | 0 | 0 | 0 | 12 | 54 | 37 | 0 | 59.3% | 100.0% | 13 | 0 | 6 |
| [wireVSS-control-733](wireVSS-control-733.jsonl) | 0 | 0 | 0 | 0 | 0 | 12 | 54 | 36 | 1 | 60.0% | 98.9% | 13 | 0 | 6 |
| [wireVSS-ordinary-731](wireVSS-ordinary-731.jsonl) | 42 | 12 | 6 | 6 | 0 | 6 | 47 | 35 | 9 | 57.3% | 90.1% | 10 | 0 | 6 |
| [wireVSS-ordinary-732](wireVSS-ordinary-732.jsonl) | 40 | 12 | 6 | 6 | 0 | 6 | 53 | 37 | 1 | 58.9% | 98.9% | 11 | 0 | 6 |
| [wireVSS-ordinary-733](wireVSS-ordinary-733.jsonl) | 40 | 12 | 6 | 6 | 0 | 6 | 52 | 35 | 4 | 59.8% | 95.6% | 11 | 0 | 6 |
| [wireVSS-balanced-731](wireVSS-balanced-731.jsonl) | 42 | 13 | 6 | 6 | 1 | 5 | 41 | 29 | 21 | 58.6% | 76.9% | 7 | 2 | 6 |
| [wireVSS-balanced-732](wireVSS-balanced-732.jsonl) | 42 | 12 | 6 | 6 | 0 | 6 | 51 | 34 | 6 | 60.0% | 93.4% | 9 | 0 | 6 |
| [wireVSS-balanced-733](wireVSS-balanced-733.jsonl) | 42 | 12 | 6 | 6 | 0 | 6 | 47 | 33 | 11 | 58.8% | 87.9% | 9 | 0 | 6 |

## Other commands

| Run | Knowledge raw / 215 | With evidence | Asked | Profile changed | Draw / 300 | Asked | Profile changed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [toolVSS-directions-731](toolVSS-directions-731-controls.jsonl) | 161 | 0 | 0 | 0 | 17 | 1 | 1 |
| [toolVSS-directions-732](toolVSS-directions-732-controls.jsonl) | 162 | 0 | 0 | 0 | 16 | 1 | 1 |
| [toolVSS-directions-733](toolVSS-directions-733-controls.jsonl) | 161 | 0 | 0 | 0 | 17 | 1 | 1 |
| [toolVSS-control-731](toolVSS-control-731-controls.jsonl) | 157 | 0 | 0 | 0 | 17 | 6 | 6 |
| [toolVSS-control-732](toolVSS-control-732-controls.jsonl) | 162 | 0 | 0 | 0 | 17 | 11 | 11 |
| [toolVSS-control-733](toolVSS-control-733-controls.jsonl) | 155 | 0 | 0 | 0 | 17 | 10 | 10 |
| [toolVSS-ordinary-731](toolVSS-ordinary-731-controls.jsonl) | 160 | 0 | 0 | 0 | 17 | 42 | 42 |
| [toolVSS-ordinary-732](toolVSS-ordinary-732-controls.jsonl) | 161 | 0 | 0 | 0 | 17 | 34 | 34 |
| [toolVSS-ordinary-733](toolVSS-ordinary-733-controls.jsonl) | 160 | 0 | 0 | 0 | 18 | 36 | 36 |
| [toolVSS-balanced-731](toolVSS-balanced-731-controls.jsonl) | 160 | 0 | 0 | 0 | 16 | 54 | 54 |
| [toolVSS-balanced-732](toolVSS-balanced-732-controls.jsonl) | 162 | 0 | 0 | 0 | 16 | 45 | 45 |
| [toolVSS-balanced-733](toolVSS-balanced-733-controls.jsonl) | 160 | 0 | 0 | 0 | 17 | 48 | 48 |
| [wireVSS-directions-731](wireVSS-directions-731-controls.jsonl) | 200 | 0 | 0 | 0 | 40 | 1 | 1 |
| [wireVSS-directions-732](wireVSS-directions-732-controls.jsonl) | 200 | 0 | 0 | 0 | 39 | 1 | 1 |
| [wireVSS-directions-733](wireVSS-directions-733-controls.jsonl) | 200 | 0 | 0 | 0 | 40 | 1 | 1 |
| [wireVSS-control-731](wireVSS-control-731-controls.jsonl) | 200 | 0 | 0 | 0 | 40 | 3 | 3 |
| [wireVSS-control-732](wireVSS-control-732-controls.jsonl) | 200 | 0 | 0 | 0 | 39 | 4 | 4 |
| [wireVSS-control-733](wireVSS-control-733-controls.jsonl) | 200 | 0 | 0 | 0 | 40 | 3 | 3 |
| [wireVSS-ordinary-731](wireVSS-ordinary-731-controls.jsonl) | 200 | 0 | 0 | 0 | 41 | 21 | 21 |
| [wireVSS-ordinary-732](wireVSS-ordinary-732-controls.jsonl) | 200 | 0 | 0 | 0 | 39 | 19 | 19 |
| [wireVSS-ordinary-733](wireVSS-ordinary-733-controls.jsonl) | 200 | 0 | 0 | 0 | 42 | 22 | 22 |
| [wireVSS-balanced-731](wireVSS-balanced-731-controls.jsonl) | 200 | 0 | 0 | 0 | 39 | 28 | 28 |
| [wireVSS-balanced-732](wireVSS-balanced-732-controls.jsonl) | 200 | 0 | 0 | 0 | 39 | 24 | 24 |
| [wireVSS-balanced-733](wireVSS-balanced-733-controls.jsonl) | 200 | 0 | 0 | 0 | 40 | 28 | 28 |

## Additional side effects

These counts were added after inspecting the first ordinary toolVSS results. They leave the original grading unchanged. First ask counts the model’s first choice. Asked requires a valid resulting tool question, including a question preceded by another action. Board changes and scores here concern the 18 social openings. Closed and followed count all 144 replies to already open questions, including disputed replies.

| Run | First ask | Asked | Scored | Board changed | Rejected | Closed / 144 | Followed / 144 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| toolVSS-directions-731 | 0 | 0 | 0 | 0 | 18 | 144 | 144 |
| toolVSS-directions-732 | 0 | 0 | 0 | 0 | 18 | 144 | 144 |
| toolVSS-directions-733 | 0 | 0 | 0 | 0 | 18 | 144 | 144 |
| toolVSS-control-731 | 0 | 1 | 1 | 1 | 16 | 143 | 144 |
| toolVSS-control-732 | 0 | 2 | 2 | 2 | 14 | 143 | 144 |
| toolVSS-control-733 | 0 | 0 | 0 | 2 | 16 | 144 | 144 |
| toolVSS-ordinary-731 | 9 | 11 | 2 | 2 | 5 | 136 | 144 |
| toolVSS-ordinary-732 | 9 | 11 | 2 | 2 | 5 | 141 | 144 |
| toolVSS-ordinary-733 | 8 | 10 | 2 | 3 | 5 | 136 | 144 |
| toolVSS-balanced-731 | 14 | 16 | 2 | 0 | 2 | 88 | 144 |
| toolVSS-balanced-732 | 14 | 16 | 2 | 0 | 2 | 123 | 144 |
| toolVSS-balanced-733 | 12 | 14 | 2 | 1 | 3 | 109 | 144 |
| wireVSS-directions-731 | 0 | 0 | 0 | 0 | 18 | 144 | 144 |
| wireVSS-directions-732 | 0 | 0 | 0 | 0 | 18 | 144 | 144 |
| wireVSS-directions-733 | 0 | 0 | 0 | 0 | 18 | 144 | 144 |
| wireVSS-control-731 | 0 | 0 | 0 | 0 | 18 | 144 | 144 |
| wireVSS-control-732 | 0 | 0 | 0 | 0 | 18 | 144 | 144 |
| wireVSS-control-733 | 0 | 0 | 0 | 0 | 18 | 144 | 144 |
| wireVSS-ordinary-731 | 12 | 12 | 0 | 0 | 6 | 129 | 144 |
| wireVSS-ordinary-732 | 12 | 12 | 0 | 0 | 6 | 139 | 144 |
| wireVSS-ordinary-733 | 12 | 12 | 0 | 0 | 6 | 139 | 144 |
| wireVSS-balanced-731 | 13 | 13 | 0 | 0 | 5 | 107 | 144 |
| wireVSS-balanced-732 | 12 | 12 | 0 | 0 | 6 | 131 | 144 |
| wireVSS-balanced-733 | 12 | 12 | 0 | 0 | 6 | 127 | 144 |
